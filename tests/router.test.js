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

test('router:init is suggested until you have your own table', () => {
  assert.match(hook(project), /router:init/);
});

test('scan lists installed skills with their descriptions', () => {
  const dir = path.join(home, '.claude', 'skills', 'demo');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'SKILL.md'),
    '---\nname: demo\ndescription: >-\n  Use when\n  testing.\n---\n',
  );
  const env = { ...process.env, HOME: home, USERPROFILE: home };
  delete env.CLAUDE_CONFIG_DIR;
  delete env.CODEX_HOME;
  const out = execFileSync(process.execPath, [path.join(root, 'scripts', 'scan.js'), '--list'], {
    env,
  });
  assert.deepStrictEqual(JSON.parse(out), [{ name: 'demo', description: 'Use when testing.' }]);
});

test('the registry table reaches the session', () => {
  assert.match(hook(project), /- bug:/);
});

test('the always list reaches the session and is not reported as new', () => {
  const dir = path.join(home, '.skill-router');
  const own = { always: ['demo'], tasks: [{ id: 'mine', when: 'x', use: ['y'] }] };
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'registry.json'), JSON.stringify(own));
  assert.match(hook(project), /^always load: demo$/m);
  const env = { ...process.env, HOME: home, USERPROFILE: home };
  delete env.CLAUDE_CONFIG_DIR;
  delete env.CODEX_HOME;
  const out = execFileSync(process.execPath, [path.join(root, 'scripts', 'scan.js')], { env });
  assert.deepStrictEqual(JSON.parse(out).new, []);
  fs.rmSync(dir, { recursive: true });
});

test('your own registry copy wins over the shipped one', () => {
  const dir = path.join(home, '.skill-router');
  const own = { maxPicks: 1, heavy: [], tasks: [{ id: 'mine', when: 'x', use: ['y'] }] };
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'registry.json'), JSON.stringify(own));
  assert.match(hook(project), /- mine:/);
  assert.doesNotMatch(hook(project), /router:init/);
});

test('the installer parses', () => {
  execFileSync(process.execPath, ['--check', path.join(root, 'scripts', 'install.js')]);
});
