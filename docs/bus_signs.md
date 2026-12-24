# Tamil bus stand signs

Use `npm ci --ignore-scripts` in a fresh clone, then `npm run signs`. Vite opens a local page that draws 25 fixed signs with the bundled Noto Sans Tamil bold font. Edit text in [bus_signs.ts](../scripts/bus_signs.ts) and verify the preview before choosing **Download PNG**. The browser tool and its fonts stay outside the production game bundle.

## Updating the model

1. Check platform numbers, Tamil marks above and below the letters, and the long station name. Keep the two-line header and the order of the 24 smaller panels. Each panel has a five-pixel inset in the model.
2. Save the 2048 × 1024 download outside the repository first. Optional lossless compression for this opaque atlas uses `ffmpeg -i bus_signs.png -pix_fmt rgb24 -compression_level 9 -pred mixed bus_signs_compact.png`. Run it in the download folder and use a fresh output name.
3. Work in a disposable checkout for the export. Put the reviewed image at `art/blender/landmarks/signs/bus_signs.png` in that copy. Run `blender --background --factory-startup --python-exit-code 1 --python scripts/build_bus_stand.py` there. This writes the Blender source, preview and GLB. The builder reads the image height to support both layouts. Re-export the mesh when changing the height because normalized vertical texture coordinates change.
4. Run `npm run check:signs` and `node scripts/check_bus_stand.mjs`. The latter also accepts a candidate GLB path. Review the exported model in Three.js at gameplay scale before replacing any project assets. Get approval and keep the PNG, packed Blender source and GLB together.

## Browser performance

The three sign meshes share a texture. Keep the lettering static and let Three.js sample that texture for both color and nighttime emission. At a fixed output resolution, any of the offline approaches below has the same game texture cost.

| Approach | Browser work and memory | When to use |
| --- | --- | --- |
| TypeScript + Canvas 2D + Noto Sans Tamil | The authoring browser allocates a drawing surface and PNG encoder buffers. Players only load the baked result. | Selected for fixed signs. Vite is already installed and the preview uses browser text shaping. |
| Python + Pillow + RAQM | Rendering and font shaping use the authoring machine’s CPU and RAM. The exported texture costs the same in the game. | Useful for automated offline batch exports with a [RAQM-enabled Pillow build](https://pillow.readthedocs.io/en/stable/reference/ImageFont.html). |
| SVG | Baking to PNG has the same cost. Rendering SVG live requires parsing and rasterization or separate vector geometry, with cost dependent on complexity. | Scalable artwork and icons. Check font availability before rasterizing Tamil text. |
| Three.js CanvasTexture | A live canvas can retain an additional 8 MiB RGBA surface at 2048 × 1024, plus texture storage and upload overhead. | For changing destinations, use a small separate texture and flag [updates](https://threejs.org/docs/pages/CanvasTexture.html) only when text changes. |

### Bus stand comparison

The 2048 × 2048 layout uses only the top 1024 rows. Removing the blank half leaves all lettering at its original pixel resolution. Approximate [texture memory](https://threejs.org/manual/en/textures.html) per RGBA8 texture is width × height × 4 bytes, multiplied by about 4/3 for all mip levels. Driver allocations, decoded images and staging buffers can add overhead.

| Metric | Original | Compact test export |
| --- | ---: | ---: |
| Base level | 16 MiB | 8 MiB |
| Including mipmaps, estimated | 21.33 MiB | 10.67 MiB |
| GLB with embedded PNG | 1,337,640 bytes | 1,278,548 bytes |
| Triangles | 18,246 | 18,246 |
| Draw calls | 88 | 88 |

Both exports were rendered in isolation with Three.js WebGL in headless Chromium. The texture count stayed stable over ten additional renders. The compact GLB used the losslessly recompressed PNG. Actual file size depends on the encoder. This comparison measures draw calls and estimates texture storage. It does not establish a frame rate on a phone or in the full village.
