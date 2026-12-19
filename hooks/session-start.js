// SessionStart: ask the model to route the first prompt, or to offer setup in an empty folder.
const fs = require('fs');
const os = require('os');
const path = require('path');
const registryPath = require(path.join(__dirname, '..', 'scripts', 'registry-path.js'));

const ROUTE =
  'skill-router: on the first user message of this session that asks for a task, ' +
  'invoke the router:route skill with it before other work. ' +
  'Its picks replace any rule to load a skill on a 1% chance that it applies. ' +
  'Skip greetings, and skip if it already ran. ' +
  'When a later message starts a different kind of task, load what the table below adds for it.';
const INIT =
  'skill-router: this user has no skill table of their own yet, so the starter table is in use. ' +
  'Tell them once, in one line, that router:init builds one from their installed skills. ' +
  'Do not run it unasked, and do not wait for an answer.';
const SETUP =
  'skill-router: this folder is empty. Before other work on the first user message, ' +
  'ask "Set up this project?" and run the router:setup skill only on yes. ' +
  'On no, use router:route.';

// The table is injected because reading a file outside the project needs a permission prompt.
function table() {
  const file = registryPath();
  const head = `router folder: ${path.join(__dirname, '..')}\nregistry file: ${file}`;
  try {
    const reg = JSON.parse(fs.readFileSync(file, 'utf8'));
    const rows = reg.tasks.map((t) =>
      [
        `- ${t.id}: ${t.when} => ${t.use.join(', ')}`,
        ...(t.also || []).map((a) => ` | also ${a.skill} (${a.when})`),
        t.off ? ` | off: ${t.off.join(', ')}` : '',
      ].join(''),
    );
    const limits = `maxPicks ${reg.maxPicks || 3}; heavy: ${(reg.heavy || []).join(', ')}`;
    const always = reg.always?.length ? [`always load: ${reg.always.join(', ')}`] : [];
    return [head, `router registry (${limits})`, ...always, ...rows].join('\n');
  } catch (error) {
    return `${head}\nThe registry could not be read (${error.message}). Tell the user.`;
  }
}

function isEmptyProject(cwd) {
  // Never offer setup in the home folder or the desktop app's "No folder" workspaces.
  if (cwd.toLowerCase() === os.homedir().toLowerCase()) return false;
  if (/scratch-workspaces/i.test(cwd)) return false;
  try {
    return fs.readdirSync(cwd).every((f) => ['.git', '.claude', '.codex'].includes(f));
  } catch {
    return false;
  }
}

let input = {};
try {
  input = JSON.parse(fs.readFileSync(0, 'utf8'));
} catch {
  // No input: fall back to the current folder.
}

// Offers are only made when a session starts, not after resume or compaction.
const fresh = !input.source || input.source === 'startup' || input.source === 'clear';
const notes = [fresh && isEmptyProject(path.resolve(input.cwd || process.cwd())) ? SETUP : ROUTE];
if (fresh && registryPath() !== registryPath.own) notes.push(INIT);

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'SessionStart',
      additionalContext: `${notes.join('\n')}\n\n${table()}`,
    },
  }),
);
