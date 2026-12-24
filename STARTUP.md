# Project Ooru · New computer setup

Open a local AI coding agent with terminal access in the folder where you keep projects. Paste the prompt below. If you already cloned the project, open its root instead. A cloud agent can prepare its own workspace, but installing desktop apps on your computer requires an agent running there.

## Paste this into Codex or another agent

> Set up Project Ooru on this computer for **game development and Blender asset creation**. Read https://github.com/TheSimpleThing/Project-ooru/blob/main/STARTUP.md and the repository’s AGENTS.md. If needed, install Git and clone https://github.com/TheSimpleThing/Project-ooru.git into a new folder. Use the checked-out instructions for this revision. Detect my OS, architecture, tools and existing configuration. Explain what is missing and why, then install the required free tools and plugins for the selected tasks. Reuse working installations. Preserve my projects, settings and credentials. Run the verification steps, fix setup failures where possible and report what passed, what changed, and any manual steps left. Skip unrelated optional tools, paid services and asset downloads. Do not commit or push during setup.

For a smaller install, change the bold phrase to **game development only**. Add **map editing**, **video**, **GitHub administration** or **macOS sign generation** when needed. If starting without an agent, install [Codex](https://developers.openai.com/codex/cli/) or another local agent first. With Node and npm already installed, the Codex CLI route is `npm install -g @openai/codex`, then `codex`. Complete sign-in in the application.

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

1. Install [Blender](https://www.blender.org/download/) for the machine’s architecture. Prefer a compatible Blender 5.x release. Launch it once to create the user preferences folder, save open work and close it before installing the add-on.
2. Install [uv](https://docs.astral.sh/uv/getting-started/installation/) for the `uvx` launcher. Use `brew install uv` on macOS with Homebrew, `winget install --id astral-sh.uv -e` on Windows or the official Linux installation instructions. Check `uvx --version`.
3. Inspect the agent’s existing MCP servers. For Codex, use `codex mcp list`. Reuse a functioning Blender connection. For a new installation follow the [MCP for Blender package instructions](https://pypi.org/project/mcp-for-blender/). Install the Blender side with `uvx mcp-for-blender install-addon`.
4. Register the agent side once. In Codex use `codex mcp add blender -- uvx mcp-for-blender`. In another [MCP client](https://developers.openai.com/codex/mcp/), add a local stdio server named `blender` with command `uvx` and arguments `["mcp-for-blender"]`. Merge with existing settings. Use the absolute path to uvx if the desktop app cannot find it. Restart the agent and use one client at a time.
5. In Blender open **Edit → Preferences → Add-ons** and enable **MCP for Blender**. In the 3D viewport press **N**, find **MCP for Blender** and select **Start MCP Server** if stopped. Keep the connection local because the bridge can execute Python in Blender.
6. With Blender open, have the agent call `get_addon_status` and `get_scene_info`. Confirm the active scene and Blender version without edits. For a protocol mismatch, update the add-on using step 3, restart Blender and reconnect. If the agent lacks MCP support, report the live integration as unavailable.

Never use `scripts/build_*.py` as installation tests. Some assume a fresh default scene and write existing asset paths. Save a checkpoint before modeling and obtain approval before overwriting assets.

## 4. Add tools only for selected work

| Task | Install and verify |
| --- | --- |
| Map editing | Install [Python 3](https://www.python.org/downloads/). Use the isolated environment below for `defusedxml`. The game ships with map data. Running the importer overwrites `src/map/mohanur.json`. |
| Video | Install [FFmpeg](https://ffmpeg.org/download.html) with ffprobe, for example `brew install ffmpeg` or `sudo apt install ffmpeg`. Check `ffmpeg -version` and `ffprobe -version`. See the workflow for encoding. |
| GitHub administration | Install [GitHub CLI](https://cli.github.com/) for PRs and workflow inspection. Check `gh auth status`, use `gh auth login` if needed, then `gh run list --limit 3`. Repository security scans run on GitHub. No local scanner plugins are required. |
| macOS sign generation | Install Apple command line tools with `xcode-select --install` if missing. Verify `swiftc -typecheck scripts/bus_signs.swift`. The generator uses AppKit. Existing assets work on other systems. |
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

## 5. Future changes

After setup, follow the [mandatory pull request workflow](AGENTS.md). Create a topic branch for each task, commit and run `npm run push:review`. GitHub handles PR creation remotely. No local hook is required. Send the owner the PR link and leave merging to them.

## 6. Report the result

Run `git status -sb` again and compare it with the starting state. Report the checkout path and revision, OS and tool versions, installed or reused components, build and player check results, browser test, Blender connection if selected, and any skipped or blocked steps. Give the exact next command or UI action for each blocker. Omit credentials. Mark untested steps explicitly.
