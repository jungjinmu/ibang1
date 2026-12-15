# Supabase backend — bounded AI pilot
Project: cbmilwqzeugfhniqnpxv. Frontend stays on GitHub Pages.
The operator verified a live v1 synthetic request (HTTP 200). Deploy the current Edge Function to use private v4 shared classification. The public upload path runs locally.

1. Apply `migrations/20261211000100_backend_foundation.sql` via authorized SQL Editor or CLI.
2. Deploy Edge Function `ai-pilot` with JWT verification enabled.
3. Secrets: `OPENAI_API_KEY` (already set by operator), `OPENAI_MODEL` (available structured-output model), `AI_PILOT_USER_ID` (UUID of a nonanonymous Supabase Auth test account). Set `AI_PILOT_ENABLED=true` for synthetic testing only, false otherwise.
4. From the GitHub Pages origin, use a trusted test account's access token and public anon/publishable key. Do not share or persist the token. Example browser console (sample chat only):

```js
const worker=new Worker('analysis-worker.js?v=20261211-suitability1');
worker.onmessage=({data})=>console.log(data.aiStatus||data.stage||data.done||data.error);
worker.postMessage({key:'group',db:{serials:{},counter:0},aiPilot:{consent:true,synthetic:true,accessToken:'YOUR_TEST_USER_ACCESS_TOKEN',apikey:'YOUR_PUBLIC_ANON_KEY'}});
```

The worker uses a freshly generated synthetic sample, never an uploaded file. Default website analysis does not call AI. Authentication, rate limits (2 calls per user per UTC day; 20 global), request body cap and response ID validation apply. `store:false` is used, not a guarantee of zero provider retention. Do not send actual conversations before participant privacy/consent and deployment review.
The legacy v1 protocol has six positive-evidence adapters: R012, R028, R029, R031, R033, R055. Candidate selection is bounded, so absent evidence is unknown, not a negative judgment; all partially evaluated rules remain pending for full coverage. The model cannot supply award totals, fabricated IDs, or free-text output. The v2 protocol provides rule-specific evidence plans and local evaluators for all 36 existing AI rules, described below.

## v2: rule-by-rule synthetic testing

Replace the deployed ai-pilot source with the latest `supabase/functions/ai-pilot/index.ts` and deploy again. Existing SQL migration, secrets and test account remain unchanged. The original v1 request remains compatible.

The new API accepts `{version:2,rule:"R012",consent:true,synthetic:true,groups:[{id:"R012:0",rule:"R012",kind:"split",person:0,messages:["P0 @+0m: 오늘","P0 @+0m: 학교에","P0 @+0m: 갈게"]}]}`. Expected shape `{rule:"R012",decisions:[{id:"R012:0",label:"yes"}]}`. Labels: yes, no, na (not a valid opportunity), unknown (ambiguous). Exactly one label per submitted ID.

For testing a generated sample through the Worker, use:
```js
const worker=new Worker('analysis-worker.js?v=20261211-suitability1');
worker.onmessage=({data})=> {
  if(data.aiPage) console.log('Evidence page',data.aiPage);
  if(data.done) console.log('Result',data.snapshot?.result);
  if(data.error) console.error(data.error);
};
worker.postMessage({key:'group',db:{serials:{},counter:0},
  aiPilot:{consent:true,synthetic:true,rule:'R009',offset:0,limit:30,
    accessToken:'YOUR_TEST_USER_ACCESS_TOKEN',apikey:'YOUR_PUBLIC_ANON_KEY'}});
```
For additional pages, use `aiPage.nextOffset` and accumulate earlier `aiPage.decisions` into `aiPilot.priorDecisions` for the same sample and rule. Do not share credentials or use uploaded conversations. Current quota is still two API calls per test user per UTC day, 20 globally; full-year rule evaluation will require a separate cost/coverage design.

### Rule coverage limitations

