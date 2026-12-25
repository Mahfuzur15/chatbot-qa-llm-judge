// Sends every question to the chatbot, lets the AI judge compare the reply with the knowledge base,
// and writes the results into the Excel sheet.
//   npm run demo             no key, offline AI
//   npm run demo:outdated    no key, the bot gives outdated facts, so 3 questions fail
//   npm test                 real AI
//   npm run test:outdated    real AI, but the bot reads the outdated copy
//   npm run test:webhook     your own chatbot
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const args = process.argv.slice(2);
const has = (flag) => { const i = args.indexOf(flag); if (i > -1) args.splice(i, 1); return i > -1; };
const demo = has('--demo');
const outdated = has('--outdated');
const webhook = has('--webhook');
const fileAt = args.indexOf('--file');
if (fileAt > -1) process.env.EXCEL_FILE = path.resolve(args.splice(fileAt, 2)[1] || '');

function explain(reason) {
  const line = reason.split('\n')[0];
  if (/401/.test(line)) return `The API key or token is wrong. Check the .env file. (${line})`;
  if (/429/.test(line)) return `The API limit or balance is used up. Check your balance and try again later. (${line})`;
  return reason;
}

// Turns all runs of one question into one row. With --repeat 3 there are three runs.
function toRow(row, runs) {
  const bad = runs.filter((r) => !r.success);
  const show = bad[0] || runs[0];
  const actual = show.response?.output ?? '';
  const reason = show.gradingResult?.componentResults?.[0]?.reason || show.gradingResult?.reason || show.error || '';
  // If the bot or the judge could not be reached, that is an ERROR and not a FAIL
  if (show.failureReason === 2 || (bad.length && /^(API |Could not|No output|Request|Error)/i.test(reason))) {
    return { row, actual, result: 'ERROR', reason: explain(reason) };
  }
  if (reason.startsWith('DEMO')) return { row, actual, result: 'DEMO', reason };
  if (!bad.length) return { row, actual, result: 'PASS', reason };
  return { row, actual, result: bad.length < runs.length ? `FAIL (${bad.length} of ${runs.length} runs)` : 'FAIL', reason };
}

function runPromptfoo(config, output, env) {
  const dir = path.join(root, 'node_modules', 'promptfoo');
  const { bin } = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  const cli = path.join(dir, typeof bin === 'string' ? bin : bin.promptfoo);
  const log = [];
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [cli, 'eval', '--no-cache', '--no-table', '-c', config, '-o', output, ...args], { cwd: root, env });
    child.stdout.on('data', (d) => log.push(d));
    child.stderr.on('data', (d) => log.push(d));
    child.on('exit', () => resolve(Buffer.concat(log).toString()));
  });
}

(async () => {
  if (!fs.existsSync(path.join(root, 'node_modules', 'promptfoo'))) throw new Error('Run this first: npm install');
  if (!demo && fs.existsSync(path.join(root, '.env'))) process.loadEnvFile(path.join(root, '.env'));
  const { knowledgeBase, readQuestions, writeResults } = require('./questions-and-facts');
  knowledgeBase();
  const questions = await readQuestions();

  const env = {
    BOT_MODEL: 'gpt-4.1-mini', JUDGE_MODEL: 'gpt-4.1-mini',
    PROMPTFOO_DISABLE_TELEMETRY: '1', PROMPTFOO_DISABLE_UPDATE: '1',
    ...process.env, OUTDATED: outdated ? '1' : '',
  };
  let offline;
  if (demo) {
    offline = await require('./offline-ai').start(outdated);
    Object.assign(env, { OPENAI_API_KEY: 'demo', OPENAI_BASE_URL: `http://127.0.0.1:${offline.address().port}/v1` });
    console.log('DEMO: the bot and the judge are both offline. Their answers are written in advance.');
  } else if (!env.OPENAI_API_KEY || env.OPENAI_API_KEY.includes('dummy')) {
    throw new Error('No API key. The AI judge needs one. Put OPENAI_API_KEY in the .env file, or try: npm run demo');
  }
  if (webhook && !env.WEBHOOK_URL) throw new Error('Put WEBHOOK_URL in the .env file.');

  const output = path.join(root, 'reports', 'results.json');
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.rmSync(output, { force: true });
  console.log(`Asking ${questions.length} questions...`);
  const log = await runPromptfoo(`config/${webhook ? 'your-webhook' : 'sample-bot'}.yaml`, output, env);
  offline?.close();
  if (!fs.existsSync(output)) throw new Error(`Promptfoo did not finish:\n${log}`);

  const { results } = JSON.parse(fs.readFileSync(output, 'utf8')).results;
  const byRow = Map.groupBy(results, (r) => r.testCase.metadata.row);
  // A question without a result gets ERROR, so that an old result never stays in the sheet
  const rows = questions.map(({ row }) => (byRow.has(row) ? toRow(row, byRow.get(row))
    : { row, actual: '', result: 'ERROR', reason: 'This question did not run. Fix the error above and run again.' }));
  const saved = await writeResults(rows);

  const count = (name) => rows.filter((r) => r.result.startsWith(name)).length;
  const summary = ['PASS', 'FAIL', 'ERROR'].map((name) => `${name}: ${count(name)}`);
  if (count('DEMO')) summary.push(`not judged: ${count('DEMO')}`);
  console.log(`\n${summary.join('   ')}`);
  rows.forEach((r, i) => { if (/^(FAIL|ERROR)/.test(r.result)) console.log(`  ${r.result}: ${questions[i].query}\n      ${r.reason.split('\n')[0]}`); });
  console.log(`\nResults: ${path.relative(root, saved)}${/results-\d+/.test(saved) ? ' (questions.xlsx was open, so this is a copy)' : ''}`);
  process.exit(count('FAIL') || count('ERROR') ? 1 : 0);
})().catch((err) => { console.error(err.message); process.exit(1); });
