# Insight lab 2026-W49: method

Date: 5 Dec 2026 (Saturday). Frame built and scanned the same day, from a cloud data-center address.

## How the frame was built
Purposive sample found through web search, not random. Three search passes, one per segment, each by a sub-agent using WebSearch with varied queries (cities, niches, product types, "alternatives to", "X vs Y"). Caps: saas 70 queries, agency 50, prof 50. Every domain had to appear as a URL in a search result; none filled in from memory; no site was opened during frame building. Excluded: directories, marketplaces, review sites, media, listicles, large firms and networks, public companies, AI-readiness vendors, all 1,403 domains in the six earlier frames (26 Oct to 28 Nov), and the queries used in those frames. So this is a seventh independent sample.

Counts: 227 domains (saas 77, agency 75, prof 75). Queries: saas 51, agency 19, prof 29 (all under cap).

Known weaknesses reported by the passes:
- SaaS: size judged from snippets and the agent's own knowledge, not checked; about 6 may exceed 100 people and about 5 may be very small. Developer tools about 22 of 77 (29%). Leans US and UK; Canada 2, no clear Australia or NZ. Most domains came from vendors' own "alternatives" and comparison pages, so the set favors content-heavy vendors. One domain was dropped on the agent's belief that the company was acquired (not checked).
- Agency: size from snippets only; several are likely solo consultants and a few may exceed 30 people. The first 4 queries returned almost only directories; directories were blocked from query 5 on. After that most results were pages built to rank for "[city] SEO agency", including several keyword-match domains that may be lead-generation sites rather than agencies. Continental EU 13. Several mention GEO or AI search as a service. Large cities covered on purpose this week (London, Toronto, Sydney, Chicago best).
- Prof: consulting 25, accounting 25, law 25. Canada 29, UK 13, US 12, AU 8, IE 8, NZ 4, NL 1. Accounting is all Canada and UK (fills the W48 gap, but no US/AU/IE/NZ accounting). Some "consulting" picks are managed-IT providers. Size from snippets; some may be solo practices, a few may exceed 50. Many results came from the top 10 links after directories were filtered.

## Scan
`scripts/insight-scan.js`, concurrency 3, honest user agent, robots.txt read first; homepage, robots.txt, llms.txt and a sitemap probe per site. One scan each. Analysis by `scripts/insight-analyze.js`.

## Queries

### saas
- LIMS software for small testing laboratories cloud startup
- cemetery management software mapping plots records
- sports club membership management software UK grassroots clubs
- equine stable yard management software livery
- driving school management software booking instructors
- HACCP food safety compliance app for restaurants digital temperature logs
- coworking space management software for independent operators
- sales commission tracking software alternatives to CaptivateIQ for small sales teams
- preview environments for every pull request tool startup
- Retool alternatives open source internal tool builder
- CPQ software for manufacturers configure price quote small mid-sized
- bid management software for subcontractors invitation to bid alternatives to BuildingConnected
- OKR software for startups alternatives to Lattice goals
- Algolia alternatives site search API for developers
- Pusher alternatives realtime websockets service
- self storage facility management software cloud independent operators
- print shop management software MIS for small commercial printers
- dental lab case management software cloud
- CircleCI alternatives faster CI for startups
- BrowserStack alternatives cross browser testing cheaper
- PagerDuty alternatives incident management on-call for small engineering teams
- Cloudinary alternatives image CDN optimization API
- mobile app release management and over-the-air updates tool React Native
- grant management software for small foundations and family foundations
- quality management system software ISO 9001 for small manufacturers alternatives to Qualio
- museum collections management software small museums cloud
- parking enforcement and permit management software for private car parks UK
- applicant tracking system for recruitment agencies small staffing firms alternatives to Bullhorn
- Postgres database branching tool for development and CI
- form backend service for static sites alternatives to Formspree
- brewery production planning software for craft breweries vs Ekos
- clinical trial site management software CTMS for research sites small
- golf course tee sheet and POS software independent courses
- code search tool for large codebases alternatives to Sourcegraph
- fleet maintenance software for small fleets work orders inspections
- load testing tool alternatives to k6 and JMeter for developers
- push notification service for mobile apps alternatives to OneSignal developers
- database schema migration tool declarative alternatives to Flyway Liquibase
- cloud development environments alternatives to Gitpod Codespaces
- open source product analytics alternatives to Mixpanel self-hosted
- Backstage alternatives internal developer portal for mid-size engineering teams
- authorization permissions as a service fine-grained access control alternatives to OpenFGA
- usage-based billing metering API for API companies alternatives to Metronome
- LLM observability open source tracing evals platform startup
- hosted headless browser API for scraping and automation alternatives to Browserless
- funeral home software UK independent funeral directors cloud
- event ticketing platform for small venues and festivals alternatives to Eventbrite lower fees
- energy management software for commercial buildings SME sub-metering startup
- immigration case management software for law firms alternatives to Docketwise
- secrets scanning and SBOM software supply chain security startup for developers
- catering business management software event catering quotes and orders

