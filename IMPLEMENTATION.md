# Path to Power implementation roadmap

## Current milestone — v0.05 historical atlas
- [x] 9,157 permanent VTD units, 254 modern county groups.
- [x] Federal district crosswalk and historical roster snapshot.
- [x] Map-first interface, zoom, panels, draft editing.
- [x] Holding inspector and save-backed local improvement proposals (code committed; browser verification pending).
- [x] Verified census import and historical county crosswalk: 243 counties, 9,157 units, 3,048,710 residents.
- [ ] Historical demographic cohorts, wealth, property values, economic output.
- [x] Session-level state legislative rosters, independent House and Senate groupings and portraits; exact individual term dates still pending.
- [ ] Historical city labels, railroad network and local infrastructure.
- [ ] County officials and party organizations.
- [x] Pages publication and fast map-tab regression checks; full browser test separately available.

## Known blockers
- Newberry historical county crosswalk verified; population is uniformly allocated within historical census counties, not measured precinct populations.
- NHGIS economic and demographic extract publication permission remains unresolved. Do not publish restricted extract values.
- LRL profile import returned HTTP 429. Stop bulk profile requests; prefer bulk records, archival manuals or permission for paced acquisition. Missing data stays unknown.
- Existing map simplification can produce internal seam artifacts. Replace independent simplification with shared topology when preparing map data.
- Federal roster is a static starting snapshot; elections and office transitions are not yet implemented.

## Holding system
Each permanent geographic unit stores historical baseline separately from mutable population, household wealth, assessed property, economic output, employment, infrastructure and project records. Counties and electoral districts aggregate their units. Infrastructure is an asset with location, owner, effective date, condition, capacity and construction history. Railroads are network edges connecting holdings, not isolated bonuses. Distinguish unknown baseline from zero. A proposal is not a completed asset. Projects require eligible authority, public or private funding, approval, construction time, maintenance, and economic effects. Political credit and obligations follow the actual decision process. Never deduct public construction from campaign treasury. Initial implementation only stores proposals. County projects require a target precinct or route before construction. Historical assets must carry provenance; procedural assets are explicitly simulated.

## Simulation architecture
The engine owns daily progression, seeded randomness, staff assignments, political support actions, event resolution and save migrations. The interface calls the engine and renders state. Version 1 saves migrate to version 2 on loading; the storage key remains unchanged. Existing fictional characters are retained until historical playable characters are implemented. Holding proposals currently remain UI-managed state.

## Later milestones
1. v0.06 modular deterministic engine, versioned saves and tests — implemented in engine.js; existing UI connected; deployment validation pending.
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


## Political agreements and objectives
The diplomatic acceptance rule is deterministic: sum of modifiers >= 0 means acceptance, otherwise refusal. Donor consent is a separate deterministic decision. No random rerolls of identical offers. Any future hidden factors must be stable, context-dependent modifiers rather than random checks.
Active goals must ultimately reference concrete institutional objects: bill ID and requested vote, committee ID and candidate, nomination and contest, etc. An agreement records a specific obligation, beneficiary and outcome; actual votes or other institutional actions fulfill or breach that obligation, affecting personal opinion and public credibility. Current policy and committee goals and manual endorsement fulfillment are temporary prototypes until the legislative mechanism exists. Staff promises already consume actual staff time.
Character selection uses the historical House/Senate map. Player mode distinguishes sitting and incoming territories using session-level county memberships until dated terms and exact district boundaries are available.
