# Mohanur 3D map

Run `npm run dev` and open the local URL printed by Vite. Append `/#map` to the server origin to start directly in the map. The normal entry opens the main menu over the house. The original WASD prototype remains accessible at `/#village`.

Hover or press ↑ and ↓ to move the ant. Click, press Enter or press Space to choose **Enter** (My House), **Settings** or **Map**. Settings controls illustrative map scenery and the blue cap for the current session. Direct links include `/#house`, `/#settings` and `/#map`.

See the [landmark survey, asset previews and phased build plan](docs/mohanur_landmarks.md) for the station, bus stand, main roads, temple and Nehru Nagar / E.B. Colony.

## Explore

| Control | Action |
| --- | --- |
| 3D map or M | Switch from My House to the map |
| Drag | Pan relative to the screen |
| Wheel or + / − | Zoom around the centre |
| Explore places or a visible label | Focus a place and highlight its location |
| Overview | Frame the town and railway district |
| Centre | Return to the bus stand neighbourhood |
| Illustrative scenery | Toggle the landmark models, homes and trees |
| My House or M | Open the house from the map |
| Menu | Return to the main menu |
| Escape | Return to the previous screen, or the menu after a direct link |

Try **My House**, **Mohanur Railway Station**, and **Thursday Market** from the selector. Nearby labels are suppressed at crowded zoom levels. The selector includes 32 OSM places, one user-supplied neighbourhood and two road shortcuts. Select **Nehru Nagar / E.B. Colony** for the neighbourhood view or **My House** for a close-up. The two points are about 2.4 m apart. The neighbourhood pin lives in `src/map/map_view.ts` so regenerating the OSM extract preserves it.

The map uses a separate orthographic camera and Three.js scene in the existing renderer. While the map is open, the animation loop skips player movement and camera follow. The prototype has no geographic registration yet, so the map does not show the live player, teleport them, or enable walking through the mapped town.

## Interactive house

Select **My House** in Explore places or click its marker in the neighbourhood view. Use WASD to walk along the patched tar road and around the compound. Walk forward from the starting position to reach the main gate. Within about two metres, press E or click the prompt to open or close both leaves. You can also click the gate itself. If a leaf stops, step out of its path or press E to reverse it.

The camera follows the character and rises near the rear wall. The wall plaque reads **Narayanaswami Illam**. Enter the courtyard and move right (D) to the staircase. Walk up all 20 steps with W, then turn left with A to explore the terrace. Return to the landing and hold S to descend. The veranda canopy cuts away near the stairs. The house interior remains closed. [Character preview](art/previews/house_walker.png) · [Gate prompt](art/previews/house_gate_prompt.png) · [Courtyard](art/previews/house_courtyard.png)

 **3D map** restores the previous map view.

The house view loads `public/assets/models/houses/mohanur_home_diorama.glb` on demand. Jairam wears the blue cap by default (`characters/jairam_cap_diorama.glb`). Uncheck **Wear blue cap** in Settings for the curly-haired variant (`characters/jairam_diorama.glb`). Only the selected character is attached in My House. Both variants use their embedded Walk and Idle clips at the same game height. The [art direction guide](docs/ART_DIRECTION.md) defines their shared palette and finishes.

The house has no embedded gate animation. In `src/map/home_view.ts`, each ironwork material uses five equal panel ranges. The first four form two moving leaves, while the fifth stays at the pedestrian entrance. Recheck panel order and hinges if the GLB is re-exported.

[Closed gate](art/previews/mohanur_home_gate_closed.png) · [Open gate](art/previews/mohanur_home_gate_open.png)

## Sources and coverage

The supplied OpenStreetMap XML extract contains 555 nodes, 74 ways and five relations. The supplied GeoJSON shares the town origin, home marker and major route features. The importer uses the XML as the geometry source. It renders physical ways once and skips overlapping route relations, including train services sharing the same tracks.

| Source features | Representation |
| --- | --- |
| 58 road and path ways | Dark SH95 and MDR547 with yellow centre markings, smaller local streets and pale footpaths |
| 6 rail ways | Salem–Karur line and sidings with sleepers and paired rails |
| 6 building footprints | Orange extrusions, including the post office, police station and NTK Marriage Hall |
| 4 areas | Residential district, railway grounds, primary school and college |
| 32 destinations | Named nodes and approximate centres of named sites |

The XML selection spans 78.136139–78.144239° E and 11.059979–11.071340° N. Complete ways can extend well beyond that rectangle. Overview frames Mohanur rather than the entire length of every outbound route. Coverage away from the selected town area is incomplete.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The map displays attribution. No external tiles or mapping APIs are required.

## Regenerate the data

From the project root, run the following with Python 3 and the original file. The first command regenerates the derived JSON. The game runs from the bundled JSON without access to Downloads.

```sh
python3 scripts/import_mohanur.py ~/Downloads/map.osm
npm run build
```

- `scripts/import_mohanur.py` joins node references and extracts selected names, tags and geometry. It excludes contributor identifiers, contact details and edit history.
- `src/map/mohanur.json` holds local metre coordinates. It includes the **My House** location from node 14498370832. Review both the house and nearby neighbourhood pin before sharing a public build if the location should remain private.
- `src/map/town.ts` creates the ground, land-use polygons, buildings and instanced scenery.
- `src/map/map_view.ts` and `src/map/map.css` handle the map camera, labels and controls.
- `src/core/Application.ts` chooses the scene for each frame. The game controller and original camera modules are unchanged.

### Coordinate system

The origin is Mohanur town node 7463031549 at longitude 78.1387557 and latitude 11.0607317. One unit approximates one metre. East is positive X, north is negative Z and Y is elevation. For longitude and latitude in degrees, the importer rounds the following results to centimetres.

```text
x = (longitude - 78.1387557) × 111320 × cos(11.0607317°)
z = (11.0607317 - latitude) × 110615
```

This local approximation is intended for town-scale visualization. The home point projects to X −47.44 and Z −546.85. It has no surveyed building outline in this extract.

## Assumptions and checks

Road widths, lane markings, flat terrain, colours and eight-metre building heights are illustrative. Railways draw above roads at crossings. Bridges and tunnels have no engineered elevation profiles. Seeded houses and trees fill sparse areas and can be hidden. Point labels refer to mapped locations, even when a generated house appears nearby.

The production build passes TypeScript and Vite. Vite flags the main bundle above 500 kB. Before the landmark pass, a Three.js geometry check found finite vertices and instance transforms, with 13 meshes and 441,839 triangles including scenery, or 11 meshes and 65,531 triangles without it. These totals describe the full scene before camera culling. They are not frame-rate measurements.

For a regression check, open the map, select My House, switch off illustrative scenery, inspect the railway and town centre, then return to the menu. Verify WASD and camera follow separately at `/#village`.
