// Offline tests: the registry is well formed and the session hook says the right thing.
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { after, test } = require('node:test');

const root = path.join(__dirname, '..');
const registry = JSON.parse(fs.readFileSync(path.join(root, 'registry.json'), 'utf8'));
const routed = new Set(
  registry.tasks.flatMap((t) => [...t.use, ...(t.also || []).map((a) => a.skill)]),
);

// The hook runs with an empty home folder, so your own registry copy cannot affect the result.
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'router-home-'));
const project = fs.mkdtempSync(path.join(os.tmpdir(), 'router-project-'));
after(() => {
  fs.rmSync(home, { recursive: true, force: true });
  fs.rmSync(project, { recursive: true, force: true });
});

function hook(cwd) {
  const out = execFileSync(process.execPath, [path.join(root, 'hooks', 'session-start.js')], {
    input: JSON.stringify({ cwd }),
    env: { ...process.env, HOME: home, USERPROFILE: home },
  });
  return JSON.parse(out).hookSpecificOutput.additionalContext;
}

test('registry rows are complete and have unique ids', () => {
  const ids = registry.tasks.map((t) => t.id);
  assert.strictEqual(new Set(ids).size, ids.length);
  for (const t of registry.tasks) {
    assert.ok(t.id && t.when && Array.isArray(t.use) && (t.use.length || t.also), t.id);
  }
});

test('every heavy skill is one the router can reach', () => {
  for (const skill of registry.heavy) {
    assert.ok(routed.has(skill) || /^(superpowers|claude-mem):/.test(skill), skill);
  }
});

test('setup is offered only in an empty project folder', () => {
  assert.match(hook(project), /router:setup/);
  assert.doesNotMatch(hook(home), /router:setup/);
  fs.writeFileSync(path.join(project, 'a.txt'), '');
  assert.doesNotMatch(hook(project), /router:setup/);
});

test('the registry table reaches the session', () => {
  assert.match(hook(project), /- bug:/);
});

test('your own registry copy wins over the shipped one', () => {
  const dir = path.join(home, '.skill-router');
  const own = { maxPicks: 1, heavy: [], tasks: [{ id: 'mine', when: 'x', use: ['y'] }] };
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'registry.json'), JSON.stringify(own));
  assert.match(hook(project), /- mine:/);
});

test('the installer parses', () => {
  execFileSync(process.execPath, ['--check', path.join(root, 'scripts', 'install.js')]);
});
