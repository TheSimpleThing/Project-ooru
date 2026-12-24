# First steps with Blender MCP

On 17 December 2026, we re-registered Blender in Codex and inspected the open Blender scene. The Blender Labs extension returned scene data directly. The global Codex entry still needs a compatible connection to that extension.

## 1. Remove and re-add the global MCP server

We removed the existing global registration with `codex mcp remove blender`. Codex confirmed removal. We did not record the previous launch command before removing it.

Running `codex mcp add blender` requires a launch command or server URL. We checked the CLI help and local environment. We found `uvx` and a cached copy of `mcp-for-blender` version 2.6.7. We used these commands to register the server and check the saved configuration.

```sh
codex mcp add blender -- /Users/jairamjavv/.local/bin/uvx mcp-for-blender
codex mcp get blender
```

Codex reported that the global entry was enabled and used stdio. The command did not pin a package version. This check confirmed the saved configuration only.

## 2. Test the live connection

1. The separate Blender Bridge connector requested an account trial or subscription check. It returned no scene data.
2. We started the local MCP client with `uvx --offline mcp-for-blender` and telemetry disabled. The server listed its tools, including `get_scene_info` and `execute_blender_code`.
3. Blender accepted a TCP connection at `127.0.0.1:9876`. We confirmed the listening process with `lsof -nP -iTCP:9876`. An attempt to check Blender for pending dialogs timed out.
4. The client's `get_addon_info` handshake failed after about 40 seconds with `Incomplete JSON response received`. Listing tools did not establish a working scene connection.
5. We checked the installed Blender 5.3 add-ons under `~/Library/Application Support/Blender/5.3/`. Both use port 9876 by default. The script at `scripts/addons/blender_mcp.py` supports `get_addon_info`. The Blender Labs server at `extensions/lab_blender_org/mcp/mcp_to_blender_server.py` expects null-terminated JSON requests of type `execute` with a Boolean `strict_json` field.

The active listener responded to the Blender Labs protocol. This explains why the configured client's handshake failed even though Blender accepted the connection.

## 3. Inspect the open scene without editing it

We sent a read-only Python query directly to the Blender Labs extension over localhost. The query read the active scene name, object count, object names and types, world positions, and material slots.

The extension printed the full inventory to standard output before rejecting the top-level list in `result`. The table below comes from that printed output. For a repeat inspection, the following version wraps the result in the dictionary the extension requires. We have not rerun this corrected version.

```python
import bpy

scene = bpy.context.scene
result = {
    "scene": scene.name,
    "count": len(scene.objects),
    "objects": [
        {
            "name": obj.name,
            "type": obj.type,
            "position": list(obj.matrix_world.translation),
            "materials": [
                slot.material.name if slot.material else None
                for slot in obj.material_slots
            ],
        }
        for obj in scene.objects
    ],
}
```

### Scene inventory

The active scene was named `Scene` and contained three objects. World coordinates are rounded to three decimal places.

| Object | Blender type | X | Y | Z | Assigned materials |
| --- | --- | ---: | ---: | ---: | --- |
| Cube | MESH | 0.000 | 0.000 | 0.000 | Material |
| Light | LIGHT | 4.076 | 1.005 | 5.904 | None |
| Camera | CAMERA | 7.359 | -6.926 | 4.958 | None |

The inventory is consistent with Blender's default startup scene. We made no changes to Blender objects, materials, settings, or the blend file.

## 4. Remaining connection work

The global `blender` entry still launches `mcp-for-blender`. Before relying on it for scene work, pair the client with its matching add-on or configure a client compatible with the active Blender Labs extension. Verify the connection by retrieving the inventory through the configured Codex entry. We left the configuration unchanged after the inspection.
