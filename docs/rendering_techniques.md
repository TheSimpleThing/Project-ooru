# Mohanur rendering plan and implementation prompts

Aim for the [Stylized South Indian Diorama](ART_DIRECTION.md) at normal gameplay zoom. The player should read clearly against cream walls, clay roofs and palm shade. Compare every phase with the [village reference](../art/references/diorama_style.png) and [home and walker](../art/previews/mohanur_diorama.png).

## How to use this plan

Work down the phases. Copy the shared prompt and one numbered prompt into each implementation task. Numbers match the original wishlist. Review each change before building on it. Phase 1 establishes the lighting reference for material decisions. Phase 2 adds surface and planting detail. Phase 3 tests scene-specific effects. Phase 4 balances the complete image. Keep experimental effects off by default until they pass review.

### Shared prompt

> Follow AGENTS.md and the art direction. Implement only the selected technique in Three.js and TypeScript. Inspect the current branch first. Preserve WASD, camera behavior, the existing frame loop, authored GLB finishes and UI. Use installed Three.js APIs and verify support on WebGPU and WebGL 2. Provide a reversible comparison switch and a cheap fallback for unsupported effects. Reuse resources, handle resize and release owned resources when leaving a scene. Run npm run build, perform the baseline checks below and report changed files, settings, measured costs, visual differences and untested cases. Follow the project PR workflow.

### Baseline and review gate

1. Before edits, inspect [renderer setup](../src/core/createRenderer.ts), [scene routing](../src/core/Application.ts) and [map lighting](../src/map/diorama.ts). The renderer uses WebGPURenderer with WebGL 2 fallback. Check both map and village rendering paths, including their first frame.
2. Capture the same home entrance and busy bus stand at noon, sunset and night. Fix camera, world hour, seed, viewport and pixel ratio for each pair. Check Tamil lettering, roof edges, feet and foliage. Record a walking pass for flicker and trails. Store review captures under art/previews/ using snake_case names.
3. On each available backend record device, browser, resolution and quality settings. Warm up for 10 seconds, then repeat the same 30-second walk three times with the effect off and on. Compare median and p95 frame time, draw calls and triangles across all passes. Repeat with all accepted effects enabled. Check resource counts after five scene switches.
4. Proposed targets are 16.7 ms per frame at 60 fps and 33.3 ms at 30 fps on constrained devices. If p95 exceeds the selected budget, reduce resolution, density or update frequency and retest. If the baseline already exceeds budget, keep added costs opt-in pending profiling. Reject visible regressions even when timing passes.

## Phase 1 — Establish light and exposure

### 16. ACES tone mapping

> In createRenderer.ts, test ACESFilmicToneMapping with a single exposure control. Compare against the current output using sunlit plaster, shaded teal doors and night lamps. Keep lighting fixed during calibration. Ensure tone mapping and display color conversion each happen once, including when later passes are enabled. Preserve detail in bright walls and dark doorways.

### 4. Golden hour sun

> Extend daylight() in src/map/diorama.ts using the existing worldHour cycle. Ease the directional sun toward a low warm angle around sunrise and sunset. Balance hemisphere fill so shaded faces stay readable. Preserve noon, moonlight and lamp transitions. Scrub a full day and verify shadow direction, horizon color and intensity change smoothly without sudden jumps.

### 5. Soft shadows

> Tune the existing PCFShadowMap and house sun before adding shadow casters. Fit the shadow camera to the playable area and compare radius, bias and resolution one at a time. Test feet, veranda posts and palm fronds at low sun. Keep contacts grounded and edges soft without acne, detached shadows or crawling. Retain cheap contact shadows in crowded areas where appropriate.

## Phase 2 — Define materials and vegetation

### 3. PBR materials

> Audit one house and a nearby runtime prop. Preserve imported Principled BSDF finishes. Pilot shared MeshStandardMaterial presets for plaster, terracotta, painted wood and exposed steel on procedural meshes. Use nonmetallic settings for paint and masonry. Compare under the approved sun and lamps. Keep materials distinguishable at game scale without shiny walls or increased material counts per instance.

### 14. Roughness

> Calibrate the PBR presets with a side-by-side sample strip. Start plaster and dry clay around 0.8–0.95 roughness and worn painted wood around 0.6–0.8. Adjust by eye at grazing angles. Add a linear roughness map only where visible wear warrants it, respecting the glTF green channel and scalar multiplier. Check that highlights stay broad and stable during movement.

### 1. Procedural noise and procedural textures

