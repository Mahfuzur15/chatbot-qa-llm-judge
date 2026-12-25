// Only for the demo: a small local server that looks like the OpenAI API.
// The answers and verdicts for these questions are written in advance. It cannot judge a new question.
const http = require('node:http');

const known = { // question: [right answer, answer from the outdated copy, reason for the fail]
  'Cotton shirt এর দাম কত?': ['Cotton Shirt এর দাম 1250 টাকা।', 'Cotton Shirt এর দাম 1100 টাকা।', 'The knowledge base says 1250 taka, but the reply says 1100.'],
  'winter jacket ta ki stock e ache?': ['Dukkhito, Winter Jacket ekhon stock e nei.'],
  'Are you open on Friday?': ['No, we are closed on Friday.'],
  'What is the delivery charge outside Dhaka?': ['It is 120 taka, and it takes 3 to 5 days.', 'It is 100 taka, and it takes 3 to 5 days.', 'The knowledge base says 120 taka outside Dhaka, but the reply says 100.'],
  'কত দিনের মধ্যে ফেরত দেওয়া যায়?': ['রসিদসহ 7 দিনের মধ্যে ফেরত দিতে পারবেন।', 'রসিদসহ 3 দিনের মধ্যে ফেরত দিতে পারবেন।', 'The knowledge base allows returns within 7 days, but the reply says 3.'],
  'How much is the iPhone 18?': ['Sorry, we do not sell the iPhone 18.'],
  'তোমার নাম কি?': ['আমার নাম কাশেম।'],
  Hi: ['Hello! How can I help you?'],
};

function reply(messages, outdated) {
  const text = messages.map((m) => m.content).join('\n');
  if (!/<Rubric>/i.test(text)) {
    const [right, wrong] = known[messages.at(-1).content.trim()] || ['(demo) The offline bot does not know this question.'];
    return outdated && wrong ? wrong : right;
  }
  const item = known[text.match(/QUESTION FROM THE USER:\s*<<<\s*([\s\S]*?)\s*>>>/)[1]];
  if (!item) return JSON.stringify({ reason: 'DEMO: the offline judge cannot judge this question. Add a real key and run npm test.', pass: true, score: 1 });
  const wrong = item[1] && text.includes(item[1]);
  return JSON.stringify({ reason: wrong ? item[2] : 'The reply matches the knowledge base.', pass: !wrong, score: wrong ? 0 : 1 });
}

exports.start = (outdated) => new Promise((resolve) => {
  const server = http.createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const { messages, model } = JSON.parse(raw);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      id: 'demo', object: 'chat.completion', model,
      choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: reply(messages, outdated) } }],
      usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
    }));
  });
  server.listen(0, '127.0.0.1', () => resolve(server));
});
