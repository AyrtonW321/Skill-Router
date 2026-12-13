// Runs each prompt headless and checks which skills get loaded. Costs tokens.
//   node tests/run.js [index list, e.g. 0,3,5]
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const all = JSON.parse(fs.readFileSync(path.join(__dirname, 'prompts.json'), 'utf8'));
const pick = process.argv[2] ? process.argv[2].split(',').map(Number) : all.map((_, i) => i);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'router-run-'));
fs.writeFileSync(path.join(dir, 'app.js'), '// placeholder so the folder is not empty\n');

const run = ({ prompt, expect }) =>
  new Promise((done) => {
    // Writes and shell are off: we only care which skills load.
    const child = spawn(
      `claude -p --model ${process.env.ROUTER_MODEL || 'sonnet'} --output-format stream-json --verbose --max-turns 6 --disallowedTools "Bash PowerShell Write Edit Agent"`,
      { cwd: dir, shell: true },
    );
    let out = '';
    let err = '';
    const timer = setTimeout(() => child.kill(), 240000);
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('close', () => {
      clearTimeout(timer);
      const events = out.split('\n').flatMap((l) => {
        try {
          return [JSON.parse(l)];
        } catch {
          return [];
        }
      });
      const loaded = events
        .flatMap((e) => (e.type === 'assistant' ? e.message.content : []))
        .filter((c) => c.type === 'tool_use' && c.name === 'Skill')
        .map((c) => c.input.skill)
        .filter((s) => s !== 'router:route');
      // Hitting the turn cap is fine: the skills have loaded by then.
      const ran = events.some(
        (e) => e.type === 'result' && (!e.is_error || e.subtype === 'error_max_turns'),
      );
      // The same skill can arrive under another plugin prefix, so compare the names only.
      const same = (a, b) => a.split(':').pop() === b.split(':').pop();
      const ok =
        ran &&
        (expect.length ? expect.every((x) => loaded.some((s) => same(s, x))) : loaded.length === 0);
      done({ ok, prompt, expect, loaded, ...(ran ? {} : { error: (err || out).slice(-400) }) });
    });
    child.stdin.end(prompt);
  });

(async () => {
  const results = [];
  const queue = pick.map((i) => all[i]);
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      while (queue.length) {
        const r = await run(queue.shift());
        results.push(r);
        console.log(
          `${r.ok ? 'PASS' : 'FAIL'} | ${r.prompt.slice(0, 60)} | loaded: ${r.loaded.join(', ') || '-'}${r.error ? ' | ' + r.error : ''}`,
        );
      }
    }),
  );
  console.log(`${results.filter((r) => r.ok).length}/${results.length} passed`);
  fs.rmSync(dir, { recursive: true, force: true });
  process.exitCode = results.every((r) => r.ok) ? 0 : 1;
})();
