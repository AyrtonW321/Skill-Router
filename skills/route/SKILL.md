---
name: route
description: Use when the session-start note asks to route the first prompt, or the user types router:route or asks which skills fit a task.
---

# Route

Pick the skills for this task from the registry, load them, start work.

The registry table (`router registry`) was added to context at session start. Use it; do not read any file. If it is not in context (Codex without plugin hooks), read `.skill-router/registry.json` under the home folder if it exists, else `registry.json` two folders above this skill.

1. Small talk or a quick factual question: load nothing, say nothing, just answer.
2. Match the task against each row. Take the skills after `=>`, plus an `also` skill only if its condition applies. At most `maxPicks` skills in total. Several rows can match.
3. Also load every skill on the `always load` line (the `always` array if you read the file yourself), if there is one. These do not count towards `maxPicks`. Load each once per session.
4. Drop skills that are not available in this tool (in Codex, many are Claude-only).
5. If a matched row's `off` skill would clearly do better, say so in one line. Do not enable or link it.
6. Ask before loading anything listed in `heavy`, or anything that spawns agents, spends credits, deploys or publishes.
7. Load the picks with the Skill tool (Codex: read each `SKILL.md`). Say one line: "Using X for Y." Then do the task.

These picks replace the "load any skill with a 1% chance of applying" rule for this session. When a later message starts a different kind of task (a bug, then UI work), match it against the same table and load only what is new. You do not need to run router:route again for that. Follow-ups on the same task load nothing. A skill the user names always wins over the registry. Standing rules in CLAUDE.md or AGENTS.md still apply.
