# skill-router

A plugin for Claude Code and Codex that picks which of your skills to load for a task.

- `router:route <task>` picks skills from `registry.json`. It also runs on the first task of each session.
- `router:setup` sets up a project: scaffold, repo basics, project instructions. It is offered in empty folders.
- `router:add <link or name>` reviews a new skill, installs it after you agree, adds it to the registry and to the Notion directory.

`registry.json` is the master list. Notion gets a copy.

## Install

The skills look for this repo in `OneDrive/Documents/Coding/skill-router` under your home folder, so clone it there:

```powershell
git clone https://github.com/AyrtonW321/Skill-Router "$HOME\OneDrive\Documents\Coding\skill-router"
```

`registry.json` lists the skills I have installed. Edit it to match yours.

```powershell
claude plugin marketplace add "$HOME\OneDrive\Documents\Coding\skill-router"
```

```powershell
claude plugin install router@skill-router
```

```powershell
codex plugin marketplace add "$HOME\OneDrive\Documents\Coding\skill-router"
```

```powershell
codex plugin add router@skill-router
```

Codex keeps a copy of the plugin, so run `codex plugin add router@skill-router` again after changing the registry, a skill or a hook. Claude Code reads this folder directly. Changes apply from the next session.

## Check

```powershell
node tests/check.js
```

```powershell
node tests/run.js
```

The second one runs real prompts through `claude -p`, so it costs tokens.
