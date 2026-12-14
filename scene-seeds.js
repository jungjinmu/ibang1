/* Evidence seeds from the offline A/B reducer. Ranges and beats index the same sorted source rows. */
(function (root) {
  'use strict';
  const MINUTE = 60_000;
  const HOUR = 60 * MINUTE;
  const SYSTEM_JOIN = /^.+ invited (.+)\.$/;
  const SYSTEM_LEAVE = /^(.+) left this chatroom\.$/;
  const SHORT_TERM = /^[가-힣]{2,6}$/u;

  const CUES = {
    guess: /뭐\s*먹게|뭐게|맞[혀춰]\s*봐|무슨\s*맛일까/u,
    guessFeedback: /땡|틀렸|아니야|맞았/u,
    reveal: /정답|내가\s*사랑하는|사실은|사실\s/u,
    reply: /그래|맞네|라니|이젠|인정|[ㅋㅎ]{2,}|[\u003f!]\s*$/u,
    game: /(?:끝말잇기|스무\s*고개|초성퀴즈).{0,12}(?:하자|할래|하실|ㄱ)/u,
    detour: /그러기\s*전에|(?:전화번호|연락처|번호).{0,20}(?:주면|알려|줘)|일단\s*먼저/u,
    restart: /(?:시작|하자).{0,16}(?:아니|언제|안\s*해)|(?:언제|아직).{0,10}시작/u,
    sleep: /\d{1,2}\s*시에?\s*(?:자|잤).{0,35}\d{1,2}\s*시에?\s*(?:일어나|일어났|깼)/u,
    analogy: /평행\s*이동|동형\s*사상|시차|리셋|수렴|좌표|공식|타임\s*슬립/u,
    transit: /(?:역|정거장|역앞|정류장).{0,10}(?:놓쳤|지나|못\s*내)|잘못\s*내림/u,
    consequence: /다음.{0,6}(?:정거장|정류장|역)|와\s*버림|돌아가|걸어가야/u,
    correction: /전\s*정거장|전\s*정류장|눌렀어야지|내렸어야|진짜레전드/u,
    prediction: /예상|예언|예측|왠지|것\s*같/u,
    observed: /많네|많다|시끄럽네|시끄러워|시끄럽다|예상대로/u,
    breakfast: /조식|아침\s*식사/u,
    favorable: /중요|필수|맛도리|좋았|포함|먹자|먹을래/u,
    reject: /포기|필요\s*없|빼자|버리|굳이/u,
    milestone: /(?:백|100|200|300|일주년|\d+주년)\s*일|기념일|일주년/u,
    voucher: /(?:교환권|기프티콘|상품권).{0,35}(?:환불|만료|안\s*써|까먹)/u,
    examFile: /^File:.*(?:중간고사|기말고사|시험)/u,
    mealStudy: /(?:밥|저녁|점심)\s*(?:먹고|부터|부터\s*먹고).{0,20}(?:공부|시작|집중)/u,
  };

  function bump(map, key, amount = 1) {
    map.set(key, (map.get(key) ?? 0) + amount);
  }

  function upperBound(events, target, rows) {
    let lo = 0;
    let hi = events.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (rows[events[mid]].time < target) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  function collectSeeds(rows, expired, isRoomNoise) {
    const cueIndex = Object.fromEntries(Object.keys(CUES).map((key) => [key, []]));
    const terms = new Map();
    const syllables = new Map();
    const dates = new Map();
    const invites = new Map();
    const buckets = new Map();
    let firstSettlement = -1;

    function add(frame, beats, ranges, score) {
      const minRow = rows.length - 1;
      const requiredRows = Object.entries(beats).flatMap(([role, value]) => {
        if (role === 'durationSeconds') return [];
        if (typeof value === 'number') return [value];
        return Array.isArray(value) ? value : [];
      });
      const spans = [];
      for (const [a, b] of ranges) {
        let first = Math.max(0, a);
        const last = Math.min(minRow, b);
        for (let i = first + 1; i <= last + 1; i++) {
          if (i <= last && rows[i].time - rows[i-1].time <= 20 * MINUTE) continue;
          if (requiredRows.some((beat) => beat >= first && beat < i)) spans.push([first, i - 1]);
          first = i;
        }
      }
      if (!spans.length) return;
      const candidate = { frame, beats, spans, score };
      const bucket = buckets.get(frame) ?? [];
      const overlap = bucket.findIndex((previous) => previous.spans.some(
        ([a, b]) => spans.some(([c, d]) => a <= d && c <= b && Math.min(b,d) - Math.max(a,c) >= 7),
      ) && previous.spans[0][0] === spans[0][0]);
      if (overlap >= 0) {
        if (bucket[overlap].score >= score) return;
        bucket.splice(overlap, 1);
      }
      bucket.push(candidate);
      bucket.sort((a, b) => b.score - a.score);
      if (bucket.length > 12) bucket.pop();
      buckets.set(frame, bucket);
    }

    for (const [i, row] of rows.entries()) {
      if ((i & 511) === 0 && expired()) return { complete: false, candidates: [] };
      const { day, time, actor, text } = row;
      const joined = SYSTEM_JOIN.exec(text);
      const left = SYSTEM_LEAVE.exec(text);
      if (joined) {
        invites.set(joined[1], i);
        continue;
      }
      if (left) {
        const start = invites.get(left[1]);
        invites.delete(left[1]);
        if (start !== undefined && time - rows[start].time <= 10 * MINUTE) {
          const duration = (time - rows[start].time) / 1000;
          const nearbyStart = Math.max(start + 1, i - 6);
          const farewellAt = rows.slice(nearbyStart, i).findLastIndex((r) => r.actor === left[1]) + nearbyStart;
          const limits = Math.min(i, start + 120);
          const settlementOffset = rows.slice(start + 1, limits).findIndex(
            (record) => record.text.startsWith('정산 내용을 확인해주세요.'),
          );
          const settleAt = settlementOffset === -1 ? -1 : start + settlementOffset + 1;
          add('brief_membership', { entry: start, exit: i, farewell: farewellAt < nearbyStart ? [] : [farewellAt], durationSeconds: duration },
            [[start, Math.min(i, start + 12)], [Math.max(start, i - 6), i]], 100 - Math.min(duration / 60, 9));
          if (settleAt !== -1 && settleAt > start + 12 && settleAt < i - 6) {
            add('membership_settlement', { entry: start, notice: settleAt, exit: i }, [[start, start + 3], [settleAt, settleAt], [i - 3, i]], 90);
          }
        }
        continue;
      }
      const dayIndices = dates.get(day) ?? [];
      dayIndices.push(i);
      dates.set(day, dayIndices);
      if (firstSettlement < 0 && text.startsWith('정산 내용을 확인해주세요.')) firstSettlement = i;

      const searchable = text.length <= 512 ? text : text.slice(0, 512);
      for (const [cue, pattern] of Object.entries(CUES)) {
        if (pattern.test(searchable)) cueIndex[cue].push(i);
      }
      const term = text.length < 13 ? text.replace(/^[\s,.!?~…]+|[\s,.!?~…]+$/gu, '') : '';
      if (SHORT_TERM.test(term)) {
        const variants = terms.get(term) ?? [];
        variants.push(i);
        terms.set(term, variants);
      }
      for (let j = 0; j < searchable.length; j++) {
        const code = searchable.charCodeAt(j);
        if (code >= 0xac00 && code <= 0xd7a3) bump(syllables, searchable[j]);
      }
    }

    if (firstSettlement !== -1) {
      add('settlement_notice', { first: firstSettlement }, [[firstSettlement - 2, firstSettlement + 2]], 89);
    }

    function nearby(event, anchor, { minutes = 12, maxRows = 36, predicate = () => true } = {}) {
      const hits = cueIndex[event];
      const start = upperBound(hits, rows[anchor].time, rows);
      const stop = rows[anchor].time + minutes * MINUTE;
      for (let k = start; k < hits.length; k++) {
        const match = hits[k];
        if (match - anchor > maxRows || rows[match].time > stop) break;
        if (match > anchor && predicate(match)) return match;
      }
      return -1;
    }

    for (const anchor of cueIndex.guess) {
      const sameSpeaker = (i) => rows[i].actor === rows[anchor].actor;
      const feedback = nearby('guessFeedback', anchor, { predicate: sameSpeaker });
      const explicitReveal = nearby('reveal', anchor, { predicate: sameSpeaker });
      const reveal = explicitReveal >= 0 ? explicitReveal : feedback;
      if (reveal < 0 || !rows.slice(anchor + 1, reveal).some((r) => r.actor !== rows[anchor].actor)) continue;
      const reaction = nearby('reply', reveal, { minutes: 4, maxRows: 12, predicate: (i) => rows[i].actor !== rows[anchor].actor });
      add('prompt_guess_reveal', { prompt: anchor, reveal, reaction: reaction < 0 ? [] : [reaction] },
        [[anchor - 2, Math.max(reveal + 7, reaction + 2)]], 80 + (reaction >= 0 ? 10 : 0));
    }

    for (const anchor of cueIndex.game) {
      const detour = nearby('detour', anchor);
      const restart = detour < 0 ? -1 : nearby('restart', detour, { minutes: 15, maxRows: 34 });
      if (restart >= 0) add('proposal_detour_restart', { proposal: anchor, detour, restart }, [[anchor - 1, restart + 2]], 96);
    }

    for (const anchor of cueIndex.sleep) {
      const analogy = nearby('analogy', anchor, { minutes: 5, maxRows: 12, predicate: (i) => rows[i].actor !== rows[anchor].actor });
      if (analogy >= 0) add('mundane_event_technical_analogy', { event: anchor, analogy }, [[anchor - 2, analogy + 3]], 99);
    }

    for (const anchor of cueIndex.transit) {
      const consequence = nearby('consequence', anchor, { maxRows: 14, predicate: (i) => rows[i].actor === rows[anchor].actor });
      if (consequence < 0) continue;
      const correction = nearby('correction', consequence, { maxRows: 12, predicate: (i) => rows[i].actor !== rows[anchor].actor });
      add('reported_mishap_reaction', { event: anchor, consequence, correction: correction < 0 ? [] : [correction] },
        [[anchor - 6, Math.max(consequence + 5, correction + 2)]], 89 + (correction >= 0 ? 8 : 0));
    }

    function linkLater({ frame, setup, outcome, hours, rank, support = () => true, twoActors = false, matchDay = false, quality = () => 0 }) {
      for (const [index, anchor] of setup.entries()) {
        if ((index & 127) === 0 && expired()) break;
        const base = rows[anchor].time;
        let best = -1;
        let bestRank = -Infinity;
        const first = upperBound(outcome, base + MINUTE, rows);
        for (let k = first; k < Math.min(first + 12, outcome.length); k++) {
          const target = outcome[k];
          const elapsed = rows[target].time - base;
          if (elapsed > hours * HOUR || (matchDay && rows[target].day !== rows[anchor].day)) break;
          if (!support(anchor, target)) continue;
          const sameSpeaker = rows[target].actor === rows[anchor].actor;
          const candidateRank = (sameSpeaker && !twoActors ? 4 : 0) + quality(anchor, target) - Math.min(elapsed/HOUR, 4) * 0.15;
          if (candidateRank <= bestRank) continue;
          best = target;
          bestRank = candidateRank;
        }
        if (best < 0) continue;
        add(frame, { setup: anchor, later: best }, [[anchor - 3, anchor + 6], [best - 4, best + 7]], rank + bestRank);
      }
    }

    linkLater({
      frame: 'prediction_observation', setup: cueIndex.prediction.filter((i) => isRoomNoise(rows[i].text)),
      outcome: cueIndex.observed.filter((i) => isRoomNoise(rows[i].text)), hours: 8, rank: 90,
      support: (a, b) => rows[a].actor === rows[b].actor,
    });
    linkLater({
      frame: 'preference_and_opposition', setup: cueIndex.favorable.filter((i) => CUES.breakfast.test(rows[i].text)),
      outcome: cueIndex.reject.filter((i) => CUES.breakfast.test(rows[i].text)), hours: 12, rank: 92,
      twoActors: true, matchDay: true,
      quality: (a) => /(?:중요|필수)/u.test(rows[a].text) ? 4 : 0,
    });
    linkLater({
      frame: 'milestone_and_logistics', setup: cueIndex.milestone, outcome: cueIndex.voucher, hours: 16, rank: 91,
      matchDay: true, support: (a, b) => rows[a].actor === rows[b].actor,
    });
    linkLater({
      frame: 'study_day_meal_plan', setup: cueIndex.examFile, outcome: cueIndex.mealStudy, hours: 24, rank: 90,
      matchDay: true, support: (a, b) => rows[a].actor === rows[b].actor,
    });

    if (expired()) return { complete: false, candidates: [] };
    const memes = [];
    for (const [term, indices] of terms) {
      if (indices.length < 5) continue;
      const users = new Set(indices.map((i) => rows[i].actor));
      const allDays = new Set(indices.map((i) => rows[i].day));
      if (users.size < 2 || allDays.size < 3) continue;
      const uncommon = Math.min(...Array.from(term, (char) => syllables.get(char) ?? Infinity));
      memes.push([term, indices, indices.length ** 2 / uncommon]);
    }
    memes.sort((a,b) => b[2] - a[2]);
    const topMemes = memes.slice(0, 12);
    const uses = new Map(topMemes.map(([term]) => [term, []]));
    for (const [i, row] of rows.entries()) {
      if ((i & 511) === 0 && expired()) return { complete: false, candidates: [] };
      const searchable = row.text.length <= 512 ? row.text : row.text.slice(0, 512);
      for (const [term, hits] of uses) {
        if (searchable.includes(term)) hits.push(i);
      }
    }
    for (const [rank, [term]] of topMemes.entries()) {
      const hits = uses.get(term);
      if (hits.length < 3) continue;
      const first = hits[0];
      const last = hits.at(-1);
      const earliestOutsideAuthor = hits.find((i) => rows[first].actor !== rows[i].actor) ?? hits[1];
      const earliestInPhrase = hits.find((i) => rows[i].actor !== rows[first].actor &&
        rows[i].text.length >= term.length + 6 && rows[i].text.length <= 160);
      const selectedHits = [...new Set([first, earliestOutsideAuthor, earliestInPhrase, hits[Math.floor(hits.length / 2)], last])]
        .filter((i) => i !== undefined);
      add('shared_catchphrase', { first, variants: selectedHits.slice(1), term },
        selectedHits.sort((a, b) => a - b).map((i) => [i - 2, i + 3]), 96 - 2*rank);
    }

    for (const [day, indices] of dates) {
      if (indices.length < 12 || indices.length > 180) continue;
      const mid = indices[indices.length >>> 1];
      add('quiet_window', { middle: mid, day }, [[mid - 5, mid + 6]], 30 + Math.min(10, indices.length / 15));
    }

    return { complete: !expired(), candidates: [...buckets.values()].flat() };
  }

  const api = { collectSeeds };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SceneSeeds = api;
})(typeof self !== 'undefined' ? self : globalThis);
