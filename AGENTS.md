# Project MOHANUR – AI Development Instructions

## Mandatory pull request workflow

- Fetch `origin/main`, inspect the working tree and create a fresh topic branch for each task before editing. Preserve unrelated work. Never push directly to main, bypass protections or force-push.
- Commit only the requested changes. Run `npm run push:review` to publish. Further commits for the same review belong on the same branch.
- Verify the open PR targeting main and give the owner its URL. If automation is missing or fails, check for an existing PR before using `gh pr create --base main --fill`. Never approve, enable auto-merge or merge on the owner's behalf. The owner reviews and merges manually.

## Project vision

Create a stylized, isometric, browser-based open-world simulation game inspired by Mohanur, Tamil Nadu, India.

## Technology

Use [Startup guide](STARTUP.md) for new computer setup and [Tools workflow](docs/tools_workflow.md) for production tools, asset sourcing, motion and review videos.

Use Three.js, TypeScript and Vite for the game. Create assets in Blender using Blender MCP and deliver game models in GLB/glTF format.

## Art direction

Follow [Project MOHANUR – Art Direction](docs/ART_DIRECTION.md) for all visual work. The official style is **Stylized South Indian Diorama**.

- Build warm, nostalgic, handcrafted low-to-medium-poly scenes rooted in Mohanur’s architecture, vegetation and street life.
- Preserve realistic proportions and clear isometric silhouettes. Bevel important edges subtly and avoid unnecessary faceting.
- Use matte materials, warm pastels, subtle colour variation and selective textures for local details. Avoid photorealism, excessive saturation and plastic-looking finishes.
- Review assets together at gameplay scale for atmosphere, recognizability and consistency.
- Keep GLB assets modular, support instancing and separate collision shapes from visual geometry.

## Blender asset standards

- Use metric units with one Blender unit per meter.
- Model with Z up in Blender and export with Y up in glTF.
- Place the asset origin at ground level.
- Give objects and collections meaningful names.
- Use glTF-compatible Principled BSDF materials and reuse materials wherever possible.
- Apply transformations where appropriate and avoid unnecessary subdivisions.
- Optimize geometry for browser rendering. Start with a budget of 10,000–20,000 triangles for a detailed landmark house, including its compound and vegetation. Prefer fewer triangles when the visual result permits.

## Asset creation workflow

1. Inspect the reference photograph.
2. Describe recognizable architectural features.
3. Plan the geometry and proportions.
4. Create a basic blockout.
5. Inspect the Blender viewport.
6. Refine architectural details.
7. Apply materials.
8. Inspect the result from the intended isometric camera angle.
9. Check geometry and performance, including triangle count.
10. Save the editable Blender source.
11. Export the optimized GLB.
12. Validate the exported model in Three.js.

## File conventions

Use snake_case filenames. Keep editable sources and review images outside the game's public assets.

| Directory | Contents |
| --- | --- |
| `art/references/` | Real-world reference photographs, such as `houses/house_001_front.jpg` |
| `art/blender/` | Editable `.blend` source files |
| `art/previews/` | Rendered previews and viewport screenshots for visual review |
| `public/assets/models/` | Optimized game-ready `.glb` models |
| `src/` | Existing game code |

Use matching `houses/`, `vegetation/`, `vehicles/` and `props/` subdirectories for Blender sources and game-ready models.

## Existing game protection

- Preserve the existing folder structure and avoid unrelated refactoring.
- Do not overwrite the player controller. Preserve WASD movement, the existing game camera and the rendering loop.
- Do not overwrite existing assets without approval.
- Explain why any additional dependency is needed before installing it.

## MCP safety

- Inspect the current Blender scene before modifying it.
- Do not delete unrelated objects.
- Do not download external assets without approval.
- Save checkpoints before major changes.
- Work incrementally and verify results.
- Report assumptions and limitations.
