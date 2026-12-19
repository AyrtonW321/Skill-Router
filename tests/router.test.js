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

function hook(cwd, extra = {}) {
  const out = execFileSync(process.execPath, [path.join(root, 'hooks', 'session-start.js')], {
    input: JSON.stringify({ cwd, ...extra }),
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

test('scan resolves marketplace plugin versions over stale installed_plugins entries and skips model-disabled skills', () => {
  const scanHome = fs.mkdtempSync(path.join(os.tmpdir(), 'router-scan-'));
  try {
    const claude = path.join(scanHome, '.claude');
    const write = (rel, content) => {
      const file = path.join(scanHome, rel);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, content);
    };
    const oldCache = path.join(claude, 'plugins', 'cache', 'acme', 'acme', '0d95a81d35a9');
    const localSrc = path.join(scanHome, 'local-plugin');

    write(
      '.claude/settings.json',
      JSON.stringify({ enabledPlugins: { 'acme@acme': true, 'local@local': true } }),
    );
    write(
      '.claude/plugins/installed_plugins.json',
      JSON.stringify({
        version: 2,
        plugins: {
          'acme@acme': [{ scope: 'user', version: '0d95a81d35a9', installPath: oldCache }],
          'local@local': [
            {
              scope: 'user',
              version: '0.1.0',
              installPath: path.join(claude, 'plugins', 'cache', 'local', 'local', '0.1.0'),
            },
          ],
        },
      }),
    );
    write(
      '.claude/plugins/known_marketplaces.json',
      JSON.stringify({
        acme: {
          source: { source: 'github', repo: 'example/acme' },
          installLocation: path.join(claude, 'plugins', 'marketplaces', 'acme'),
        },
        local: {
          source: { source: 'directory', path: localSrc },
          installLocation: localSrc,
        },
      }),
    );

    write(
      '.claude/plugins/cache/acme/acme/0d95a81d35a9/skills/old-skill/SKILL.md',
      '---\nname: old-skill\ndescription: Stale skill.\n---\n',
    );
    write(
      '.claude/plugins/cache/acme/acme/2.0.0/skills/new-skill/SKILL.md',
      '---\nname: new-skill\ndescription: Current skill.\n---\nExample: disable-model-invocation: true\n',
    );
    write(
      '.claude/plugins/cache/acme/acme/2.0.0/skills/hidden-skill/SKILL.md',
      '---\nname: hidden-skill\ndescription: User only.\ndisable-model-invocation: true\n---\n',
    );
    write(
      '.claude/plugins/marketplaces/acme/.claude-plugin/marketplace.json',
      JSON.stringify({ plugins: [{ name: 'acme', source: './' }] }),
    );
    write(
      '.claude/plugins/marketplaces/acme/.claude-plugin/plugin.json',
      JSON.stringify({ name: 'acme', version: '2.0.0' }),
    );

    write(
      '.claude/plugins/cache/local/local/0.1.0/skills/cached-skill/SKILL.md',
      '---\nname: cached-skill\ndescription: Stale local cache.\n---\n',
    );
    write(
      'local-plugin/.claude-plugin/marketplace.json',
      JSON.stringify({ plugins: [{ name: 'local', source: './' }] }),
    );
    write(
      'local-plugin/skills/live-skill/SKILL.md',
      '---\nname: live-skill\ndescription: Live directory skill.\n---\n',
    );

    const env = { ...process.env, HOME: scanHome, USERPROFILE: scanHome };
    delete env.CLAUDE_CONFIG_DIR;
    delete env.CODEX_HOME;
    const out = execFileSync(process.execPath, [path.join(root, 'scripts', 'scan.js'), '--list'], {
      env,
    });
    assert.deepStrictEqual(JSON.parse(out), [
      { name: 'acme:new-skill', description: 'Current skill.' },
      { name: 'local:live-skill', description: 'Live directory skill.' },
    ]);
  } finally {
    fs.rmSync(scanHome, { recursive: true, force: true });
  }
});

test('the session hook overrides the 1% rule including after compaction', () => {
  const sentence = 'Its picks replace any rule to load a skill on a 1% chance that it applies.';
  assert.ok(hook(project).includes(sentence));
  assert.ok(hook(project, { source: 'compact' }).includes(sentence));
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
