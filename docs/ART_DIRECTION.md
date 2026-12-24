# Project MOHANUR – Art Direction

## Official visual style

**Stylized South Indian Diorama**

OORU - Chapter Mohanur depicts a small Tamil Nadu town in warm, nostalgic, handcrafted 3D. Use low-to-medium-poly models with realistic architectural proportions. Judge the result from the game's isometric camera, where the shape of a veranda, the colour of a compound wall and the shade of a coconut palm should make a street feel familiar.

## Visual benchmark

Use the [supplied miniature village](../art/references/diorama_style.png) when reviewing every new asset. Match its warm cream masonry, restrained teal and fired-clay accents, layered rooflines, clustered planting and directional sunlight. Retain the real Mohanur building shapes, local plants and street details. Let figures and vehicles share the same matte finishes and light. Compare against the [home and walker together](../art/previews/mohanur_diorama.png) at game scale before export.

## Visual inspirations

| Reference | What to draw from it |
| --- | --- |
| Townscaper | Architectural charm and colour relationships |
| Tiny Glade | Environmental detail and soft lighting |
| Dorfromantik | Vegetation and landscape composition |
| Art of Rally | Simplified geometry and visual clarity |

## Geometry rules

- Simplify forms while preserving recognizable silhouettes and realistic architectural proportions.
- Apply subtle bevels to important edges that catch the light.
- Avoid excessive subdivisions and unnecessarily triangular or faceted surfaces.
- Add geometry only where it improves a silhouette or gives an asset a distinctive identity.
- Prioritize details visible from the intended isometric camera angle.

## Material rules

- Use matte materials and solid colours with subtle variation.
- Choose warm pastels for architecture and keep neighbouring buildings harmonious.
- Use textures selectively for recognizable cultural and architectural details, such as a kolam or Tamil lettering on a shop sign.
- Avoid photorealistic textures, overly saturated colours and plastic-looking surfaces.

## Cultural identity

Preserve the features that make Mohanur recognizable. Choose details that fit the location and its use.

- **Homes and thresholds** — Flat-roof concrete houses, corrugated verandas, colourful compound walls, metal entrance gates and kolams.
- **Vegetation** — Coconut palms and banana trees, arranged to frame buildings and streets.
- **Street life** — Tamil signboards, local shops, tea stalls and Indian vehicles.
- **Landmarks** — Railway stations and temples with distinctive local proportions and silhouettes.

## Technical requirements

- Optimize assets for Three.js browser rendering.
- Work at metric scale with one Blender unit per metre.
- Keep assets modular and export reusable GLB files.
- Reuse materials wherever practical and support instancing for repeated objects.
- Keep collision geometry separate from detailed visual geometry.

Follow the [project asset workflow](../AGENTS.md#asset-creation-workflow) for Blender production, export and validation.

## Design philosophy

1. Prioritize atmosphere over realism.
2. Prioritize recognizability over geometric complexity.
3. Prioritize consistent art direction over individually impressive assets.

Review each asset in its surroundings at gameplay scale. The final test is whether the street feels like Mohanur.
