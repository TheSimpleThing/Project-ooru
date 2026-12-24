# OORU · Immersion and open-source plan

## A first playable day

Water the kitchen garden, cook dosa, then take a neighbour to Mohanur station. Check the departure board, hear a Tamil announcement, watch the train arrive and see the neighbour board. Drive home to find the garden and clock have advanced by the same amount of time. A missed train leads to another departure or tea at the stall. Players can also spend the day exploring.

Use fictional people and a fictional timetable. The following items are proposals.

## Gameplay priorities

| Order | Addition | First playable version and acceptance check |
| --- | --- | --- |
| 1 | One clock across scenes | Pass world time into the house, both driving sequences and station. Replace fixed morning lighting. A night departure stays dark, station lights come on and the return does not reset the hour. |
| 2 | Fair time and saves | Define travel duration once for each route. Watching and skipping cost the same game time. Pause in menus and hidden tabs by default. Save clock, location, parked car, needs, crops and profile together. Reload safely on foot with a recoverable backup. |
| 3 | Working railway | Start with one stopping passenger service on Platform 1. Connect the board, platform announcement, train doors and passengers to the same arrival event. Keep passengers off the rails. Test arrival, late arrival, departure and reload during a stop. |
| 4 | Familiar faces | Give a neighbour, tea seller and station employee names, short routines and Tamil and English dialogue. The neighbour remembers a previous lift. |
| 5 | A reason to travel | Add an optional station drop-off with a clear meeting point, a flexible departure window and a missed-train alternative. Save the outcome so it cannot repeat on reload. |
| 6 | Local sound | Layer morning birds, a milk delivery bell, passing scooters, station fans and a distant horn. Fade by distance and room. Offer captions, separate volume controls and a mute option. |
| 7 | Kitchen and economy | Grow one ingredient for chutney, buy batter and sell surplus produce at Thursday Market. Show prices in rupees, stock and receipts. Keep a free basic meal available. |
| 8 | Neighbourhood life | Start with a walking route along the frontage, a tea kadai and a small shop. Add shaded verandas, changing kolams, cycles, parked two-wheelers and dogs that react to nearby movement. |
| 9 | Bus Stand | Enable this drop point once it has a working route, safe arrival, bus bay, ticket counter and return trip. Reuse the journey and timetable systems. |
| 10 | Kandhamalai Temple | Build the hill approach, parking, walking path and flower stall. Review local details with residents. Enable the destination when a round trip works. |
| 11 | Weather and seasons | Rain changes road colour, sound and garden watering. Add festival decorations and market-day crowds with a low-density setting. |
| 12 | Exploration and accessibility | Add remappable controls, touch movement, readable Tamil fonts, reduced camera motion, a route overview and optional cutscene skips. Test keyboard-only play and small screens. |

### Code starting points

- One clock and travel duration belong in src/map/world_clock.ts. Current time is based on the page session and sleep. Check src/map/map_view.ts, src/map/station_view.ts and src/map/station_journey.ts for fixed lighting and updates skipped during travel.
- Preserve existing saves from src/player/profile.ts, src/player/needs.ts and src/map/crops.ts. Version the combined format and test a migration without deleting old data.
- Give destinations stable IDs, an arrival point, a parking point, a route, a return route and an availability flag. Use this list for both the map and car prompt. Keep existing driving controls and camera transitions.
- Store dialogue, NPC schedules and timetable entries in small validated data files. Use the station as the first example before building a general editor.

## Public release checklist

| Priority | Work | Completion check |
| --- | --- | --- |
| Before sharing | Separate the public demo from the personal build | Use a fictional home and player, with no real home pin, family nameplate, private floor plan, personal references or precise home route. Review the source, GLBs, Blender files, images, tests, generated JSON, distribution folder and history. Verify the public project works without private files. |
| Before sharing | Document sources and permissions | Record author, source, permission, required credit and modifications for every model, texture, font, sound, brand and map layer. Replace uncertain items, including branded vehicle details if needed. Keep reference photos private unless cleared. |
| Before sharing | Rebuild uncertain map layers | src/map/nehru_nagar.ts includes geometry estimated from a supplied satellite screenshot. For a public edition, independently rebuild this layer from permitted data, field observations or fictional streets. Review the [Google Maps terms](https://www.google.com/help/terms_maps/). Retain [OpenStreetMap attribution and licensing](https://www.openstreetmap.org/copyright) and review database-sharing obligations for the distributed extract. |
| Before sharing | Choose licenses by component | Consider [MIT](https://choosealicense.com/licenses/mit/) for original code and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) for original art and audio cleared for reuse. Keep data and third-party notices separate. Record the owner's decisions in license files and an asset register. |
| First release | Make setup reproducible | Refresh README, GAME_DESIGN and ROADMAP. Document a tested Node version, npm ci, dev, build, browser requirements, asset export and one playable round trip. Confirm with a fresh checkout. |
| First release | Automate checks | Add an npm test entry for all six scripts/check_*.mjs checks, typecheck and production build in CI. Add browser smoke tests for both station journeys, skips, save migration and offline asset failures. |
| First release | Make contributions easy | Add CONTRIBUTING, code of conduct, security reporting, bug and feature templates, sample Tamil translation, example shop and Blender export checklist. Require source and license information for contributions. |
| After launch | Support community content | Start with data-only packs for recipes, shops, translations and schedules. Validate paths, file sizes and IDs. Provide a sample pack and compatibility version. |
| After launch | Keep the game playable on modest hardware | Measure load time, frame time and memory on WebGL 2 and WebGPU. Add adjustable shadows, traffic and vegetation. Publish a versioned static demo after review. |

## Suggested first three milestones

1. **One continuous evening.** Walk out at dusk, reach a lit station, skip or watch either drive, reload and return home with consistent time and needs.
2. **One train and one neighbour.** Complete a station drop-off, including the missed-train branch, with captions and bilingual prompts.
3. **One public demo.** A contributor can clone the sanitized project, run the checks, change a dialogue line and play the entire trip without any private files.

Work on the privacy and source review alongside milestone one. Defer multiplayer, a general mod editor and town-wide traffic until the first trip, save format and public content boundaries are stable.
