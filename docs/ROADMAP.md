# Roadmap — Project OORU: Chapter Mohanur

## Milestones overview

| # | Milestone | Status |
|---|-----------|--------|
| 1 | First 3D scene (ortho, ground, house, tree, lights, shadows, resize) | **Done** |
| 2 | Isometric camera polish + ground grid / bounds (TBD with you) | Pending |
| 3 | Player movement on ground plane (WASD, camera-relative) | **Done** |
| 4 | Basic day/night lighting cycle | Pending |
| 5 | First Blender asset + texture | Pending |

## Milestone 1 — completed

- [x] Vite + TypeScript project scripts (`dev`, `build`, `typecheck`)
- [x] WebGPURenderer with async `init()` and animation loop
- [x] Orthographic isometric-style camera
- [x] Green ground plane, primitive house and tree
- [x] Hemisphere + directional light, shadow maps
- [x] Window resize handling
- [x] Cursor rules and docs baseline
- [x] House_001 placed via `placeBuilding` (procedural blockout until `public/assets/models/house_001.glb` exists)

## Pending (next — awaiting your approval)

- Define Milestone 2 scope (e.g. orbit debug camera vs. keep fixed diorama)
- Optional on-screen backend label for learning
- `.gitignore` and first git commit when you are ready

## Known limitations

- No player, NPCs, physics, or UI overlays beyond full-screen canvas
- Single static scene; no save/load
- Large JS bundle (full Three.js webgpu build) — acceptable for prototype; code-splitting later if needed
- Shadow quality and WebGPU-only features depend on active backend