> Generate a seeded, tileable noise texture once and reuse it for subtle plaster mottling and dusty ground variation. Blend two scales at consistent world dimensions, keep contrast low and use mipmaps. Leave kolam and shop lettering untouched. Verify identical results after reload, seamless adjacent tiles and no shimmer or texture swimming during camera follow.

### 13. Normal maps

> Derive a small tangent-space normal map from the tileable height field using wrapped neighbor samples. Apply as linear data to a UV-mapped plaster or clay test mesh. Start with low normalScale and verify the green-channel orientation under moving light. Inspect UV seams and distant shimmer. Drop the map on surfaces where the gameplay view shows no benefit.

### 2. Instanced conifers

> Use the InstancedMesh patterns in src/map/town.ts and diorama.ts to build a removable test plot of 100 stylized conifers. Batch shared trunks and layered crowns by geometry and material within spatial cells. Seed scale, yaw and muted tint, update bounds and keep collisions separate. Compare draw calls against 100 separate trees and check culling at screen edges. Keep the plot out of the main streets. Reuse the batching approach for coconut and other local planting.

### 6. Ambient occlusion

> Start with baked or vertex contact shading beneath eaves, pots and wall bases. Check existing contact shadows for double darkening. For high quality, compare a half-resolution depth-based AO pass using the active camera projection. Limit radius to small crevices and blend into indirect light. Reject halos around walkers, dirty corners and flicker. Retain the cheaper option if visually equivalent.

### 7. Subsurface scattering

> Prototype an inexpensive foliage scattering approximation on banana or palm leaves using a Three.js node material. Tint a bounded backlight term by leaf thickness and sun visibility. Preserve face orientation, alpha cutouts and instance transforms. Compare front-lit, backlit, shaded and night views. Leaves should soften in transmitted sunlight and never glow in darkness. Fall back to the original leaf material.

## Phase 3 — Test local effects independently

### 8. Planar reflections

> Find a suitable flat water surface or use an isolated pond fixture if none exists. Render a mirrored camera with plane clipping into a half-resolution target. Exclude the reflector from its own pass, restore renderer state and skip offscreen updates. Fade reflections with viewing angle and break them up gently with ripples. Test shoreline clipping and camera movement. Use tinted water on low quality and defer production placement until water exists.

### 9. GPU particles

> Prototype a bounded patch of sunlit dust by the bus stand. Animate seeded point positions on the GPU from elapsed time and a gentle wind using Three.js nodes. Recycle a fixed buffer, fade at the volume edges and depth-test against buildings. Avoid per-frame CPU uploads. Compare 128 and 512 particles, check overdraw and pause behavior, and disable on unsupported devices.

### 10. Volumetric light

> Test a short, low-resolution ray march through a bounded haze volume under a tree at golden hour. Stop at scene depth, sample sun visibility and fade with time of day. Keep the effect out of interiors. Compare against simple distance fog on low quality. Check that roofs block shafts, camera motion produces no banding and the player silhouette remains clear.

## Phase 4 — Finish the image

Keep scene lighting and bloom in linear HDR. Apply the creative grade before the final ACES transform and display conversion. Keep interface overlays outside these passes. Verify the direct rendering path still works with all effects disabled.

### 15. Bloom

> Add a reduced-resolution bloom pass compatible with the installed WebGPURenderer. Isolate high-luminance lamp and vehicle-light emissions before tone mapping. Tune threshold and strength against noon plaster and night signage. Check that text remains sharp, white walls stay clean and lamps show a restrained halo. Bypass the pass entirely on low quality.

### 11. Motion blur

> Prototype opt-in velocity-based blur on a moving bus only. Track previous and current transforms, account for camera motion and restrict short depth-aware samples to the vehicle mask. Reset history on cuts, resize, pauses and scene changes. Compare at 30 and 60 fps. Keep the walker, signs and UI crisp. Leave blur disabled by default and skip it when motion data is unavailable.

### 12. Color grade

> Add a subtle, reversible linear-space grade with neutral defaults. Warm sunlit midtones slightly while protecting cream plaster, skin tones, teal trim and clay roofs. Preserve cool night shadows. Compare grade-only and complete-stack captures at all three reference times. Check that toggling post-processing does not double-apply ACES or change UI colors. Document the final values and recommended quality settings.

## Release decision

For each technique record the scene, backend, before and after p95, draw-call delta, capture links and decision (default, optional or deferred). Recheck the full walk on both backends. Ship only the combinations that meet the agreed budget and preserve the local visual character. Keep experimental fixtures out of the production map.
