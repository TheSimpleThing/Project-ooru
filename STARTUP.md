# Project Ooru · New computer setup

Open a local AI coding agent with terminal access in the folder where you keep projects. Paste the prompt below. If you already cloned the project, open its root instead. A cloud agent can prepare its own workspace, but installing desktop apps on your computer requires an agent running there.

## Paste this into Codex or another agent

> Set up Project Ooru on this computer for **game development and Blender asset creation**. Read https://github.com/TheSimpleThing/Project-ooru/blob/main/STARTUP.md and the repository’s AGENTS.md. If needed, install Git and clone https://github.com/TheSimpleThing/Project-ooru.git into a new folder. Use the checked-out instructions for this revision. Detect my OS, architecture, tools and existing configuration. Explain what is missing and why, then install the required free tools and plugins for the selected tasks. Reuse working installations. Preserve my projects, settings and credentials. Run the verification steps, fix setup failures where possible and report what passed, what changed, and any manual steps left. Skip unrelated optional tools, paid services and asset downloads. Do not commit or push during setup.

For a smaller install, change the bold phrase to **game development only**. Add **map editing**, **video**, **GitHub administration** or **sign generation** when needed. If starting without an agent, install [Codex](https://developers.openai.com/codex/cli/) or another local agent first. With Node and npm already installed, the Codex CLI route is `npm install -g @openai/codex`, then `codex`. Complete sign-in in the application.

## 1. Inspect before installing

- Identify the OS, CPU architecture, available storage, memory, shell and package manager. On Windows, keep a desktop Blender setup and its MCP client on the same host. Use native PowerShell for the Windows commands below.
- Check `git --version`, `node --version` and `npm --version`. Check only the extra tools selected below. Reopen the terminal after PATH changes. Prefer official installers when a package manager is unavailable.
- In an existing checkout, check `git remote -v`, `git status -sb` and `git log -1 --oneline`. Keep work in progress intact. Never reset, clean, replace a folder or switch branches just to complete setup. Use a fresh sibling clone if a clean test is needed.
- Explain each additional dependency before installing. Keep secrets outside the repository. Use interactive login for credentials and leave licence agreements or privileged prompts to the owner. The public clone, build and game require no API keys. Skip machine-specific shell, provider and Keychain settings in older notes.

## 2. Get the game running

Install [Git](https://git-scm.com/downloads), [Node.js 24 LTS with npm](https://nodejs.org/en/download) and a browser with WebGPU or WebGL 2. Node 24 matches CI. The current Vite lock entry accepts Node 20.19+ within 20.x or 22.12 and newer. Prefer 24 on a fresh install.

| System | Install missing prerequisites |
| --- | --- |
| macOS | With Homebrew, use `brew install git` and `brew install node@24`. For the versioned formula, run `export PATH="$(brew --prefix node@24)/bin:$PATH"` in the current shell. |
| Windows | Use `winget install --id Git.Git -e` and select Node 24 for the correct architecture from the Node download page. |
| Linux | Install Git with the distribution package manager. For example, on Ubuntu use `sudo apt install git`. Install Node 24 using the official download page or an existing version manager such as `nvm install 24`. |

For a fresh clone, run these commands from the parent folder. Skip both in an existing checkout.

```sh
git clone https://github.com/TheSimpleThing/Project-ooru.git
cd Project-ooru
```

Read [AGENTS.md](AGENTS.md) and check that the root contains `package.json` and `package-lock.json`. Run the following from that root. The lockfile supplies Three.js, Vite and TypeScript. The clean install replaces local `node_modules`, so on repeat runs reuse a working installation if `npm ls --depth=0` succeeds and the lockfile is unchanged.

```sh
npm ci --ignore-scripts
npm run build
node scripts/check_needs_stride.mjs
npm run dev -- --host 127.0.0.1
```

- The build runs TypeScript and writes `dist/`. The player check should report successful stationary sole and activity checks. For type checking alone use `npm run typecheck`.
- Leave the last command running while testing. Open the exact URL Vite prints, usually http://127.0.0.1:5173/. Start the game, verify the scene loads, walk with WASD and check the browser console for errors or missing GLBs. Stop the test server with Ctrl+C when finished unless the owner wants it running.
- If npm reports a lock mismatch, check the branch and Node version before changing any tracked files. If the screen is blank, check browser hardware acceleration, graphics support and failed asset requests. A successful build alone does not verify rendering.

## 3. Connect Blender for asset work

Read [Art direction](docs/ART_DIRECTION.md) and [Tools workflow](docs/tools_workflow.md). The game already includes exported models. Skip this section for browser-only development.

**Already set up?** Open Blender, check that the bridge is running in **Edit → Preferences → Add-ons → MCP**, then open local Codex and skip to **Verify the connection**. You do not need to reinstall anything after a reboot.

Use the [official Blender Lab MCP integration](https://www.blender.org/lab/mcp-server/). It has two parts: an add-on inside Blender and a [server](https://projects.blender.org/lab/blender_mcp) that Codex launches automatically. Both run on the same computer. No Blender Bridge subscription is needed.

### Inspect before installing

In Terminal (PowerShell on Windows), check the existing installation:

```sh
git --version
uv --version
uv tool list
codex mcp list
codex mcp get blender
```

A missing `blender` entry is normal on a new machine. If the entry uses `uvx mcp-for-blender`, it targets a different add-on. **Keep the Blender Lab add-on** and replace only the Codex entry below. Do not run `uvx mcp-for-blender install-addon`. If the entry is customized, record its settings privately and ask before replacing it.

### Enable the Blender side

1. Install [Blender](https://www.blender.org/download/) 5.1 or newer for your architecture. On Apple Silicon choose the arm64 build. Save open work before changing extensions.
2. In **Edit → Preferences → Add-ons**, search for **MCP** by **Blender Lab**. If present, enable it and skip the download.
3. If missing, follow the **Add-on** section of the official guide linked above. Allow online access when prompted if you agree. Under **Get Extensions**, add `https://lab.blender.org/` as a remote repository, then install **MCP** from Blender Lab.
4. Expand **MCP** in **Add-ons**. Keep the host on `localhost` and port `9876`. Click **Start MCP Bridge Server**. If you see **Stop MCP Server**, it is already running. Leave Blender open. Auto-start is optional; enable it only if you want the bridge available whenever Blender opens.

The bridge can execute Python with your user permissions. Keep it on loopback, use trusted clients only and stop it when not needed.

### Install the Codex side once

[Astral uv](https://docs.astral.sh/uv/getting-started/installation/) installs the server and its Python dependencies in an isolated environment outside the game. Reuse a working `uv`. If missing, run `brew install uv` on macOS with Homebrew or `winget install --id astral-sh.uv -e` on Windows. Otherwise use Astral’s installer. Reopen the terminal and verify `uv --version`.

With Git installed, run this only if the official server is missing. Keep the quotes and `#subdirectory=mcp` so uv installs the server from Blender Lab’s repository, not a similarly named package.

```sh
uv tool install 'git+https://projects.blender.org/lab/blender_mcp.git#subdirectory=mcp'
uv tool list
```

Register the absolute executable path so [Codex](https://developers.openai.com/codex/mcp/) can launch it even if the desktop app has a different `PATH`. The `add` command sets the user-wide `blender` entry, replacing the old launcher if present. Run it only after `--help` succeeds and only if registration is missing or incorrect.

**macOS / Linux**

```sh
server="$(uv tool dir --bin)/blender-mcp"
"$server" --help
codex mcp add blender -- "$server" --transport stdio
codex mcp get blender
```

**Windows PowerShell**

```powershell
$server = Join-Path (uv tool dir --bin) 'blender-mcp.exe'
& $server --help
codex mcp add blender -- "$server" --transport stdio
codex mcp get blender
```

Check that the entry is enabled, the command points to the executable and the arguments are `--transport stdio`. For another local MCP client, use that same command and arguments. Do not launch a separate server in Terminal. Restart Codex after registration.

### Verify the connection

In a new local Codex session, check `/mcp` for `blender` and paste:

> Use the local `blender` MCP server’s `execute_blender_code` tool to run only `import bpy; print(bpy.app.version_string, bpy.context.scene.name, len(bpy.context.scene.objects))`. Report the result or the exact error. Do not modify or save the scene.

Compare the returned version, active scene and object count with Blender. A configured entry or a list of tools alone does not prove the bridge works. On the tested Apple Silicon Mac, uv 0.11.23, server 1.0.2 and Blender Lab add-on 1.0.3 returned `5.2.2 LTS Scene 3`. Your values can differ.

### Troubleshooting

- **Timeout or incomplete JSON:** Check `codex mcp get blender` for the old `uvx` launcher. Use the registration step above. If older project notes suggest `get_addon_status` or `get_scene_info`, use the read-only check above instead.
- **Connection refused or port busy:** On macOS run `lsof -nP -iTCP:9876 -sTCP:LISTEN`. Expect Blender on loopback. If absent, start the bridge. If another instance owns the port, stop its bridge in Preferences before starting the intended one. Do not force-quit Blender.
- **Executable not found:** Check `uv tool list` and `uv tool dir --bin`, then register the current absolute path and restart Codex. If `codex` itself is missing, see the CLI setup at the top of this guide.
- **Subscription prompt:** Select the local `blender` server, not the separate Blender Bridge plugin.

Never use `scripts/build_*.py` as installation tests. Some assume a fresh default scene and write existing asset paths. Save a checkpoint before modeling and obtain approval before overwriting assets.

## 4. Add tools only for selected work

| Task | Install and verify |
| --- | --- |
| Map editing | Install [Python 3](https://www.python.org/downloads/). Use the isolated environment below for `defusedxml`. The game ships with map data. Running the importer overwrites `src/map/mohanur.json`. |
| Video | Install [FFmpeg](https://ffmpeg.org/download.html) with ffprobe, for example `brew install ffmpeg` or `sudo apt install ffmpeg`. Check `ffmpeg -version` and `ffprobe -version`. See the workflow for encoding. |
| GitHub administration | Install [GitHub CLI](https://cli.github.com/) for PRs and workflow inspection. Check `gh auth status`, use `gh auth login` if needed, then `gh run list --limit 3`. Repository security scans run on GitHub. No local scanner plugins are required. |
| sign generation | Run `npm run check:signs` and `npm run signs`. Follow the [sign export guide](docs/bus_signs.md). The font is included in development dependencies. |
| Motion, realistic characters, scans or sound | Consult [Tools workflow](docs/tools_workflow.md) first. Check platform, hardware, licences and agent integrations. Only install Kimodo, Unreal Engine, MetaHuman or audio plugins on explicit request. Get approval for specific external assets. |

For map editing on macOS or Linux, run from the repository root.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r scripts/requirements.txt
.venv/bin/python -c "from defusedxml import ElementTree"
```

For map editing in Windows PowerShell use

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r scripts/requirements.txt
.\.venv\Scripts\python.exe -c "from defusedxml import ElementTree"
```

### Unreal Engine 5.9 and Codex on macOS (optional)

Only follow this section for Unreal work. The browser game and Blender do not need Xcode or Unreal. Reuse an existing Epic Games Launcher installation and check free space with `df -h .` before downloading components.

**Check the Mac toolchain.** Unreal needs the full Xcode app and Apple's Metal compiler for shaders. In Terminal run:

```sh
xcode-select -p
xcodebuild -version
xcodebuild -checkFirstLaunchStatus
xcrun metal --version
```

1. If Xcode is missing, install it from the Mac App Store. Open it, review the licence and finish first-launch setup. No mobile simulators are needed for a Mac-only project.
2. If the active path is `/Library/Developer/CommandLineTools`, select the installed Xcode under **Xcode → Settings → Locations → Command Line Tools**. For a standard installation the developer path should be `/Applications/Xcode.app/Contents/Developer`.
3. If `xcrun metal --version` reports a missing toolchain, run `xcodebuild -downloadComponent MetalToolchain` and repeat the checks. `xcrun --find metal` alone can find a launcher even without the compiler.

**Connect the editor.** Install Unreal Engine 5.9 from Epic Games Launcher → Unreal Engine → Library if needed. Open a trusted `.uproject` in Unreal Editor, not just the Launcher. If you have no project, create a blank Blueprint project outside this repository for testing.

1. In **Edit → Plugins**, check **Unreal MCP** and enable **All Toolsets** for the full tool collection, or choose only the toolsets you need. Restart the editor if prompted. [Epic's experimental MCP server](https://dev.epicgames.com/documentation/unreal-engine/unreal-mcp-in-unreal-editor) runs inside the editor. Keep it on loopback because it has no authentication.
2. In **Edit → Editor Preferences → Agentic Workflows → Model Context Protocol**, check **Auto Start Server**, port `8000` and path `/mcp`. For manual startup, use `ModelContextProtocol.StartServer` in the editor console. If the port is occupied, choose a free port and match it in Codex.
3. Run `codex mcp get unreal-mcp`. If missing, register it once with `codex mcp add unreal-mcp --url http://127.0.0.1:8000/mcp`. Preserve custom settings and the separate `blender` entry. Restart Codex with the editor open.
4. Ask Codex: **Use unreal-mcp to call list_toolsets and report the available toolsets without editing anything.** A successful response verifies the connection. With tool search enabled, seeing only four discovery and dispatch tools is normal.

If the connection is refused, check `lsof -nP -iTCP:8000 -sTCP:LISTEN`. Confirm the intended editor owns the port, then reconnect Codex. To stop the server without closing the project, enter `ModelContextProtocol.StopServer` in the editor console.

## 5. Future changes

After setup, follow the [mandatory pull request workflow](AGENTS.md). Create a topic branch for each task, commit and run `npm run push:review`. GitHub handles PR creation remotely. No local hook is required. Send the owner the PR link and leave merging to them.

## 6. Report the result

Run `git status -sb` again and compare it with the starting state. Report the checkout path and revision, OS and tool versions, installed or reused components, build and player check results, browser test, Blender connection if selected, and any skipped or blocked steps. Give the exact next command or UI action for each blocker. Omit credentials. Mark untested steps explicitly.
