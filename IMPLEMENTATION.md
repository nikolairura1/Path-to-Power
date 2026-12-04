# Path to Power implementation roadmap

## Current milestone — v0.05 historical atlas
- [x] 9,157 permanent VTD units, 254 modern county groups.
- [x] Federal district crosswalk and historical roster snapshot.
- [x] Map-first interface, zoom, panels, draft editing.
- [x] Holding inspector and save-backed local improvement proposals (code committed; browser verification pending).
- [ ] Verified census import and historic county crosswalk.
- [ ] Historical demographic cohorts, wealth, property values, economic output.
- [ ] Dated state legislative terms, independent House and Senate groupings, officeholders and portraits.
- [ ] Historical city labels, railroad network and local infrastructure.
- [ ] County officials and party organizations.
- [ ] Browser acceptance tests and Pages publication.

## Known blockers
- Original NBER census URL returned 404. Alternate public census compilation configured; validate against 3,048,710 statewide population in 1900. County FIPS matches remain provisional, not a historical boundary crosswalk.
- LRL profile import returned HTTP 429. Stop bulk profile requests; prefer bulk records, archival manuals or permission for paced acquisition. Missing data stays unknown.
- Existing map simplification can produce internal seam artifacts. Replace independent simplification with shared topology when preparing map data.
- Federal roster is a static starting snapshot; elections and office transitions are not yet implemented.

## Holding system
Each permanent geographic unit stores historical baseline separately from mutable population, household wealth, assessed property, economic output, employment, infrastructure and project records. Counties and electoral districts aggregate their units. Infrastructure is an asset with location, owner, effective date, condition, capacity and construction history. Railroads are network edges connecting holdings, not isolated bonuses. Distinguish unknown baseline from zero. A proposal is not a completed asset. Projects require eligible authority, public or private funding, approval, construction time, maintenance, and economic effects. Political credit and obligations follow the actual decision process. Never deduct public construction from campaign treasury. Initial implementation only stores proposals. County projects require a target precinct or route before construction. Historical assets must carry provenance; procedural assets are explicitly simulated.

## Later milestones
1. v0.06 modular deterministic engine, versioned saves and tests.
2. v0.07 historical playable characters, relationships and universal actions.
3. v0.08 nominations, campaigns, turnout, elections and office transitions.
4. v0.09 legislature, committees, executive authority, budgets and development approvals.
5. v0.10 parties, factions, leadership, platforms and constitutions.
6. v0.11 institutional reform and lawful district-plan enactment.
7. v0.12 staff, interest groups, obligations and investment.
8. v0.13 frequent events and historical situations.
9. v0.14 autonomous AI, economic development, population change and succession.
10. v1.0 validated Texas 1902–1920 sandbox; national expansion thereafter.

Every release must preserve working map navigation, explicit data provenance, and deterministic game state. No mandatory runtime AI calls.
