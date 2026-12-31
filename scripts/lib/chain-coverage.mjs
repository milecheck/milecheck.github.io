// Places where MileCheck has no chain or traction reports to show. One list for the whole site.
// Source: the 12/31/2026 chain alerts audit of all 50 states, DC and Canada. The app uses the same words.
// Rhode Island is not here: its feed answered but was empty that night, so it is untested, not missing.
// When a place gets a feed, take it off this list and run add-chain-coverage.mjs and sky-road-pages.mjs.
export const NO_CHAIN_STATES = { PA: 'Pennsylvania' };
export const NO_CHAIN_PLACES = ['Pennsylvania', 'Washington, DC', 'Ontario', 'Saskatchewan', 'New Brunswick', 'Nova Scotia', 'Prince Edward Island', 'Newfoundland and Labrador', 'Yukon', 'Northwest Territories', 'Nunavut'];
const list = NO_CHAIN_PLACES.map((x) => x.replace('Washington, DC', 'Washington DC'));
export const NOTE = `Chain alerts unavailable in: ${list.slice(0, -1).join(', ')} and ${list.at(-1)}. Check the official road site there.`;
