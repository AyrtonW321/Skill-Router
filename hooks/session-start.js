// SessionStart: ask the model to route the first prompt, or to offer setup in an empty folder.
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROUTE = 'skill-router: on the first user message of this session that asks for a task, invoke the router:route skill with it before other work. Skip greetings, and skip if it already ran.';
const SETUP = 'skill-router: this folder is empty. Before other work on the first user message, ask "Set up this project?" and run the router:setup skill only on yes. On no, use router:route.';

let input = {};
try { input = JSON.parse(fs.readFileSync(0, 'utf8')); } catch {}
const cwd = path.resolve(input.cwd || process.cwd());

// Never offer setup in the home folder or the desktop app's "No folder" workspaces.
const skip = cwd.toLowerCase() === os.homedir().toLowerCase() || /scratch-workspaces/i.test(cwd);
let empty = false;
try { empty = !skip && fs.readdirSync(cwd).every((f) => ['.git', '.claude', '.codex'].includes(f)); } catch {}

// The table is injected here because reading a file outside the project needs a permission prompt.
const reg = require(path.join(__dirname, '..', 'registry.json'));
const rows = reg.tasks.map((t) => [
  `- ${t.id}: ${t.when} => ${t.use.join(', ')}`,
  ...(t.also || []).map((a) => ` | also ${a.skill} (${a.when})`),
  t.off ? ` | off: ${t.off.join(', ')}` : '',
].join(''));
const table = [`router registry (maxPicks ${reg.maxPicks}; heavy: ${reg.heavy.join(', ')})`, ...rows].join('\n');

// Setup is only offered when a session starts, not after resume or compaction.
const fresh = !input.source || input.source === 'startup' || input.source === 'clear';

process.stdout.write(JSON.stringify({
  hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: `${empty && fresh ? SETUP : ROUTE}\n\n${table}` },
}));
