# Data sources and ingestion policy

## Geography
Pinned 2020 general-election VTD vintage, Texas Legislative Council:
https://data.capitol.texas.gov/dataset/vtds/resource/06157b97-40b8-43af-99d5-bd9b5850b15e
Direct ZIP: https://data.capitol.texas.gov/dataset/4d8298d0-d176-4c19-b174-42837027b73e/resource/06157b97-40b8-43af-99d5-bd9b5850b15e/download/vtds20g_2020.zip
Actual precinct alternatives: https://data.capitol.texas.gov/dataset/precincts
Historical county geometry: https://publications.newberry.org/ahcb/
Modern population is NOT 1902 population. Historical crosswalk and population allocation remain separate tasks.

## Historical characters
Texas Legislative Reference Library:
- https://www.lrl.texas.gov/legeleaders/members/partyListSession.cfm?leg=27
- https://www.lrl.texas.gov/legeleaders/members/partyListSession.cfm?leg=28
- Example profile: https://www.lrl.texas.gov/legeLeaders/members/memberdisplay.cfm?memberID=3236
Profiles contain stable memberID, terms, district, county, party, committee history, biography sources and photograph references. Keep sitting legislature separate from incoming session; first-day roster is not definitive election-day status.
- Federal characters: https://github.com/unitedstates/congress-legislators (CC0); join to congress-map IDs.
- State/local officials: https://www.tsl.texas.gov/arc/electionregisters
- Political operatives, candidates and convention delegates: https://politicalgraveyard.com/ (research/index only pending reuse terms)
- Political papers: https://briscoecenter.org/collections/congressional-and-political-history/
- Handbook of Texas: https://www.tshaonline.org/handbook (extract factual fields; do not republish copyrighted biographies).
- Period biographical directories: https://archive.org/details/personneloftexas00indani (1892); legislative manuals linked from individual LRL profiles.

## Portraits
Historical people: prefer authenticated LRL portrait references and congressional portrait sources, verifying item rights.
Procedural characters: prefer anonymous sitters or expressly reusable portraits, with separate asset IDs, era ranges, source identifiers and rights notes. Never treat a fictional biography as the actual identity of a sitter.
- Bain Collection: https://www.loc.gov/collections/bain/ (bulk dates 1900s–mid-1920s; collection rights https://wwws.loc.gov/rr/print/res/274_bain.html states no known copyright restrictions; verify items).
- Library of Congress collections: https://www.loc.gov/pictures/collections/ (Harris & Ewing, Brady-Handy and African American photographs assembled for 1900 Paris Exposition are useful additional candidates).
- University of Texas Cactus yearbooks, published since 1894: https://txarchives.org/utlaw/finding_aids/00085.xml (early volumes are useful for young adult portraits; verify digitized item access/rights).
- Portal to Texas History: https://texashistory.unt.edu/ (local studio portraits and yearbooks; item-level rights vary).
Do not assign demographic attributes from appearance; use documented metadata or explicitly fictional character data. Keep raw cached files out of public git until redistribution terms are checked.

## Status
Sources identified; no upstream binary data or images downloaded in the chat environment (network DNS failure). Import workflow intended to run on GitHub. No historical roster or portrait assets are represented as complete.
