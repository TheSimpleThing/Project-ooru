# Project OORU — Chapter Mohanur

My dream game development project.

Stylized 3D isometric village life simulation inspired by Mohanur, Tamil Nadu. This repo is built **milestone by milestone** in the browser with TypeScript, Vite, and Three.js (`WebGPURenderer`).

## New computer setup

Open the [Startup guide](STARTUP.md) and paste its first prompt into Codex or another local AI agent.

## Prerequisites

- Node.js 24 LTS with npm (matches CI)
- A desktop browser with WebGPU or WebGL 2 (Chrome, Edge, Safari recent versions)

## Commands

```bash
npm ci --ignore-scripts
npm run dev        # http://localhost:5173 (default Vite port)
npm run typecheck
npm run build
npm run preview    # serve production build locally
```

## Publishing changes for review

Start each new task from a clean checkout. Choose a unique branch name.

```sh
git fetch origin main
git switch -c feature/my-change origin/main
# Edit, run checks, stage the intended files and commit.
npm run push:review
```

The command publishes the current topic branch. If you committed on local main, it creates a review branch first and leaves local main intact. Start the next task from origin/main after the owner merges. A plain push to main is blocked by GitHub.

[Open review PR](.github/workflows/open_pr.yml) opens a [pull request](https://github.com/TheSimpleThing/Project-ooru/pulls) for each new branch with changes in this repository. Pushing updates to that branch updates its PR. Check that the PR exists. If automation fails, follow [AGENTS.md](AGENTS.md). Only the owner reviews and merges manually. Fork contributors must open a PR from their fork.

## Project layout

See `docs/ARCHITECTURE.md` and `docs/ROADMAP.md`.

## Docs

- [Tools workflow](docs/tools_workflow.md) — Codex setup, asset production, motion and video
- [Art direction](docs/ART_DIRECTION.md) — Stylized South Indian Diorama
- `docs/GAME_DESIGN.md` — vision and visuals
- `docs/ARCHITECTURE.md` — code structure
- `docs/ROADMAP.md` — milestones
- `docs/LEARNING_LOG.md` — concepts and exercises

## Current milestone

**Milestone 1:** Green ground, primitive house and tree, hemisphere + sun lighting, basic shadows, resize-safe orthographic view.

## Security checks

[Project checks](https://github.com/TheSimpleThing/Project-ooru/actions/workflows/checks.yml) runs on pushes to any branch, pull requests, daily at 04:17 UTC and manual dispatch. Open the failed step in Actions for findings. Semgrep scans source, Trivy checks the current files for secrets, and npm audit fails on high or critical vulnerabilities. The build includes TypeScript checks.

Dependabot checks npm and GitHub Actions weekly. Review security updates before merging. If a real credential appears in a scan, revoke it immediately and remove it from the project.

The optional OSM importer requires Python with `python3 -m pip install -r scripts/requirements.txt` in a virtual environment. It rejects XML document type declarations.

GitHub also runs extended CodeQL analysis and scans for secrets. Pull requests fail dependency review if they introduce a known vulnerability of moderate severity or higher. The Python audit checks the pinned importer requirements, and the Linux build typechecks the [Tamil sign generator](docs/bus_signs.md). See [Security](SECURITY.md) for private reporting.
