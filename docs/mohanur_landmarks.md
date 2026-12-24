# Mohanur landmark survey and build plan

## Reading the town

Use the bus stand as the starting point. Facing north, the railway lies ahead and slightly right. The main road bends farther right toward Namakkal. Railway Station Road approaches the station from the southwest. The temple sits on the opposite side of the main road from the tracks.

These are **straight-line distances from the supplied OSM data**, rounded for layout planning. The map camera is rotated, so screen up is not due north.

| Place | Relative position | Connection and game cue |
| --- | --- | --- |
| [Bus stand](https://www.google.com/maps/search/Mohanur+Bus+Stand+Tamil+Nadu) | About 115 m north of the OSM town centre. Roughly 42 m east of MDR547 and 51 m west of SH95 at their nearest points. | A compact transport hub north of the junction. Use the shelter and three parked buses to signal arrival. |
| [Mohanur railway station](https://www.google.com/maps/search/Mohanur+Railway+Station+Tamil+Nadu) | About 806 m from the bus stand, 794 m north and 135 m east. Roughly 300 m west of SH95. | Keep the station between the access road and sidings. The platform, canopy and blue coaches follow the rail corridor. |
| [Mohanur–Namakkal Road](https://www.google.com/maps/search/Mohanur+Namakkal+Road+Tamil+Nadu) | SH95 passes east of the bus stand, heading north and then northeast. | The main route toward Namakkal. It separates the western station district from the eastern temple loop. Retain the wider dark roadway and gold centre markings. |
| [Railway Station Road](https://www.google.com/maps/search/Railway+Station+Road+Mohanur+637015) | The MDR547 turn is about 440 m northwest of the bus stand. The mapped road runs about 572 m northeast. | Follow MDR547 northwest, turn right onto Station Road before the underpass, then follow the tracks. This is a distinct road from SH95. |
| [Kandhamalai Murugan Temple](https://www.google.com/maps/search/Kandhamalai+Murugan+Temple+Mohanur) | Roughly 735 m northeast of the bus stand and 460 m southeast of the station. About 150 m east of SH95. | The temple is inside a roughly 504 m road loop with two SH95 connections. Use a stepped base and striped compound wall as visual cues. |
| **Nehru Nagar / E.B. Colony** | User-supplied pin at 11.065681° N, 78.138300° E. About 436 m north-northwest of the bus stand and 398 m southwest of the station. | Both names identify one neighbourhood. The pin is about 2.4 m from My House. It identifies a location, not a surveyed boundary. |

## Research method

On 17 December 2026, Playwright MCP opened Google Maps, searched Mohanur in Namakkal district and inspected the six names and local variants. The [north-up town view](https://www.google.com/maps/@11.0653,78.1399,16z) was used to compare the station, bus stand, highway and temple loop. A road-name search alone can focus on a distant stretch of the same road.

Google Maps was a visual reference only. No Google imagery or tiles are game assets. The game uses the supplied [OpenStreetMap data](https://www.openstreetmap.org/copyright). The OSM point named Murugan Temple matches the eastern loop visually. The expanded display name is a local alias and the imported record is unchanged.

## Build by district

1. **Bus stand and town junction** — [preview](../art/previews/mohanur_bus.png). First pass includes a paved yard, bays, ticket counter, shelter and buses. Refine the entrances from ground-level references.
2. **Station and approach** — [preview](../art/previews/mohanur_station.png). First pass includes a ticket hall, veranda, platform, covered waiting area and coaches. Next check platform lengths and frontage signage.
3. **SH95 and temple loop** — [preview](../art/previews/kandhamalai_temple.png). First pass includes steps, a stepped hill, gateway and shrine. Verify elevation, actual gate direction and roof colours before detailed modelling.
4. **Connecting streets** — Both main routes are selectable in Explore places. Further work includes road signs, street-specific shops and street furniture.
5. **Nehru Nagar / E.B. Colony** — The neighbourhood is selectable at the supplied pin. Nearby procedural homes remain illustrative. My House retains its own OSM location and close-up view.

## Implementation and limits

Open `/#map`, choose a destination from **Explore places**, and toggle **Illustrative scenery** to compare with the underlying map. The three first-pass models in `src/map/landmarks.ts` share the existing Three.js instanced box batch. No Blender files or GLBs were modified. This is a map layer, with no player collision, routing or vehicle simulation.

| OSM feature | ID |
| --- | --- |
| Bus stand, station, temple nodes | 1106092622, 3533387280, 3485010302 |
| SH95, Station Road, temple loop ways | 22837271, 341411870, 341296344 |
| Siding used for parked coaches | 639244834 |

The buildings, parked vehicles, hill, approach paths, dimensions and colours are design assumptions. Only the anchor locations and mapped road and rail geometry come from the extract. Recheck the model alignments and illustrative approaches when replacing data. The road shortcuts in the selector focus on sample points along the respective ways.
