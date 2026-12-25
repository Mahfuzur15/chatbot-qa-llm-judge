# Step-by-step guide

For someone who has never used an AI judge. Steps 1 to 4 need no key.

## Words used here

| Word | Meaning |
|---|---|
| Knowledge base | The text that holds the correct facts |
| LLM | A large language model, the kind of AI behind ChatGPT |
| LLM judge | An AI that reads a reply and decides if it follows the rules |
| Rubric | The rules that the judge follows |
| Webhook | A web address. You send it a question and it sends back the reply |
| API key | A secret code that lets a program use a paid AI |
| Promptfoo | The program that sends the questions, calls the judge and collects the results |

## Step 1. Install

Install [Node.js](https://nodejs.org) 22.22 or newer, then:

```bash
git clone https://github.com/Mahfuzur15/chatbot-qa-llm-judge.git
cd chatbot-qa-llm-judge
npm install
```

## Step 2. Run the demo

```bash
npm run demo
```

You should see `PASS: 8   FAIL: 0   ERROR: 0`. Open `questions.xlsx`. The columns Actual, Result and Reason are filled in.

## Step 3. See a fail

Close Excel first, then:

```bash
npm run demo:outdated
```

Now the bot answers from an outdated copy of the facts, and three questions fail. Look at the shirt:

1. `knowledge-base.txt` says 1250 taka.
2. The bot says 1100.
3. The judge sees the difference, writes FAIL and says why.

This happens in real projects when somebody changes the source and the chatbot still uses the old data.

## Step 4. Follow one question through the files

| Step | File |
|---|---|
| 1. The question is read | `questions.xlsx` |
| 2. It becomes a test | `scripts/build-tests.js` |
| 3. The chatbot answers | `scripts/sample-bot.js` or your webhook |
| 4. The judge compares the reply with the facts | `judge-rules.txt` and `knowledge-base.txt` |
| 5. The result is written | `questions.xlsx` |

## Step 5. Use a real AI

1. Copy `.env.example` to `.env`.
2. Replace the dummy key with your own. Never put the key in another file, and never publish `.env`.
3. Run `npm test`.

Each question makes two AI calls: one for the bot and one for the judge.

## Step 6. Check the judge before you trust it

```bash
npm run test:outdated
```

The bot now gets three wrong facts on purpose: the shirt price, the delivery charge outside Dhaka and the return time. The judge should fail those three questions and pass the others.

If it does not, make the rule in `judge-rules.txt` clearer, or set a stronger model as `JUDGE_MODEL` in `.env`.

## Step 7. Add your own facts and questions

1. Add a line to `knowledge-base.txt`:

   ```
   Payment: cash on delivery only.
   ```

2. Add a question to `questions.xlsx`: `Can I pay by card?`
3. Close Excel and run `npm test`.

Writing good facts:

- Be exact. Write "1250 taka", not "cheap".
- Do not write one fact in two different ways.
- Include every fact the bot may use. The judge fails a reply with facts that are not in the file.
- Change this file when the real source changes.

## Step 8. Test your own chatbot

1. Put `WEBHOOK_URL` and `PHONE` in `.env`. The key is still needed, for the judge.
2. Open `config/your-webhook.yaml`. Change `body` if your chatbot uses other field names, and `transformResponse` if the reply is not in `output`.
3. Put your chatbot's facts in `knowledge-base.txt`.
4. Run `npm run test:webhook`.

Use a test environment. A question like "book it" may create a real order.

## What the results mean

| Result | Meaning |
|---|---|
| PASS | The reply agrees with the knowledge base |
| FAIL | It does not. The reason is in the next column |
| FAIL (1 of 3 runs) | With `--repeat 3`: the mistake does not happen every time |
| ERROR | The chatbot or the judge could not be reached. This is not a test result |
| DEMO | Only in the demo: the offline judge does not know this question |

## Common problems

| Message | Fix |
|---|---|
| `No API key` | Put your key in `.env`, or run the demo |
| `The API key or token is wrong` | Check `.env` for a missing letter or an extra space |
| `questions.xlsx was open` | The results are in the `reports/` folder. Close Excel before the next run |
| `has broken letters` | Save the text file again with the encoding UTF-8 |
