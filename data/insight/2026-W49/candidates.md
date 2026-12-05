# Insight lab 2026-W49: candidates (5 Dec 2026)

Sample: 227 new domains found by web search (purposive, not random), none shared with the six earlier frames (1,403 domains). 196 homepages scored, 27 failed (14 HTTP 202 host challenges, 5 HTTP 503, 3 HTTP 403, 2 timeouts, the rest single cases), 4 skipped because robots.txt disallows our crawler. Scored by segment: SaaS 72, agency 64, professional services 60. Homepage only, one scan each, data-center address. Pooled figures cover the six frames whose raw scans are in this repo (W44, W44-r2, W45, W46, W47, W49: 1,259 scored homepages, 26 Oct to 5 Dec 2026). The W48 raw scans are not in the repo, so W48 enters pooled figures only where its candidates file gives counts.

Verdict: **No candidate is strong enough to publish this week.** The one new idea (declared "no training" vs robots.txt) is interesting but rests on 22 sites, mostly SaaS. The rest are replications of findings already in pending cards, or gaps under 5 points.

## 1. Half the sites that declare "no AI training" in robots.txt do not block any training crawler (confidence: low; do not publish)
- Claim: of the homepages whose robots.txt carries a Content-Signal line with `ai-train=no`, about half have no rule that blocks GPTBot, CCBot, Google-Extended or any other tracked training crawler.
- Evidence, pooled over six frames: 41 sites declare `ai-train=no` (3.3% of 1,259). 19 block at least one tracked AI crawler (17 of them use Cloudflare's managed robots.txt, which ships the Disallow rules with the signal). 22 (54%) block none. Per frame, declared-but-not-blocking: 3, 5, 2, 4, 2, 6. Segment: SaaS 17, agency 4, prof 1. Platform/host: mostly Next.js, Astro, HubSpot and unrecognized builds on Vercel or Cloudflare.
- Tension: a practitioner who reads `ai-train=no` expects training crawlers to be kept out. On these sites robots.txt lets them in, and the only thing standing between the content and training is whether a crawler reads and honors the Content-Signal line.
- Mechanism, as far as the data goes: Content-Signal is a preference statement, not an access rule; Cloudflare's managed file pairs it with Disallow rules, a hand-written file need not. The pattern on Vercel and modern-stack sites suggests the line was pasted from Cloudflare's example without the user-agent rules (a guess; we did not ask anyone). Enforcement may also sit in a WAF or bot-management layer we cannot see from outside, so "not blocked in robots.txt" does not mean "not blocked".
- Effect size and interval: 22 of 41 (54%); with n = 41, a binomial 95% interval is roughly 38% to 69%. No comparison group.
- Confidence: low. 22 sites, 17 of them SaaS, so no segment clears the 30-site floor; we cannot see WAF enforcement; whether any crawler honors Content-Signal is outside what a scan measures.
- Monday morning (internal): if a site says `ai-train=no`, read its user-agent rules too. Worth re-testing with a frame built for sites that publish a Content-Signal line.
- Method note: 1,259 homepages from six web-search frames, 26 Oct to 5 Dec 2026, not random. robots.txt read once per site.

## 2. Cloudflare-served sites block AI crawlers more often, even without the managed file (confidence: low; do not publish)
- Pooled: Cloudflare 40 of 612 block at least one tracked AI crawler (6.5%), other hosts 12 of 647 (1.9%). Cloudflare's managed robots.txt explains 16 of the 40 (16 of 17 managed files block, by design). Without managed files: Cloudflare 24 of 595 (4.0%) vs 1.9%, difference 2.2 points, bootstrap 95% interval 0.4 to 4.1.
- Tension: the managed toggle is the known route; a residual gap suggests Cloudflare users copy or write AI rules more often.
- Why not published: the residual gap is 2.2 points on 24 sites, under the 5-point floor, and Cloudflare use is itself tied to who the frame picks (this week SaaS on Webflow behind Cloudflare: 3 of 13 Webflow sites block, pooled Webflow 6 of 95, all on Cloudflare). Intent cannot be read from a robots.txt file.

## 3. Professional-services homepages score lower (confidence: low; do not publish)
- This sample: prof 76.8 (n=60) vs the rest, gap -4.5. Agency minus prof 5.7 (95% interval 0.6 to 10.7). Within WordPress -2.0 (27 prof). Seven samples: -0.3, -2.3, -7.6, -2.9, -11.7, -9.1, -4.5.
- Same reading as W47 and W48: within a platform the gap is under 5 points; the headline size follows how many unrecognized (likely older custom) builds the frame catches (16 of 60 prof this week).

Replication for pending cards (not new candidates):
- W48 Wix/Squarespace llms.txt (kept, medium): this week Wix 6 of 6 present, Squarespace 1 of 4. Pooled over seven samples: Wix 38 of 39, Squarespace 4 of 37. Seventh replication, same direction.
- W44 WordPress/Webflow schema: this week Webflow 8 of 13 fail Organization/WebSite schema, WordPress 8 of 77. Pooled over seven samples: Webflow 56 of 111 (50%), WordPress 41 of 648 (6%). Seventh replication.

Discarded: "Technical and trust pillars correlate (r = 0.60)" because the schema checks sit in both pillars; same artifact as every earlier run.
Discarded: "AI crawler access is the single biggest fix (8.5 points lost on average, 63% fail)" because it is mostly ordinary admin-path Disallow rules scored as limited; still awaiting the owner's review of that check.
Discarded: "The top 5% share open access, content schema and llms.txt" because the top group is 10 sites at 100 points: passing every check defines the group.
Discarded: "Blocking is up (11 of 196, 5.6%)" because per-frame rates run 0% to 7% with no trend; frames are cross-sections, not a time series.
Discarded: "Bytespider is the most blocked crawler" because it repeats the Launch Edition; pooled, 17 of 52 blockers block Bytespider only.

Note for the owner (method): HTTP 202 host challenges rose to 14 of 227 (8 last week, 6 the week before), robots.txt served as HTML on 15 sites, and 5 homepages failed title and lang together (likely interstitials). Our data-center address is meeting more challenges; the "no title and no lang = failed fetch" scanner flag is still worth adding. The W48 raw scans are missing from the repo, which limits pooled analysis; worth committing them if they exist on another machine.
