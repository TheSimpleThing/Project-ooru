# Architecture — Project OORU: Chapter Mohanur

## Technology stack

| Layer | Choice |
|-------|--------|
| Language | TypeScript (strict) |
| Bundler | Vite |
| 3D | Three.js via `three/webgpu` |
| Renderer | `WebGPURenderer` (WebGPU → WebGL 2 fallback) |
| UI | HTML + CSS |
| Physics (later) | Rapier |
| Art (later) | Blender → `public/assets/` |

## System responsibilities

### `src/core/`

Application shell: mount point, async renderer creation (`await renderer.init()`), isometric orthographic camera, window resize, animation loop via `setAnimationLoop()`.

### `src/world/`

Static scene content for milestones — lighting, terrain mesh, placeholder buildings/vegetation. No input or game rules here.

Buildings live under `src/world/buildings/`. `placeBuilding()` applies world X/Z, Y rotation, scale, and shadows. `addHouse001()` loads `public/assets/models/house_001.glb` when that file is a real GLB, otherwise it uses the procedural blockout. Placement numbers stay in `house001Placement.ts`, not in `Application`.

### `src/player/` (future)

Player entity, camera follow (if we switch to perspective), input mapping.

### `src/systems/` (future)

Simulation systems (game time, inventory, NPC schedules) decoupled from Three.js where practical.

## Folder structure

```
src/
  core/          Application, renderer, camera
  world/         Scene builders (createVillagePrototypeScene)
  player/        (empty until movement milestone)
  systems/       (empty until gameplay systems)
  styles/        main.css
  main.ts        Entry — bootstrap only
public/assets/   models/, textures/, audio/ (when used)
```

## Key decisions (Milestone 1)

1. **Orthographic camera** for a stable isometric “village diorama” read before we add navigation.
2. **WebGPURenderer** for forward-compatible graphics; log backend after `init()` for debugging.
3. **Separation**: `createVillagePrototypeScene()` only builds `Scene` content; `Application` owns render loop and resize.
4. **Primitive geometry** until Blender pipeline is introduced.

## Renderer initialization flow

```
main.ts → Application.start()
  → createRenderer() → new WebGPURenderer → append canvas → await init()
  → createVillagePrototypeScene()
  → createIsometricCamera()
  → setAnimationLoop(render)
```

## References

- [Three.js WebGPURenderer guide](https://threejs.org/manual/en/webgpurenderer.html)
- [WebGPURenderer API](https://threejs.org/docs/pages/WebGPURenderer.html)