// Lists skills on disk that the registry does not know about, and registry names not found on disk.
//   node scripts/scan.js            report
//   node scripts/scan.js --accept   record all current unknown skills as deliberately unrouted
//   node scripts/scan.js --list     every installed skill with its description, for router:init
const fs = require('fs');
const os = require('os');
const path = require('path');

const home = os.homedir();
const claude = process.env.CLAUDE_CONFIG_DIR || path.join(home, '.claude');
const codex = process.env.CODEX_HOME || path.join(home, '.codex');
const registryFile = require('./registry-path.js')();

const json = (file, fallback) => {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
};
const list = (dir) => {
  try {
    return fs.readdirSync(dir);
  } catch {
    return [];
  }
};
const skillsIn = (dir) => list(dir).filter((n) => fs.existsSync(path.join(dir, n, 'SKILL.md')));

// The frontmatter description, including the multi-line YAML forms.
function describe(file) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  } catch {
    return '';
  }
  const found = text.match(/^description:[ \t]*(.*(?:\n[ \t]+.*)*)/m);
  if (!found) return '';
  const value = found[1]
    .replace(/^[>|][+-]?/, '')
    .replace(/\s+/g, ' ')
    .trim();
  return value.replace(/^(["'])(.*)\1$/, '$2').slice(0, 200);
}

// Map of skill name to the file that describes it.
function installed() {
  const on = new Map();
  const addSkills = (dir, prefix = '') => {
    for (const n of skillsIn(dir)) on.set(prefix + n, path.join(dir, n, 'SKILL.md'));
  };
  const addCommands = (dir, prefix = '') => {
    for (const f of list(dir))
      if (f.endsWith('.md')) on.set(prefix + f.slice(0, -3), path.join(dir, f));
  };

  addSkills(path.join(claude, 'skills'));
  addSkills(path.join(codex, 'skills'));
  addCommands(path.join(claude, 'commands'));

  const enabled = json(path.join(claude, 'settings.json'), {}).enabledPlugins || {};
  const plugins = json(path.join(claude, 'plugins', 'installed_plugins.json'), {}).plugins || {};
  for (const [id, [entry]] of Object.entries(plugins)) {
    const plugin = id.split('@')[0];
    if (plugin === 'router' || !enabled[id]) continue;
    addSkills(path.join(entry.installPath, 'skills'), `${plugin}:`);
    addCommands(path.join(entry.installPath, 'commands'), `${plugin}:`);
    const single = path.join(entry.installPath, 'SKILL.md');
    if (fs.existsSync(single)) on.set(`${plugin}:${plugin}`, single);
  }
  return on;
}

const routed = (reg) =>
  new Set([
    ...(reg.always || []),
    ...reg.tasks.flatMap((t) => [...t.use, ...(t.also || []).map((a) => a.skill)]),
  ]);

const on = installed();

if (process.argv.includes('--list')) {
  const all = [...on.keys()].sort().map((name) => ({ name, description: describe(on.get(name)) }));
  console.log(JSON.stringify(all, null, 2));
} else {
  const registry = json(registryFile);
  if (!registry) throw new Error(`cannot read ${registryFile}`);
  const skipped = registry.skipped || [];
  const known = new Set([...routed(registry), ...skipped]);
  const fresh = [...on.keys()].filter((n) => !known.has(n)).sort();

  if (process.argv.includes('--accept')) {
    registry.skipped = [...new Set([...skipped, ...fresh])].sort();
    fs.writeFileSync(registryFile, JSON.stringify(registry, null, 2) + '\n');
    console.log(`accepted ${fresh.length}`);
  } else {
    const external = new Set(registry.external || []);
    const missing = [...routed(registry)].filter((n) => !on.has(n) && !external.has(n)).sort();
    console.log(JSON.stringify({ new: fresh, missing }, null, 2));
  }
}
