---
name: setup
description: Use when the user types router:setup, or says yes to setting up a project in an empty folder.
---

# Setup

Set up a project. An empty folder (nothing but `.git`, `.claude` or `.codex`) gets everything. An existing project gets step 4 only, and nothing existing is overwritten.

1. Ask what they are building, then the stack. One question at a time, with your recommendation.
2. Scaffold, only after they confirm the stack. Use the official tool, and check its current docs first. Run it first, because most scaffolders need an empty folder.

   | Stack        | Command                                           |
   | ------------ | ------------------------------------------------- |
   | React + Vite | `npm create vite@latest . -- --template react-ts` |
   | Next.js      | `npx create-next-app@latest .`                    |
   | Python       | `uv init`                                         |
   | Roblox       | none; use the Roblox Studio MCP                   |
   | Other        | the framework's official starter                  |

3. Repo basics: `git init` unless `git rev-parse --show-toplevel` already prints this folder (the home folder is a repo, so "inside a repo" is not enough). Add `.gitignore` entries (`.env*`, dependencies, build output) and a short `README.md`, without replacing what the scaffolder wrote.
4. Project instructions. Put this section in `AGENTS.md` (read by Codex), and make `CLAUDE.md` contain `@AGENTS.md`. If either file exists, append to it. If `<!-- skill-router -->` is already there, change nothing. Under Skills, keep only the lines whose skill is installed, and drop the names of missing ones.

   ```markdown
   <!-- skill-router -->

   ## Project

   <one paragraph: what it is, who it is for, stack, how to run and test>

   ## Skills

   - Ponytail, caveman and superpowers are on. router:route picks task skills.
   - Run humanizer on text other people read (docs, README, PR descriptions, UI copy, emails).
   - Write commit messages with caveman-commit.
   - Run ponytail-review before committing, and verify before saying work is done.
   ```

5. Run the project once to show it works. Report what was created. Commit only if asked.
