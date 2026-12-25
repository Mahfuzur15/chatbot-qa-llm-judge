// Checks this project itself, without a key. The normal demo must pass, and the outdated demo must fail 3 questions.
// It works on a copy of the sheet. It does not measure how good a real AI judge is.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const copy = path.join(root, 'reports', 'check.xlsx');
fs.mkdirSync(path.dirname(copy), { recursive: true });
fs.copyFileSync(path.join(root, 'questions.xlsx'), copy);

let ok = true;
for (const [name, flags, expected] of [['up-to-date bot', [], 'PASS: 8   FAIL: 0   ERROR: 0'], ['outdated bot', ['--outdated'], 'PASS: 5   FAIL: 3   ERROR: 0']]) {
  const { stdout, stderr } = spawnSync(process.execPath, ['scripts/run-tests.js', '--demo', ...flags, '--file', copy], { cwd: root, encoding: 'utf8' });
  const got = stdout.match(/PASS: .*/)?.[0] || stderr;
  if (got !== expected) ok = false;
  console.log(`${got === expected ? 'OK     ' : 'PROBLEM'} ${name}: ${got}`);
}
process.exit(ok ? 0 : 1);
