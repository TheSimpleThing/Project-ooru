# Ooru | An evening in Mohanur

**Development review · 24 December 2026 · Internal**  
[Illustrated report with all 12 references](../output/pdf/ooru_development_review.pdf) · [Art direction](ART_DIRECTION.md) · [Earlier immersion plan](immersion_and_open_source.md)

**Recommendation. Finish one evening in the places already built before opening another destination.** At the gate, the player should see whether the garden needs water. At the bus stand, they should be able to find Hotel Kaveri by its light and activity. On a second visit, the person serving coffee should remember the first. The trip home should leave the garden, clock and player in agreement.

Use the house and the bus stand for that first outing. Check the railway station on a **separate round trip** because it exposes a real lighting fault. The hotel already has a counter, named staff, drinks and a visible effect on energy. It can test whether Mohanur feels familiar before a working train, a new district or a large crowd is needed.

## What the current build actually does

| Area | Keep | Gap to address |
| --- | --- | --- |
| Home and street | Walkable rooms, gate, terrace, working fixtures, a driveable Mini, neighbouring houses, a reactive dog, kolam and window light. | The travel scene presents the same property differently. A complete roof cutaway can expose rooms unrelated to the current action. |
| Kitchen garden | Two beds, nine crop types, growth, water stress, visible yields and saved progress. | Harvest currently feeds the player immediately. A trip to sell produce would require a new carry and trade rule. Leave that for later. |
| Bus stand | Six buses, five autos, an instanced roster of 29 workers, shift and weekly changes, nearby information and a staff directory. | Positions and poses stay largely fixed. The arrival view shows where to leave in the Mini more clearly than where to walk for coffee. |
| Hotel Kaveri | Seats, standing tables, water, food, tea and coffee, dining animation, a meal timer and changes to needs. | The greeting repeats. Prices are previews and no money changes hands. People and the counter need to be legible from the walking view. |
| Railway | Drive, park, walk, use platform shortcuts, return and stay off the tracks. The model already has a distinctive multilingual sign. | Lighting is fixed in the station scene. A scheduled passenger service and a neighbour boarding are still proposals. |
| Map and navigation | A town overview, a separate village prototype, a home street and two travel destinations. | A place on the map need not have a playable trip. In particular, the station’s Bus Stand action changes scenes directly. Decide whether each shortcut is a preview or a trip with a time cost. |

The [README](../README.md), [game design](GAME_DESIGN.md), [architecture](ARCHITECTURE.md), [roadmap](ROADMAP.md) and parts of [the map guide](../MohanMap.md) lag behind the running build. The immersion plan also predates the current bus stand. Refresh them from the verified baseline before estimating more work. Keep the existing Three.js, TypeScript, Vite and Blender pipeline, WASD, cameras, rendering loop and modular GLBs.

## Twelve frames, twelve decisions

Numbers follow the supplied order from *The Bustling World*. These are readings of still images. They show composition, visible actions and interface choices. They cannot establish how the other game implements lighting, schedules, weather, camera movement or simulation.

| Image | What makes it work | How to use the idea in Ooru |
| --- | --- | --- |
| 01 · Garden | Plant colour and height vary inside repeated beds. Empty intersecting paths keep the gardener visible. | Test one wet, growing bed beside one dry bed. Keep the path clear and put a watering vessel at the edge. Check the states before opening the panel. |
| 02 · Riders | The fence, long shadows and suspended target explain the direction of play on a nearly bare field. | Give the auto bay one destination cue visible on arrival, such as a painted kerb leading towards the hotel sign. Leave the turning space clear. |
| 03 · Snowy shop | A person handles laundry outdoors while shoppers negotiate inside. Several text boxes compete for attention. | Test one spoken line at the counter. Later, let a shower interrupt a real task like bringing a flower basket under the awning. |
| 04 · Festival | Spectators face a bright performance. Quieter edges let the gathering take shape. | Stage a tiny audience around the tea pour. Save a festival crowd for when a handful of people can look engaged. |
| 05 · Boat | A dark channel stays open between clusters of light and flowers. The landing is easy to locate. | Use restrained pools of light to mark the walk from autos to counter. Keep the avatar visible in the dimmer stretch between them. |
| 06 · Roofs | Broken plaster, patched edges, stacked timber and ropes describe how a place has been used. | Put wear at a bus tyre stop, a busy step or a repaired veranda seam. Keep broad plaster planes matte and calm. |
| 07 · Courtyard | Cool roofs frame the warm action, but a roof also hides part of a figure. | Test every existing stand rotation. Remove only the overhead geometry hiding the player, retain supports and restore it when the player leaves. |
| 08 · Fenced plot | A gap in the fence, a worker on a drying mat and a short remark give an empty lot a story. | Use one threshold on the home street. A neighbour tending a kolam can acknowledge the player while the route remains open. |
| 09 · Rooms | Railings, doorways and small groups separate conversations across a cutaway. | Retain the doorway and landing as orientation cues. Give one nearby speaker priority and leave adjacent rooms quiet. |
| 10 · Market | Goods and vendors line the edges. The cart and walkers have room down the centre. | Cluster a flower basket, scale and wrapping paper at the stall. Keep props and waiting customers out of the route to Kaveri. |
| 11 · Lit object | One bright object takes priority even in a room full of possessions. | Let the next usable object catch the eye. At home that might be the dosa pan, at Kaveri the steel tumbler. End the emphasis after use. |
| 12 · Indoor action | An illuminated wall, rug and brief gesture isolate an action inside a quiet room. | Use the kettle tilt, falling stream, cup set-down and a small puff of steam to mark service. Keep the gesture readable with sound off. |