- R017/R018/R019/R046/R047/R048/R053/R077/R104/R086/R111 currently support only 1:1 conversations, because the exports do not reliably identify a group's intended recipient. R111 also requires both participants eligible. Delay uses an observed 6-hour gap as a candidate, not a read receipt. Right-censored question windows and the unfinished last session are excluded.
- R009/R036/R058/R070/R090/R100 identify *possible* replies at adjacent sender changes within a session; the model must confirm attribution. Nonadjacent quoted/explicit reply metadata is not available. Rankings apply to those observed candidates, not all actual replies.
- R028/R029/R031/R033/R055 use keyword candidates; positive count rules are conservative (at most one event per participant/session for these rules); their full-coverage status remains pending. R059/R060/R087 retrieve repeated lexical anchors across dates, so they can miss paraphrases. R087 requires an explicit unresolved statement at last observed discussion, not silence; these are observed-evidence estimates. R104 only compares repeated exact normalized delayed-reply text and therefore misses paraphrased excuses.
- R073 checks first *recorded* token use and distinct reusers, not actual invention. R074 requires independently verified candidate IDs via `dictionaryVerified`; the model alone does not establish dictionary absence. There is no dictionary service or manual verification UI connected yet.
- Each plan is bounded at 5,000 candidates. Contexts longer than 12 messages or 180 characters per line are unavailable; they are not silently truncated. Ratio/rank evaluators with incomplete or ambiguous candidate coverage remain pending. The exact same room/rule is required for accumulated decisions. Raw evidence and decisions are not persisted in certificate snapshots.
- Default website analysis runs locally. Only the separate private pilot can submit authorized test evidence.

All 36 local evaluator paths have synthetic positive and missing-evidence fixtures. Live v2 model output, Deno deployment and classification accuracy are not yet verified.


## Automatic private-link test page (v3)

The page is unlisted, NOT access-controlled merely by its URL. A random secret capability in the URL fragment replaces login. Do not commit or share the capability publicly.

One-time setup in the Supabase project:

1. In SQL Editor, run `supabase/migrations/20261211000200_private_ai_quota.sql` (requires the existing foundation migration).
2. Open https://knmseo.github.io/ibang/ai-test.html without a fragment. Enter the legacy public anon JWT and generate a link locally. Save the displayed SHA-256 digest as Edge Function secret `AI_TEST_LINK_SHA256`. Retain the generated link privately. If you already created a link, it remains valid; no need to regenerate. Keep `AI_PILOT_ENABLED=true`, existing `AI_PILOT_USER_ID` and OpenAI secrets. Set `AI_PRIVATE_UPLOAD_ENABLED=true` only for consented test files.
3. Redeploy the current `supabase/functions/ai-pilot/index.ts`. Keep the existing gateway JWT verification setting enabled. The legacy anon JWT admits the request at the gateway; the independent secret token hash authorizes the private test.
4. Open the generated link. No email/password login is needed. Its fragment is removed after reading; reopen the original private link after reload.
5. Select any supported export file, confirm all participants' consent, read locally, and run the automatic 36-rule test. Optional expandable preview contains the exact mixed-rule batches. Use the existing certificate results button afterward. The public upload flow is unchanged.

All 36 rule plans are attempted, but only applicable rules with usable candidate evidence can be sent. At most 120 evenly spaced candidates per rule, 60 candidate groups per batch, 20KB per client request, 60 requests per run, 3 concurrent requests, and 120 server-reserved requests per UTC day across private-link tests. Actual coverage and errors are shown per rule; unknown and unsent candidates are not negative evidence. R074 still requires independent dictionary/manual verification. Large exports, group questions and long contexts can remain pending. Native browser and live v3 deployment remain unverified.

The quota is reserved before OpenAI requests; cancellation stops future batches after currently running requests complete. The private capability is kept in memory only, not saved in the result. Participant names/phone numbers/emails/URLs are minimized where possible, but this is not full anonymization. No original conversation or AI decisions are saved in the result snapshot. Disable test flags and rotate/remove the digest when finished. `store:false` does not guarantee zero provider retention.

### Batch recovery

The v3 function requires a label for every submitted candidate ID in its structured model output; the API still returns the same decisions array. It reports output-limit and missing-label failures separately. The test page uses batches of up to 48 groups, continues unaffected batches and splits incomplete responses or retries transient failures with bounded recovery (depth 2). The existing 60-request run cap includes recovery requests; the 120/day server quota is unchanged. Successful decisions remain in memory and are never counted twice. A terminal authorization or quota error stops new requests. Incomplete evidence stays pending. Redeploy the updated function to use the new output schema; no SQL or secret changes are needed.

## Shared classification (v4)

