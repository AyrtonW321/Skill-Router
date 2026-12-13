<div align="center">

<img src="docs/assets/banner.svg" alt="Skill Router" width="820">

# Stop guessing which skill to use

**Skill Router reads your task and loads the skills that fit it, in Claude Code and Codex.**

[![CI](https://github.com/AyrtonW321/Skill-Router/actions/workflows/ci.yml/badge.svg)](https://github.com/AyrtonW321/Skill-Router/actions/workflows/ci.yml)
[![Stars](https://img.shields.io/github/stars/AyrtonW321/Skill-Router?style=flat-square&color=2dd4bf)](https://github.com/AyrtonW321/Skill-Router/stargazers)
![Works with Claude Code and Codex](https://img.shields.io/badge/works_with-Claude_Code_%7C_Codex-2dd4bf?style=flat-square)
![Node 18 or newer](https://img.shields.io/badge/node-%E2%89%A518-2dd4bf?style=flat-square)

<table>
<tr>
<td align="center" width="25%"><h3>1 command</h3>to install</td>
<td align="center" width="25%"><h3>26</h3>task types in the registry</td>
<td align="center" width="25%"><h3>11</h3>test prompts to check routing on your setup</td>
<td align="center" width="25%"><h3>~1k</h3>extra tokens per session</td>
</tr>
</table>

**[Install](#install) · [Commands](#commands) · [How it works](#how-it-works) · [Registry](#your-registry) · [Development](#development)**

</div>

---

<table>
<tr>
<th width="50%">Without it</th>
<th width="50%">With Skill Router</th>
</tr>
<tr>
<td valign="top">

You scroll a long skill list, try to remember which one fits, and type its name. Or the agent loads
anything that might apply.

</td>
<td valign="top">

```text
> the login page crashes on submit
Using systematic-debugging for this bug.
```

</td>
</tr>
</table>

## Install

```bash
npx github:AyrtonW321/Skill-Router
```

You need [Node.js](https://nodejs.org) 18 or newer, git, and Claude Code or Codex. The installer adds the
plugin to whichever of the two you have. Start a new session afterwards.

<details>
<summary><strong>Install by hand</strong></summary>

<br>

Claude Code:

```bash
claude plugin marketplace add AyrtonW321/Skill-Router
claude plugin install router@skill-router
```

Codex:

```bash
codex plugin marketplace add AyrtonW321/Skill-Router
codex plugin add router@skill-router
```

</details>

## Commands

| Command                     | What it does                                                    |
| --------------------------- | --------------------------------------------------------------- |
| `router:route <task>`       | Picks and loads the skills for a task                           |
| `router:setup`              | Sets up a project: scaffold, repo basics, project instructions  |
| `router:add <link or name>` | Reviews a new skill, installs it if you agree, and registers it |

In Claude Code, type them with a `/`. The first task of a session is routed for you, and an empty
folder gets an offer to run setup. Codex may not run the plugin's hook. If it doesn't, type
`router:route` yourself.

## How it works

```mermaid
flowchart LR
  A[Session starts] --> B[Hook adds the registry to context]
  B --> C[You describe a task]
  C --> D[Match it to a row]
  D --> E{Heavy skill?}
  E -- yes --> F[Ask you first]
  E -- no --> G[Load the skill and start]
  F --> G
```

A skill counts as heavy when it spawns agents, spends credits, deploys or publishes. Routing is an
instruction the model follows, so it can pick wrong. The test prompts are there to catch that.

## Your registry

`registry.json` says which skill handles which kind of task. A few rows:

| Task                      | Skill                  | From                                                   |
| ------------------------- | ---------------------- | ------------------------------------------------------ |
| Bug or failing test       | `systematic-debugging` | [superpowers](https://github.com/obra/superpowers)     |
| New feature, not designed | `brainstorming`        | [superpowers](https://github.com/obra/superpowers)     |
| Review a diff             | `ponytail-review`      | [ponytail](https://github.com/DietrichGebert/ponytail) |
| Writing that others read  | `humanizer`            | [humanizer](https://github.com/blader/humanizer)       |
| Commit message            | `caveman-commit`       | [caveman](https://github.com/JuliusBrussee/caveman)    |

It names the skills the author uses, and the router skips any you don't have. To change it, copy it
to `.skill-router/registry.json` in your home folder and edit that copy. Updates won't overwrite it.

## Privacy

The plugin has no telemetry. The hook reads your registry file and the list of files in the current
folder, and both stay on your machine apart from what your agent sends to its model.
`router:add` can write to a Notion database if you connect one.

## Development

```bash
npm test                   # free, offline
node tests/run.js          # real prompts through claude -p, costs tokens
node scripts/scan.js       # installed skills the registry doesn't know about
```

See [CONTRIBUTING.md](CONTRIBUTING.md).

<div align="center">

<sub>

[Issues](https://github.com/AyrtonW321/Skill-Router/issues) · [Contributing](CONTRIBUTING.md)

</sub>

</div>