Keep Ooru’s **Stylized South Indian Diorama**. The house already supplies a strong visual vocabulary with cream masonry, teal ironwork, fired clay, a corrugated veranda, potted plants and a kolam. Carry it across the journey. Borrow the fine separation of shapes with bevels, contact shade and selective edge colour. Test a gameplay screenshot before committing to any global outline pass. The reference game’s period architecture, clothing, combat, snow and sporting events do not need to become Ooru features.

## What to do next, in order

### P0 · Make the existing trips trustworthy

1. **Keep one hour across every shot.** In a local production run the gate clock read **8:10 PM**. Selecting Railway Station made the same driveway sunlit. The forecourt and Platform 1 were also in daylight after skipping. [Journey setup](../src/map/station_journey.ts#L68) lights the shared travel house at 9 AM, [screen routing](../src/map/map_view.ts#L301) sets the town to 9 on station legs and [the station](../src/map/station_view.ts#L40) owns a fixed sun. Pass the live hour through those scenes. Separate the shared sun and sky from the house-specific porch lamps in [diorama.ts](../src/map/diorama.ts). Keep the station’s shadow coverage and light its sign, entrance and platform edge locally. Keep the map’s Night preview isolated.
2. **Separate journey cost from playback.** The [world clock](../src/map/world_clock.ts) advances one game hour every 30 real seconds. The [outbound station sequence](../src/map/station_journey.ts#L305) lasts 25.8 animation seconds, or roughly 52 game minutes at normal playback. [Skip](../src/map/station_view.ts#L113) and [the stand’s skip](../src/map/stand_walk.ts#L93) go to arrival without charging the unplayed portion. Set one duration per leg. Advance the same simulation interval exactly once across watched, partly skipped and instantly skipped versions, independent of loading or slow frames. Keep sleep acceleration. I recommend pausing simulation in the main menu, settings and hidden tabs. Today the clock intentionally continues there and [needs](../src/player/needs.ts) mix frame time with elapsed hours.
3. **Make reload predictable.** Clock, needs, garden, profile, duty roster and meal timer use six separate storage keys. Save a versioned snapshot with those values, location, parked car and a safe on-foot arrival. Validate and migrate the old keys without deleting them. Keep a last good snapshot. If interrupted mid-drive, resume at a defined safe point with the correct time cost and no duplicated meal or reward. Guard [profile parsing](../src/player/profile.ts) against invalid data.

**Timing evidence.** I ran the journey functions at 60 fixed updates per second and converted playback to game time at the current rate. These are consequences of the animation lengths, not recommended travel durations. Instant completion adds no time for the skipped frames. The browser still spends time loading, drawing and handling the click.

| Leg | Watched animation | Implied game minutes |
| --- | ---: | ---: |
| Home to railway | 25.82 s | 51.6 |
| Railway to home | 29.02 s | 58.0 |
| Home to stand | 41.62 s | 83.2 |
| Stand to home | 35.60 s | 71.2 |

In a separate headless WebGL 2 run, the hygiene countdown advanced by **110 game minutes watched versus 5 skipped**, from the drive controls appearing to platform controls appearing. These were two successive runs with different starting stats. The comparison uses elapsed time, not final values. Slow frames amplified the difference because [the loop](../src/core/Application.ts) caps animation steps at 0.1 seconds while the clock measures wall time. This is a reproduction of the risk, not a typical device benchmark.

**Pass when** separate home-to-station and home-to-stand returns work from dusk through midnight. From the same starting save, compare full playback, a halfway skip and an immediate skip at the arrival event. The game minute, crop progress, needs, duty, parked car and location must match. Reload before travel, during travel and on arrival. Test hiding the tab, sleeping across a shift, corrupt data and one missing GLB.

### P1 · Make the walk to coffee legible

4. **Dress one short route.** At the stand, the player begins beside autos on a broad plain surface. Preserve open paving, introduce a kerb or change in wear at the edge, and repeat the hotel’s colour on a Tamil direction sign visible from the bay. Keep the shade tree as a landmark. The town uses [daylight without sun shadows](../src/map/town.ts#L69). Try soft contact shade under tyres, stalls and tables before adding dynamic shadows. Match the home’s warm light and cool shade at the same hour.
5. **Preserve the place during cutaways.** [Stand walking](../src/map/stand_walk.ts) filters upper triangles by zone and height. Keep a sign fascia, posts and a counter edge visible near the hotel. In [the home](../src/map/home_view.ts#L136), try a local pool of light at the active fixture before changing room geometry. Keep the exit, player and hands clear. Verify existing movement, all four stand rotations, return from dining and independent [collision shapes](../src/map/stand_space.ts).
6. **Give one action priority.** At 390 × 844 CSS pixels the stats and nearby panels overlap by 24 × 36 pixels on fresh load. Expanded stats overlap by about 68 × 116 and obscure part of the return prompt. Reserve separate space in [map.css](../src/map/map.css#L494). Prioritize the current interaction, retain urgent needs and put incidental details behind the existing toggle. At Kaveri, keep E for the menu and make the secondary details clearly optional. Check Tamil and English line wrapping, keyboard focus, resize and closing the dialog.

**Pass when** a new player can find the hotel from the auto bay in daylight and at night without opening the directory, can identify the server with the interface hidden and can see the route back. Check at 1280 × 720 and 390 × 844 with stats open and closed. No panel covers another action. A phone-sized viewport checks layout only.

### P2 · Give the player one reason to return

7. **Start with the people already there.** [Rahul handles tea and coffee, Desinghu owns the hotel and Ganesh makes dosa](../src/map/stand_roster.ts). Let Desinghu welcome the player and Rahul turn, pour and set down a cup. Use one waiting customer who steps aside after service. Keep the remaining [instanced staff](../src/map/stand_staff.ts). Compare the rounded, large-headed player with the angular staff at walking distance. Match head scale, hands, stance, shading and foot contact on one worker before revising the set.
8. **Remember one small choice.** After a completed coffee, save the last drink and let Rahul ask “Coffee again?” on the next visit. Offer the usual drink, a different choice or a polite exit. Have a local speaker review the Tamil line. Tie memory to [successful consumption](../src/map/hotel_visit.ts), including a skipped animation. A cancelled order changes nothing. Keep [preview prices and free water](../src/map/hotel_kaveri.ts) clear. No wallet, quest system or town-wide scheduling is needed for this test.

**Pass when** a player can water a bed that needs it, leave at dusk, find Kaveri, order coffee, watch or skip, return and reload. The bed reflects elapsed time, energy changes once, and the next greeting reflects the last completed drink. The player can also walk away without ordering.

## Production checks and what can wait

- **Verified locally.** Node 22.19.0, TypeScript and Vite production build to a temporary directory, all 11 `scripts/check_*.mjs` checks passed. The staff and walk checks cover 29 portraits and 73 reachable nearby details. Chromium WebGL 2 was used for the night departure, station, platform, bus stand and narrow layout. The hotel and garden images are [existing art previews](../art/previews/). WebGPU, a physical phone, frame rate and the proposed playtest still need separate verification.
- **Measure before adding detail.** The application chunk is 1,066.58 kB minified, 307.18 kB gzip, with a Vite size warning. Counting triangles once per GLB mesh primitive gives 23,647 for the active house `mohanur_parking.glb`, 18,246 for the bus stand and 20,196 for the station. The house exceeds the project’s starting range of 10,000 to 20,000 before separate garden assets. These are file counts, not rendered frame costs. Profile cold loads, draw calls, visible triangles, memory and 95th-percentile frame time at the gate, busy counter and platform on WebGL 2 and WebGPU. Compare equivalent views before and after changes. Check repeated house and neighbour loads, reuse materials and instance repeated props before reducing recognizable silhouettes.
- **After this playtest.** Return to the existing plan for one fictional Platform 1 service and a neighbour. Tie board, arrival, boarding and departure to one event. Offer a later train or coffee if missed. Then consider a rain response, market-day activity, the riverbank and a festival. Defer additional districts, full trading, crowds, complex weather and a wholesale visual restyle.
- **Keep this review internal.** The PDF embeds the supplied reference frames and private project views. Keep it outside the game build. Before public sharing, review personal locations, nameplates, source permissions and map provenance using the [existing release checklist](immersion_and_open_source.md#public-release-checklist).
