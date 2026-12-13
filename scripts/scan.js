// Lists skills on disk that the registry does not know about, and registry names not found on disk.
//   node scripts/scan.js            report
//   node scripts/scan.js --accept   record all current unknown skills as deliberately unrouted
const fs = require('fs');
const os = require('os');
const path = require('path');

const home = os.homedir();
const claude = path.join(home, '.claude');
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

function installed() {
  const on = new Set([
    ...skillsIn(path.join(claude, 'skills')),
    ...skillsIn(path.join(home, '.codex', 'skills')),
  ]);
  for (const f of list(path.join(claude, 'commands')))
    if (f.endsWith('.md')) on.add(f.slice(0, -3));

  const enabled = json(path.join(claude, 'settings.json'), {}).enabledPlugins || {};
  const plugins = json(path.join(claude, 'plugins', 'installed_plugins.json'), {}).plugins || {};
  for (const [id, [entry]] of Object.entries(plugins)) {
    const plugin = id.split('@')[0];
    if (plugin === 'router') continue;
    if (!enabled[id]) continue;
    for (const s of skillsIn(path.join(entry.installPath, 'skills'))) on.add(`${plugin}:${s}`);
    for (const f of list(path.join(entry.installPath, 'commands')))
      if (f.endsWith('.md')) on.add(`${plugin}:${f.slice(0, -3)}`);
    if (fs.existsSync(path.join(entry.installPath, 'SKILL.md'))) on.add(`${plugin}:${plugin}`);
  }
  return on;
}

const routed = (reg) =>
  new Set(reg.tasks.flatMap((t) => [...t.use, ...(t.also || []).map((a) => a.skill)]));

const registry = json(registryFile);
if (!registry) throw new Error(`cannot read ${registryFile}`);
const on = installed();
const known = new Set([...routed(registry), ...registry.skipped]);
const fresh = [...on].filter((n) => !known.has(n)).sort();

if (process.argv.includes('--accept')) {
  registry.skipped = [...new Set([...registry.skipped, ...fresh])].sort();
  fs.writeFileSync(registryFile, JSON.stringify(registry, null, 2) + '\n');
  console.log(`accepted ${fresh.length}`);
} else {
  const external = new Set(registry.external);
  const missing = [...routed(registry)].filter((n) => !on.has(n) && !external.has(n)).sort();
  console.log(JSON.stringify({ new: fresh, missing }, null, 2));
}
