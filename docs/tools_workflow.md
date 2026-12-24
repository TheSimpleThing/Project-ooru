# Tools workflow

Use this guide when asking Codex to create a Mohanur asset, animate a character or prepare a review clip. The browser game runs on Three.js, TypeScript and Vite.

## Choose the tools

| Tool | Use case | Cost and licensing |
| --- | --- | --- |
| [Blender 5.2](https://www.blender.org) | Model objects, assemble scenes, simulate cloth, light and render shots. | Free and open source. 5.2 is the reference version. This Mac has 5.3.1. |
| [Unreal Engine 5.8](https://www.unrealengine.com) | Prototype game mechanics in a separate Unreal project and host MetaHuman Creator. | Free to start under [Epic’s licence](https://www.unrealengine.com/en-US/license). |
| [MetaHuman](https://www.metahuman.com) | Create realistic people, including hands and faces for close-ups. | Free to start under [Epic’s licence](https://www.unrealengine.com/en-US/license). |
| [Kimodo](https://github.com/nv-tlabs/kimodo) | Generate body motion for walking, slipping and falling. | Free, open-source Apache 2.0 code. Check model and data licences separately. |
| [Poly Haven](https://polyhaven.com) | Source plants, wood, ground materials and HDR lighting. | Free, CC0. |
| [Sketchfab](https://sketchfab.com) | Find real 3D scans of walls, trees and debris. | Free models available. Credit the artist and follow each listing’s licence. |
| ChatGPT (Astra agents) | Plan sound cues and edit effects from supplied real recordings when audio tools are available. | Budget for a paid plan. Confirm agent and tool access before production. |
| [FFmpeg](https://ffmpeg.org) | Combine rendered pictures and synchronized sound. | Free and open source. |

## AI production sequence

For a realistic shot, such as a pedestrian slipping on a wet street, work through these passes. For the browser game, keep the isometric camera stable and use realistic references to guide stylized assets.

1. **Pictures first.** Collect reference pictures and make a storyboard showing the approach, slip and landing. Decide framing, mood and light direction before modeling.
2. **Test with blocks.** Use proxies and a low-resolution preview to check scale, camera path, timing and where the feet land. Adjust while changes take minutes.
3. **Add body motion.** Retarget Kimodo motion to the character. Check weight transfer, unintentional foot sliding and floor contact. Add subtle handheld shake to the cinematic camera after the movement reads clearly.
4. **Replace proxies with scans.** Use approved wall, tree and debris scans. Match scale and simplify meshes. Keep collision shapes separate.
5. **Finish realism.** Refine skin, fingers, cloth and lighting. Test lens distortion and noise on a few frames before applying them across the shot.
6. **Sync real sound.** Mark each foot contact, skid and impact by frame. Trim and align licensed recordings to those markers. Export a mix starting at the first picture frame.
7. **Look, fix, repeat.** Have the reviewing agent (Codex or Claude) inspect its own rendered stills and watch a short preview with sound. Fix clipping, contact errors, distracting shake or late cues. Repeat the preview before committing to a long render.

## Kimodo on smaller GPUs and Macs

[NVIDIA’s setup notes](https://github.com/nv-tlabs/kimodo#getting-started) estimate about 17 GB of VRAM for full GPU inference. Moving text encoding to the CPU reduces reported VRAM use to under 3 GB at some speed cost. The CPU still needs system memory for the encoder.

After installation, try one short motion on a supported machine. In a POSIX shell use

```sh
TEXT_ENCODER_DEVICE=cpu kimodo_gen "A person walks forward"
```

In Windows PowerShell use

```powershell
$env:TEXT_ENCODER_DEVICE = "cpu"
kimodo_gen "A person walks forward"
```

This Mac has 16 GiB of unified memory shared by the CPU and GPU. Offloading the encoder does not guarantee the model fits or enable Apple GPU support. NVIDIA describes Linux development and Windows use. Native Apple Silicon execution is unverified. For a reliable path, generate on a compatible NVIDIA machine and convert the default NPZ output with a compatible skeleton importer before retargeting in Blender on the Mac. Otherwise block the movement with Blender keyframes.

## Optional Unreal and MetaHuman setup

Skip these large downloads for routine Three.js work. For Unreal gameplay prototypes or realistic characters, open Epic Games Launcher → Unreal Engine → Library and select 5.8. Check the install size in Options and leave room for temporary files, projects and shader caches. For characters, include [MetaHuman Core Data](https://dev.epicgames.com/documentation/metahuman/metahuman-stylized-character-tutorial), then enable MetaHuman Creator in the Unreal project and restart the editor. [Epic recommends 32 GB RAM](https://dev.epicgames.com/documentation/en-us/metahuman/metahuman-hardware-requirements-in-unreal-engine) for Creator. Test a single character at low texture resolution first.

## Set up a session

1. Read [AGENTS.md](../AGENTS.md) and the [art direction](ART_DIRECTION.md). Identify the reference, intended scale and output paths. Explain any extra dependency before installing it. Set up optional tools only for tasks that need them.
2. For Blender work, run MCP’s `get_addon_status` and `get_scene_info`. If the add-on reports a protocol mismatch, save open work, update the add-on with `uvx mcp-for-blender install-addon`, then restart Blender or disable and re-enable the add-on. Start the MCP server in the 3D Viewport sidebar and repeat both checks.
3. Before downloading external assets, get approval for the specific items. Record the item URL, creator, license, attribution and permitted uses alongside the reference in `art/references/`. Check redistribution terms before putting anything in the public game folder.

## From reference to browser

1. Describe the distinctive features and plan dimensions in meters. Save a checkpoint before major changes. Block out the silhouette and inspect it from the gameplay camera angle.
2. Refine the approved design with matte materials and subtle bevels. Use a ground-level origin, separate collision shapes and reuse meshes. For a detailed house, aim for 10,000–20,000 triangles including the compound and vegetation.
3. Save the editable source under `art/blender/<category>/`. Export from Blender Z-up to glTF Y-up under `public/assets/models/<category>/` with the same snake_case base name. Get approval before overwriting existing assets.
4. Run `npm run dev` and load the GLB in Three.js. Check scale alongside nearby assets, grounding, materials, animation and camera readability. Save review images in `art/previews/`. Report paths, triangle count, file size and any checks still pending.

## Make a review clip

For a sequence starting at `art/previews/walk_0001.png`, run these commands from the project root. Match the frame rate to the Blender timeline. The example uses 24 fps and preserves any existing output.

```sh
ffmpeg -n -framerate 24 -start_number 1 -i art/previews/walk_%04d.png \
  -vf "pad=ceil(iw/2)*2:ceil(ih/2)*2" -c:v libx264 -pix_fmt yuv420p \
  -movflags +faststart art/previews/walk.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,avg_frame_rate,duration art/previews/walk.mp4
```

For a sound review, use a full-length mix aligned to the first frame. Check the exported clip at the first and last footstep for drift.

```sh
ffmpeg -n -i art/previews/walk.mp4 -i art/previews/walk_mix.wav \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -af apad -shortest \
  -movflags +faststart art/previews/walk_sound.mp4
```