Deploy the updated `ai-pilot` with the existing JWT gateway verification, private-link digest and private v3 quota table. The private page negotiates v3/v4 before presenting the exact plan for approval and checks access again before transmission. Legacy API callers can continue using v1–v3. Keep the private-file flag off unless all participants have consented to the private test. The v4 endpoint does not need a new schema migration or wider access.

Each batch carries up to 48 evidence blocks and 96 semantic checks under the existing byte and request limits. Identical evidence is sent once, common direct-reply and question-answer checks are projected back to rule IDs locally, and distinct questions about an evidence block receive independent labels. See `docs/ai-classification-benchmark.md` for measured request volume, estimated cost and synthetic coverage.

## Certificate short links

On a reviewed staging database, apply `20261211000300_certificate_links.sql` and deploy `certificate-links` with `--no-verify-jwt`. Keep the Edge Function's service role key in Supabase. Set `CERT_LINKS_ORIGIN` if the app uses an origin other than `https://knmseo.github.io`, and turn on `CERT_LINKS_ENABLED=true` after staging verification. Browser fallback uses the existing long link on an unavailable endpoint, time-out, quota or oversized certificate.

The Edge Function accepts ciphertext up to 2 KiB and uses random 128-bit codes. Only the browser has the AES-GCM key. It is part of the shared URL fragment and never submitted to Supabase. Treat the complete link as a private bearer capability. The service-only SQL write quota is global, 30 per minute and 1,000 per UTC day, without collecting requester identifiers. Short links are durable with no automatic expiry in this migration. Confirm retention and deletion policy before enabling production writes. No deployment is performed by the test commands.

## Global issuance preparation

Apply `20261211000400_global_issuance.sql` after the foundation migration on staging. Both new RPCs are service-role only. `ibang_record_issuance(p_items)` accepts 1–100 records and returns the stable `G-<bigint>` serial and first issuance time in request order. Retries, including overlapping results from different clients, preserve the existing record for the same keys. The database allocates unique serials and may leave gaps. Local numeric serials and existing certificate links retain their format.

`issuance.js` prepares records from a fresh, locally analyzed result and its separately issued applications. Its caller supplies at least 32 random secret bytes via a trusted operator process. Only domain-separated HMAC-SHA256 digests for room, recipient and issuer, plus the rule ID, go to the service. The room key uses the first 50 normalized parsed messages and is stable across identical parsed inputs with a shared key. Export cutoffs, timestamp interpretation and key rotation can change the room key. Keep the key off public pages and out of the repository and database.

`ibang_issuance_rarity()` returns all 120 active rules. Issuance share is recorded rule issuances divided by all recorded catalog issuances. Room share is distinct rooms that received the rule divided by distinct rooms with any catalog issuance. Rarity is one minus room share. OBS/DEF fallback documents are excluded from both denominators, no record means a null rate when the denominator is zero, and unissued rules have an observed share of zero once data exists. Counts measure recorded issuance, including any authorized additional issuance, so they reflect adoption and allocation as well as eligibility. Keep sample and demo runs out of the live ledger.

Before a live rollout, approve opt-in collection, common key provisioning, timezone and re-export identity behavior, eligible data sources and minimum sample size. Agree on retention and removal procedures, then evaluate whether to integrate empirical rarity into scoring. Public analysis and legacy local numbering use their current behavior until an authorized writer is integrated.

### Test issuance pool

Apply `20261211000500_test_issuance.sql` after the global issuance migration to add the service-only `ibang_record_test_issuance(p_items)` RPC. The trusted test operator uses this endpoint for sample, staging and private pilot results. It uses an independent table and sequence, returning `T-<number>` while the existing production RPC continues to return `G-<number>`. Production rarity reads only the production ledger. Use separate operator HMAC keys for the two environments. Only trusted service clients can write to either global ledger.

## Budgeted private AI (v5)

Apply `20261211000600_private_ai_budget.sql` after the private daily quota migration, then deploy the latest `ai-pilot` with its existing JWT and private-link settings. Configure a structured-output, byte-level model in `AI_BUDGET_MODEL` and its actual uncached and output prices in `AI_BUDGET_INPUT_USD_PER_M` and `AI_BUDGET_OUTPUT_USD_PER_M` in USD per million tokens. For the illustrative prices of 0.40 and 1.60, the 5,000-input and 500-output budget estimates $0.0028. The server rejects configured estimates above $0.003. Compare recorded token usage with the billing statement before any public rollout.

