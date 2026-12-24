# OrcaRouter model setup

## Purpose and status

Codex CLI was configured to use the requested DeepSeek model through OrcaRouter. The OrcaRouter Tools skill was also installed. The model connection has not yet been verified: Codex needs a valid `ORCA_KEY` in its environment before launching.

The configuration applies to the user's Codex installation, not just this game project. It does not change the game or install a game dependency.

## Configuration

The following settings were added to `~/.codex/config.toml`, preserving the other existing settings:

```toml
model = "deepseek/deepseek-v4.1-flash-1214-free"
model_provider = "orcarouter"

[model_providers.orcarouter]
name = "OrcaRouter"
base_url = "https://api.orcarouter.ai/v1"
wire_api = "responses"
env_key = "ORCA_KEY"
```

The prior configuration was backed up as `~/.codex/config.before-orcarouter.toml` before the change. The previous default model was `gpt-6.1-terra`.

## Skill installation

The [OrcaRouter Tools skill](https://cdn.jsdelivr.net/npm/@orcarouter/tools-skill/SKILL.md) was downloaded and installed at `~/.codex/skills/orcarouter-tools/SKILL.md`. The first download attempt failed because the local Python installation could not verify the TLS certificate; the system HTTPS client successfully downloaded it on retry. The installed skill is available to subsequent Codex sessions.

This skill provides access to OrcaRouter's tool service, which includes paid third-party tools. Installing it did not run a paid tool. Its instructions require inspecting tool pricing before a run and reporting costs after a successful run.

## API key and first launch

An API key was shared in the setup conversation. Rotate it in the [OrcaRouter token console](https://www.orcarouter.ai/console/token) and do not paste the replacement into chat or project files. The supplied key was not stored in the project or Codex configuration.

In a Zsh terminal, enter the replacement without displaying it, then launch Codex from that same terminal:

```zsh
read -s "ORCA_KEY?OrcaRouter API key: "
export ORCA_KEY
codex
```

The supplied key was subsequently stored in macOS Keychain under the service name `codex-orcarouter-key`. The user's `~/.zshrc` now loads it into `ORCA_KEY` for new interactive Zsh sessions, unless the variable is already set. Launch `codex` from a new terminal to inherit it. A new Zsh session was checked and the variable was present; the model connection itself has not been verified. A Codex app launched separately will need the variable supplied to its own process environment. Never commit the key or include it in logs.

## Verify and restore

After launching Codex with the replacement key, send a small prompt and confirm that the requested model responds. If it fails, check that `ORCA_KEY` is set in the launching environment and that the OrcaRouter account supports the requested model and Responses API. No authenticated request or model response was verified during setup.

To return to the previous settings, restore the backup at `~/.codex/config.before-orcarouter.toml` to `~/.codex/config.toml`. Review both files first if the configuration has changed since the backup was created; replacing it would discard later changes. The skill can be removed separately from `~/.codex/skills/orcarouter-tools/` if no longer needed.
