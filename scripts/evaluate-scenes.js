'use strict';
const fs = require('node:fs');
const { performance } = require('node:perf_hooks');
const { isDeepStrictEqual } = require('node:util');
const { csv } = require('../parse');
const { prepare } = require('../supabase/functions/scene-recap/flow');
const { rankScenes } = require('../scene-selector');

const readJson = filename => JSON.parse(fs.readFileSync(filename, 'utf8'));
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const formatMs = value => Math.round(value * 10) / 10;

function assess(cards, candidates) {
  return cards.map(({ award_id, ids, quote_id }) => {
    const receipts = new Set(ids);
    const count = rowIds => rowIds.filter(id => receipts.has(id)).length;
    const rank = candidates.findIndex(candidate => count(candidate.rowIds) === receipts.size) + 1;
    const match = candidates[rank - 1];
    return {
      award: award_id,
      rank: rank || null,
      kind: match?.kind || null,
      bestReceiptCoverage: Math.max(0, ...candidates.map(candidate => count(candidate.rowIds))),
      requiredReceipts: receipts.size,
      quoteIncluded: quote_id > 0 ? !!match?.rowIds.includes(quote_id) : null,
      setupAndPayoffGrounded: match?.beats ? (
        count(match.beats.setup || []) > 0 && count(match.beats.payoff || []) > 0
      ) : null
    };
  });
}

function evaluate(inputPath, archivePath, baselinePath, preparedInput) {
  const archive = readJson(archivePath);
  const cards = archive.results?.full?.cards;
  if (archive.configuration?.mode !== 'live' || !Array.isArray(cards) || !cards.length) {
    throw new Error('Expected an archived live full-coverage result.');
  }

  const baseline = preparedInput || baselinePath ? readJson(preparedInput ? inputPath : baselinePath) : null;
  const raw = preparedInput ? null : fs.readFileSync(inputPath, 'utf8').replace(/^\uFEFF/, '');
  const prepareMs = [], rankMs = [];
  let messages, result, coldTotalMs;
  for (let run = 0; run < 5; run++) {
    const start = performance.now();
    messages = preparedInput ? baseline.messages : prepare(csv(raw))?.packet.messages;
    if (!Array.isArray(messages) || !messages.length) {
      throw new Error('Expected usable messages. For CSVs above the site limit, use the offline kit and --prepared.');
    }
    const preparedAt = performance.now();
    result = rankScenes(messages);
    const rankedAt = performance.now();
    if (run === 0) coldTotalMs = rankedAt - start;
    prepareMs.push(preparedAt - start);
    rankMs.push(rankedAt - preparedAt);
  }
  const source = new Map(messages.map(row => [row[0], row[3]]));
  if (cards.some(card => !Array.isArray(card.ids) || !card.ids.length || card.ids.some(id => !source.has(id))
    || (card.quote && (!card.ids.includes(card.quote_id) || !source.get(card.quote_id)?.includes(card.quote))))) {
    throw new Error('Live references or quotes are inconsistent with the input rows.');
  }

  let baselineCandidates = null;
  if (baseline) {
    if (!isDeepStrictEqual(messages, baseline.messages)) {
      throw new Error('Prepared rows differ from the archived A/B input.');
    }
    baselineCandidates = baseline.reduced.candidates.map(candidate => ({
      kind: candidate.frame,
      rowIds: [...new Set(candidate.excerptIds.flat())]
    }));
  }
  const shortlist = assess(cards, result.shortlist);
  const prior = baselineCandidates && assess(cards, baselineCandidates);

  return {
    messages: messages.length,
    referenceCards: cards.length,
    fullCoverageLabel: Object.keys(archive.arm_key || {}).find(label => archive.arm_key[label] === 'full') ?? null,
    searchedAllRows: result.complete,
    scenesBeforeDeduplication: result.ranked.length,
    shortlistedScenes: result.shortlist.length,
    evidenceBytes: result.evidenceBytes,
    baselineMatches: prior?.filter(match => match.rank).length ?? null,
    baselineCandidates: baselineCandidates?.length ?? null,
    matchesAt5: shortlist.filter(match => match.rank && match.rank <= 5).length,
    matchesInShortlist: shortlist.filter(match => match.rank).length,
    setupAndPayoffMatches: shortlist.filter(match => match.setupAndPayoffGrounded).length,
    quotesIncluded: shortlist.filter(match => match.quoteIncluded).length,
    timingMs: {
      firstRun: formatMs(coldTotalMs),
      csvAndMaskingMedian: preparedInput ? null : formatMs(median(prepareMs)),
      rankingMedian: formatMs(median(rankMs)),
      totalMedian: preparedInput ? null : formatMs(median(prepareMs.map((time, i) => time + rankMs[i])))
    },
    comparisons: shortlist.map((match, i) => ({
      ...match, baselineRank: prior?.[i].rank ?? null
    }))
  };
}

const args = process.argv.slice(2);
const preparedInput = args[0] === '--prepared';
const [inputPath, archivePath, baselinePath] = preparedInput ? args.slice(1) : args;
if (!inputPath || !archivePath || (preparedInput && baselinePath)) {
  console.error('Usage: node scripts/evaluate-scenes.js <csv> <live-results.json> [prepared.json]');
  console.error('       node scripts/evaluate-scenes.js --prepared <prepared.json> <live-results.json>');
  process.exitCode = 1;
} else {
  try {
    console.log(JSON.stringify(evaluate(inputPath, archivePath, baselinePath, preparedInput), null, 2));
  } catch (error) {
    // Files can contain private chat material. Emit only the failure class.
    console.error('Scene evaluation could not complete.', error.code || (
      error.constructor === Error ? error.message : error.name
    ));
    process.exitCode = 1;
  }
}
