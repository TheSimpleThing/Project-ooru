# Learning log — Project OORU: Chapter Mohanur

## Milestone 1 concepts

### Scene

- **Technical:** A `Scene` is a graph container for lights, meshes, and groups that the renderer draws each frame.
- **Layman's:** The stage where all props and lights are placed.
- **In OORU:** `createVillagePrototypeScene()` builds our first “Mohanur plot.”
- **Try:** Change `scene.background` color in `createVillagePrototypeScene.ts` and refresh.

### Orthographic camera

- **Technical:** Projects 3D points without perspective foreshortening; parallel lines stay parallel.
- **Layman's:** Like a technical drawing or classic isometric game view — things don’t shrink with distance.
- **In OORU:** `orthographicCamera.ts` sets frustum size and a corner viewpoint toward the village origin.
- **Try:** Adjust `FRUSTUM_HEIGHT` in `orthographicCamera.ts` to zoom in/out.

### Mesh = geometry + material

- **Technical:** A `Mesh` pairs a `BufferGeometry` (shape) with a `Material` (how light interacts).
- **Layman's:** Cardboard cutout (shape) plus paint (surface look).
- **In OORU:** House walls, roof, tree trunk, and leaves are separate meshes.
- **Try:** Change `MeshStandardMaterial` `color` on the roof to a different terracotta hex.

### WebGPURenderer

- **Technical:** Three.js renderer that prefers the WebGPU API and falls back to WebGL 2.
- **Layman's:** A modern graphics engine with an automatic “older car” mode if the highway isn’t available.
- **In OORU:** `createRenderer.ts` creates the renderer, enables shadows, `await init()`, logs backend.
- **Try:** Open DevTools → Console; confirm the `[OORU] Renderer ready` message after `npm run dev`.

### Animation loop

- **Technical:** `setAnimationLoop` runs a callback every frame, synced to the display; initializes GPU if needed.
- **Layman's:** A metronome that redraws the picture continuously.
- **In OORU:** `Application.ts` calls `renderer.render(scene, camera)` each frame.
- **Try:** Temporarily add `house.rotation.y += 0.01` inside the loop (on a test mesh) to see motion.

### Lighting

- **Technical:** `HemisphereLight` approximates sky/ground bounce; `DirectionalLight` acts like distant sun with optional shadow maps.
- **Layman's:** Soft outdoor ambience plus one strong sun lamp.
- **In OORU:** Hemisphere for rural sky/field feel; directional for afternoon shadows.
- **Try:** Move `sun.position` and watch shadow direction change.

### Delta time (`Clock.getDelta()`)

- **Technical:** Elapsed seconds since the last frame; movement integrates as `position += velocity × deltaSeconds` for frame-rate independence.
- **Layman's:** A stopwatch between redraws so a fast PC does not make you run faster.
- **In OORU:** `Application` caps delta at 0.1s to avoid huge jumps after tabbing away.
- **Try:** Log `deltaSeconds` once per second in the animation loop and compare 60 vs 120 Hz displays (speed should feel the same).

### Camera-relative movement (ground basis)

- **Technical:** Project the camera’s view onto the XZ plane; combine forward/right with input axes to get world motion on the ground.
- **Layman's:** W always means “toward the top of your screen,” not “north on the map.”
- **In OORU:** `cameraGroundBasis.ts` + `playerMovementSystem.ts`.
- **Try:** Hold W and rotate nothing—the villager walks toward the house/tree line on screen.

## Commands

```bash
cd project-mohanur
npm run dev       # local dev server
npm run typecheck # TypeScript only
npm run build     # production build to dist/
```

## References

- [Three.js WebGPURenderer manual](https://threejs.org/manual/en/webgpurenderer.html)
- [Three.js fundamentals (cameras, lights)](https://threejs.org/manual/en/fundamentals.html)