### agency
- independent SEO agency London small team of specialists
- boutique SEO agency New York City small team founder
- small independent SEO agency Sydney team
- independent digital marketing agency Toronto small team SEO
- "our team" SEO agency Manchester independent specialists
- content marketing agency Chicago small team B2B writers
- SEO agency Melbourne independent small team local
- SEO agency Dublin small Irish team digital marketing
- SEO company Brooklyn small agency local businesses
- London content marketing agency boutique B2B tech writers team
- Toronto SEO consultant agency small business local SEO services
- Sydney SEO agency small business no lock-in contracts
- SEO agency Berlin English-speaking international SEO small team
- content marketing agency Barcelona English B2B SaaS small team
- SEO agency Lisbon Portugal English international clients
- SEO agency Copenhagen Stockholm English B2B small agency
- Chicago SEO agency small team locally owned
- London SEO consultancy small team ecommerce technical SEO
- digital marketing agency Manchester small independent team PPC SEO

### prof
- chartered accountants Norwich small practice owner-managed businesses
- CPA firm Kitchener Waterloo Ontario small business accountants
- chartered professional accountants Kelowna BC small firm tax
- accountants Nottingham independent firm chartered certified small business
- CPA firm Ottawa small business corporate tax accountants team
- "chartered accountants" Leicester family firm "meet the team"
- CPA professional corporation Calgary owner-managed businesses tax planning "our team"
- small accounting firm Winnipeg CPA corporate and personal tax
- accountants Sheffield chartered firm sole traders limited companies independent practice
- Halifax OR Moncton OR Fredericton CPA firm small business accountants Atlantic Canada team
- boutique employment law firm Toronto lawyers "our lawyers" small firm
- solicitors Norwich OR Ipswich small independent law firm private client wills family
- estate planning attorney small firm Raleigh North Carolina wills trusts law office
- Vancouver small law firm real estate and wills lawyers notary "our team"
- small law firm Melbourne commercial lawyers boutique "our team" SMEs
- family law solicitors Galway OR Limerick small practice Ireland
- business law firm Boise Idaho small firm attorneys entrepreneurs
- Wellington NZ law firm boutique property and trusts lawyers small team
- Edinburgh OR Glasgow small firm solicitors commercial and employment "about us" independent Scottish law firm
- boutique management consultancy London operating model transformation "small team" partners
- HR consulting firm Toronto small business outsourced HR consultants team
- IT consulting firm Minneapolis managed IT small business consultancy "our team"
- strategy consulting boutique Sydney "we are a" small consultancy government and corporate clients
- nonprofit consulting firm strategic planning fundraising small consultancy Philadelphia
- HR consultancy Dublin small business outsourced HR employment advice Ireland consultants
- lean operations improvement consultancy Midlands UK manufacturing consultants small firm
- Microsoft Dynamics OR Salesforce consulting partner small consultancy Netherlands OR Belgium English
- healthcare management consulting firm Boston boutique hospitals physician practices consultants
- HR consultants Auckland small business employment relations consultancy team
