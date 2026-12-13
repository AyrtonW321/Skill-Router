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
<td align="center" width="25%"><h3>21</h3>task types in the starter table</td>
<td align="center" width="25%"><h3>10</h3>test prompts to check routing on your setup</td>
<td align="center" width="25%"><h3>~1k</h3>tokens added at session start</td>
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
plugin to whichever of the two you have. Start a new session, then run `router:init` to build the
router from your own skills.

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
| `router:init`               | Builds your own skill table from the skills you have            |
| `router:route <task>`       | Picks and loads the skills for a task                           |
| `router:setup`              | Sets up a project: scaffold, repo basics, project instructions  |
| `router:add <link or name>` | Reviews a new skill, installs it if you agree, and registers it |

In Claude Code, type them with a `/`. The first task of a session is routed for you, and so is a
later message that starts a different kind of task, such as moving from a bug to interface work. An
empty folder gets an offer to run setup. Codex may not run the plugin's hook. If it doesn't, type
`router:route` yourself.

### Skills you want every time

Say "always use grilling" (or `router:add always grilling`), and the router loads that skill along
with its picks. "Stop always using grilling" removes it. The list is the `always` line in your own
table. A plugin that switches itself on at session start is not controlled by this list, so disable
the plugin to stop it.

## How it works

A hook adds the registry to context when a session starts. After that:

```mermaid
flowchart LR
  A[Your task] --> B[Match a row]
  B --> C{Heavy skill?}
  C -- no --> D[Load it]
  C -- yes --> E[Ask first] --> D
```

A skill counts as heavy when it spawns agents, spends credits, deploys or publishes. Routing is an
instruction the model follows, so it can pick wrong. The test prompts are there to catch that.

## Your registry

The router decides from a table that pairs each kind of task with a skill. A new install uses the
starter table in `registry.json`, which names popular public skills. Skills you don't have are
skipped, and yours are not in it yet.

`router:init` fixes that. It lists the skills you have installed, sorts them by kind of task, shows
you the draft, and saves it to `.skill-router/registry.json` in your home folder once you agree. The
router reads that file instead of the starter, and updates don't overwrite it. Running it again
adds new skills and keeps your earlier choices. You can also edit the file by hand.

Some rows from the starter table:

| Task                      | Skill                  | From                                                   |
| ------------------------- | ---------------------- | ------------------------------------------------------ |
| Bug or failing test       | `systematic-debugging` | [superpowers](https://github.com/obra/superpowers)     |
| New feature, not designed | `brainstorming`        | [superpowers](https://github.com/obra/superpowers)     |
| Review a diff             | `ponytail-review`      | [ponytail](https://github.com/DietrichGebert/ponytail) |
| Writing that others read  | `humanizer`            | [humanizer](https://github.com/blader/humanizer)       |
| Commit message            | `caveman-commit`       | [caveman](https://github.com/JuliusBrussee/caveman)    |

## Privacy

The plugin has no telemetry. The hook reads your registry file and the list of files in the current
folder, and both stay on your machine apart from what your agent sends to its model.
`router:add` can write to a Notion database if you connect one.

## Development

```bash
npm test                   # free, offline
node tests/run.js          # real prompts through claude -p, costs tokens, needs the starter skills
node scripts/scan.js       # installed skills the registry doesn't know about
```

See [CONTRIBUTING.md](CONTRIBUTING.md).

<div align="center">

<sub>

[Issues](https://github.com/AyrtonW321/Skill-Router/issues) · [Contributing](CONTRIBUTING.md)

</sub>

</div>
