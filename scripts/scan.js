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

function frontmatter(file) {
  try {
    const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    const match = text.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
    return match ? match[1] : '';
  } catch {
    return '';
  }
}

const modelInvocable = (file) =>
  !/^disable-model-invocation:[ \t]*['"]?true['"]?(?:[ \t]*#.*)?[ \t]*$/im.test(frontmatter(file));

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

// Claude Code resolves marketplace plugins from known_marketplaces.json -> marketplace.json ->
// plugin version -> cache/<marketplace>/<plugin>/<version>, even when installed_plugins.json lags.
function pluginPath(id, entry, marketplaces) {
  const [plugin, marketplace] = id.split('@');
  const mkt = marketplace && marketplaces[marketplace];
  if (mkt?.installLocation) {
    const manifest = json(path.join(mkt.installLocation, '.claude-plugin', 'marketplace.json'), {});
    const item = (manifest.plugins || []).find((p) => p.name === plugin);
    if (item && typeof item.source === 'string') {
      const sourceDir = path.resolve(mkt.installLocation, item.source);
      if (mkt.source?.source === 'directory' && fs.existsSync(sourceDir)) return sourceDir;
      const version =
        json(path.join(sourceDir, '.claude-plugin', 'plugin.json'), {}).version || item.version;
      if (version) {
        const cached = path.join(claude, 'plugins', 'cache', marketplace, plugin, String(version));
        if (fs.existsSync(cached)) return cached;
        if (fs.existsSync(sourceDir)) return sourceDir;
      }
    }
  }
  return entry.installPath;
}

// Map of skill name to the file that describes it.
function installed() {
  const on = new Map();
  const addSkills = (dir, prefix = '') => {
    for (const n of skillsIn(dir)) {
      const file = path.join(dir, n, 'SKILL.md');
      if (modelInvocable(file)) on.set(prefix + n, file);
    }
  };
  const addCommands = (dir, prefix = '') => {
    for (const f of list(dir)) {
      if (!f.endsWith('.md')) continue;
      const file = path.join(dir, f);
      if (modelInvocable(file)) on.set(prefix + f.slice(0, -3), file);
    }
  };

  addSkills(path.join(claude, 'skills'));
  addSkills(path.join(codex, 'skills'));
  addCommands(path.join(claude, 'commands'));

  const enabled = json(path.join(claude, 'settings.json'), {}).enabledPlugins || {};
  const plugins = json(path.join(claude, 'plugins', 'installed_plugins.json'), {}).plugins || {};
  const marketplaces = json(path.join(claude, 'plugins', 'known_marketplaces.json'), {});
  for (const [id, entries] of Object.entries(plugins)) {
    const entry = entries?.[0];
    const plugin = id.split('@')[0];
    if (!entry || plugin === 'router' || !enabled[id]) continue;
    const root = pluginPath(id, entry, marketplaces);
    if (!root) continue;
    addSkills(path.join(root, 'skills'), `${plugin}:`);
    addCommands(path.join(root, 'commands'), `${plugin}:`);
    const single = path.join(root, 'SKILL.md');
    if (fs.existsSync(single) && modelInvocable(single)) on.set(`${plugin}:${plugin}`, single);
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