The private test page defaults to the one-request budget mode. It selects complete bundles for minimum-event rules that could qualify and leaves other rules pending. Choose **전체 진단 모드** for existing v3/v4 coverage testing. The budget request has a distinct run ID, at most 18 checks, a conservative request-size check with framing allowance, and no automatic retries. Test charges are recorded in `ibang_budget_ai_runs`. A reservation with blank usage has an unknown cost. Test runs are excluded from the production contribution report.

## Recap writing pilot (v6)

The private test page defaults to caption-writing for the new certificate catalog. A confirmed run sends fixed award IDs and whitelisted numeric facts, with no names, dates, message excerpts, or room IDs. The existing private test-link authorization, file-consent flag, v5 budget ledger, duplicate-run guard, and configured budget model apply. Model output is short Korean text, validated before decorating the locally issued cards. Shared links use the browser-derived caption. Redeploy the Edge Function to enable v6 on an existing private setup. No SQL migration or public model call is required.

## Ad placements and production measurement

Apply `20261211000700_analysis_economics.sql` followed by `20261215000200_analysis_ads_reporting.sql`. Deploy `analysis-start` with JWT verification enabled and set `ECONOMICS_METRICS_ENABLED=true`. The site calls the endpoint using the project's public `apikey`. The rate-limited endpoint accepts a random ID from `https://thisbang.com`, counts it once, and stores reporting dates. Demo rooms, private tests, cached result views, and other hosts are excluded. Receipt details and the daily upload-count view are service-readable only.

AdSense Auto ads stay off. The configured manual units are iBang | Stats Card 1, iBang | Stats Card 2, and iBang | Stats Bottom Banner. Each gets a single ad request per page visit when visible. AdSense site approval determines whether real ads are served.

Export `select date, uploads from public.ibang_ad_uploads_daily order by date;` as `uploads.csv` from the operator SQL Editor. In AdSense Reports, use the Google billing time zone (America/Los_Angeles) and USD with Day, Ad unit, Impressions, and Estimated earnings. Export the same full dates as `adsense.csv`. The report includes only the three iBang unit IDs or names.

```sh
node scripts/ad-revenue-per-upload.js adsense.csv uploads.csv 2026-12-15 2026-12-21
```

This gives estimated publisher revenue per started upload and per 1,000 uploads. The separate unit economics report can also include AI and other actual costs.

Run `node unit-economics.js report.json` with the sums for that period. Supply production AI costs and other variable costs in USD. The planned cost is per started analysis, averaged over analyses where AI runs and where it stays local.

```json
{
  "productionAnalyses": 1000,
  "placements": [
    {"placement": "stats cards", "paidImpressions": 3400, "publisherNetUsd": "6.65"},
    {"placement": "bottom banner", "paidImpressions": 800, "publisherNetUsd": "1.30"}
  ],
  "productionAiUsd": "0",
  "otherVariableUsd": "1.50",
  "plannedAiUsdPerAnalysis": "0.003"
}
```

Compare actual contribution, break-even AI spend, and projected contribution at the planned spend. Use measured earnings and server usage before deciding on a public AI rollout.

### Personal certificate writing

Apply `20261215000100_scene_recap_quota.sql` and then `20261215000300_scene_recap_personal_quota.sql` before deploying `scene-recap` with its existing public opt-in settings. The browser sends up to 24 assigned certificates in a request of at most 40,000 bytes, prioritizing one per recipient. The request contains anonymous participant aliases, local facts, and redacted evidence when available. One Luna call returns only a proposed title and citation for each allowed ID. The older Set A protocol still reserves up to two calls.

Keep `SCENE_RECAP_DAILY_CALLS=20` and `SCENE_RECAP_ENABLED=true` for the opt-in deployment. The function accepts `https://thisbang.com` and the existing `SCENE_RECAP_ORIGIN`, which defaults to `https://knmseo.github.io`. `SCENE_RECAP_MODEL` defaults to `gpt-6-luna`. The quota ledger keeps the random run ID, UTC date, and reserved call count. Requests use `store:false`. OpenAI's data retention policies still apply.
