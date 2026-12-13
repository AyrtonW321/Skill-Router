// Offline self-check: registry is well formed and the session hook says the right thing.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const reg = JSON.parse(fs.readFileSync(path.join(root, 'registry.json'), 'utf8'));
const ids = reg.tasks.map((t) => t.id);
assert.strictEqual(new Set(ids).size, ids.length, 'duplicate task id');
const routed = new Set(reg.tasks.flatMap((t) => [...t.use, ...(t.also || []).map((a) => a.skill)]));
for (const t of reg.tasks) assert(t.id && t.when && Array.isArray(t.use) && (t.use.length || t.also), `bad row ${t.id}`);
for (const h of reg.heavy) assert(routed.has(h) || /^(superpowers|claude-mem):/.test(h), `heavy skill not routed: ${h}`);

const hook = (cwd) => JSON.parse(execFileSync(process.execPath, [path.join(root, 'hooks', 'session-start.js')], { input: JSON.stringify({ cwd }) })).hookSpecificOutput.additionalContext;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'router-'));
assert(hook(tmp).includes('router:setup'), 'empty folder should offer setup');
fs.writeFileSync(path.join(tmp, 'a.txt'), '');
assert(!hook(tmp).includes('router:setup'), 'non-empty folder should only route');
assert(!hook(os.homedir()).includes('router:setup'), 'home must never offer setup');
assert(hook(tmp).includes('- bug:'), 'registry table missing');
fs.rmSync(tmp, { recursive: true });
console.log('ok');
