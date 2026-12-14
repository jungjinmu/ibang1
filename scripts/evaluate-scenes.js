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

function evaluate(csvPath, archivePath, baselinePath) {
  const archive = readJson(archivePath);
  const cards = archive.results?.[archive.arm_key?.A]?.cards;
  if (archive.configuration?.mode !== 'live' || !Array.isArray(cards) || !cards.length) {
    throw new Error('Expected an archived live Set A result.');
  }

  const raw = fs.readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, '');
  const prepareMs = [], rankMs = [];
  let messages, result, coldTotalMs;
  for (let run = 0; run < 5; run++) {
    const start = performance.now();
    const prepared = prepare(csv(raw));
    if (!prepared) throw new Error('CSV could not be prepared with the original Set A parser.');
    const preparedAt = performance.now();
    messages = prepared.packet.messages;
    result = rankScenes(messages);
    const rankedAt = performance.now();
    if (run === 0) coldTotalMs = rankedAt - start;
    prepareMs.push(preparedAt - start);
    rankMs.push(rankedAt - preparedAt);
  }
  const sourceIds = new Set(messages.map(row => row[0]));
  if (cards.some(card => !Array.isArray(card.ids) || !card.ids.length || card.ids.some(id => !sourceIds.has(id))
    || (card.quote_id > 0 && !card.ids.includes(card.quote_id)))) {
    throw new Error('Set A references are inconsistent with the CSV.');
  }

  let baselineCandidates = null;
  if (baselinePath) {
    const baseline = readJson(baselinePath);
    if (!isDeepStrictEqual(messages, baseline.messages)) {
      throw new Error('Prepared rows differ from the archived A/B input.');
    }
    baselineCandidates = baseline.reduced.candidates.map(candidate => ({
      kind: candidate.frame,
      rowIds: [...new Set(candidate.excerptIds.flat())]
    }));
  }
  const shortlist = assess(cards, result.shortlist);
  const baseline = baselineCandidates && assess(cards, baselineCandidates);

  return {
    messages: messages.length,
    referenceCards: cards.length,
    searchedAllRows: result.complete,
    scenesBeforeDeduplication: result.ranked.length,
    shortlistedScenes: result.shortlist.length,
    evidenceBytes: result.evidenceBytes,
    baselineMatches: baseline?.filter(match => match.rank).length ?? null,
    baselineCandidates: baselineCandidates?.length ?? null,
    matchesAt5: shortlist.filter(match => match.rank && match.rank <= 5).length,
    matchesInShortlist: shortlist.filter(match => match.rank).length,
    setupAndPayoffMatches: shortlist.filter(match => match.setupAndPayoffGrounded).length,
    quotesIncluded: shortlist.filter(match => match.quoteIncluded).length,
    timingMs: {
      firstRun: formatMs(coldTotalMs),
      csvAndMaskingMedian: formatMs(median(prepareMs)),
      rankingMedian: formatMs(median(rankMs)),
      totalMedian: formatMs(median(prepareMs.map((time, i) => time + rankMs[i])))
    },
    comparisons: shortlist.map((match, i) => ({
      ...match, baselineRank: baseline?.[i].rank ?? null
    }))
  };
}

const [csvPath, archivePath, baselinePath] = process.argv.slice(2);
if (!csvPath || !archivePath) {
  console.error('Usage: node scripts/evaluate-scenes.js <csv> <live-results.json> [prepared.json]');
  process.exitCode = 1;
} else {
  try {
    console.log(JSON.stringify(evaluate(csvPath, archivePath, baselinePath), null, 2));
  } catch (error) {
    // Files can contain private chat material. Emit only the failure class.
    console.error('Scene evaluation could not complete.', error.code || (
      error.constructor === Error ? error.message : error.name
    ));
    process.exitCode = 1;
  }
}
