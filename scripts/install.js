#!/usr/bin/env node
// Installs the plugin into whichever of Claude Code and Codex is on this machine.
//   npx github:AyrtonW321/Skill-Router
const { execSync } = require('child_process');

const source = process.env.ROUTER_SOURCE || 'AyrtonW321/Skill-Router';
const tools = [
  { name: 'Claude Code', bin: 'claude', install: 'plugin install router@skill-router' },
  { name: 'Codex', bin: 'codex', install: 'plugin add router@skill-router' },
];

const has = (bin) => {
  try {
    execSync(`${bin} --version`, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
};

const found = tools.filter((t) => has(t.bin));
if (!found.length) {
  console.error('Neither Claude Code nor Codex was found. Install one, then run this again.');
  process.exit(1);
}

for (const { name, bin, install } of found) {
  console.log(`\n${name}`);
  try {
    execSync(`${bin} plugin marketplace add "${source}"`, { stdio: 'inherit' });
    execSync(`${bin} ${install}`, { stdio: 'inherit' });
  } catch {
    console.error(`Install failed for ${name}. The error is above.`);
    process.exitCode = 1;
  }
}

if (!process.exitCode) console.log('\nDone. Start a new session to use the router.');
