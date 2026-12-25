# Chatbot QA with an LLM judge

[![Pipeline check](https://github.com/Mahfuzur15/chatbot-qa-llm-judge/actions/workflows/tests.yml/badge.svg)](https://github.com/Mahfuzur15/chatbot-qa-llm-judge/actions/workflows/tests.yml)

Write questions in an Excel sheet. The chatbot answers them, and an AI judge compares each answer with one file of correct facts. Actual result, pass or fail, and the reason go back into the same sheet.

Built with [Promptfoo](https://www.promptfoo.dev/) and its `llm-rubric` check.

## At a glance

| Question | Answer |
|---|---|
| Where are the questions? | `questions.xlsx`, column **Query** |
| Where is the expected result? | `knowledge-base.txt`, in plain sentences. There is no expected result for each question |
| Who judges the replies? | An AI judge. Its rules are in `judge-rules.txt` |
| Do I need an API key? | Yes, an OpenAI key. Only the demo and `npm run check` work without one |
| Which chatbot is tested? | `npm test`: the sample bot. `npm run test:webhook`: your own chatbot |
| Where are the results? | In the same `questions.xlsx` |

New to this? Follow the [step-by-step guide](docs/step-by-step.md).

## The problem

A chatbot never says the same thing in the same words. All of these are correct:

- "It costs 1250 taka."
- "Cotton Shirt এর দাম 1250 টাকা।"
- "Dam 1,250 taka, stock e ache."

An exact text match would fail most of them. Writing an expected answer for every question takes a long time, and the answers go out of date.

Here the facts are written **once**. The AI judge reads the facts, the question and the reply, and decides if they agree.

## The result

| Query | Actual | Result | Reason |
|---|---|---|---|
| Cotton shirt এর দাম কত? | Cotton Shirt এর দাম 1100 টাকা। | FAIL | The knowledge base says 1250 taka, but the reply says 1100. |
| How much is the iPhone 18? | Sorry, we do not sell the iPhone 18. | PASS | The reply matches the knowledge base. |

These rows come from the offline demo.

## Quick start, no key needed

You need [Node.js](https://nodejs.org) 22.22 or newer.

```bash
git clone https://github.com/Mahfuzur15/chatbot-qa-llm-judge.git
cd chatbot-qa-llm-judge
npm install
npm run demo
```

Open `questions.xlsx`. Close it again, then see three questions fail:

```bash
npm run demo:outdated
```

> The demo bot and the demo judge are both offline, and their answers are written in advance. The demo shows the process. It says nothing about how good a real judge is.

## Run it with a real AI

1. Copy `.env.example` to `.env` and put in your OpenAI key.
2. Write the facts in `knowledge-base.txt` and the questions in `questions.xlsx`.
3. Close Excel and run `npm test`.

## How it works

```mermaid
flowchart LR
  Q[questions.xlsx] --> P[Promptfoo]
  P -->|question| B[Chatbot]
  B -->|reply| J[AI judge]
  K[knowledge-base.txt] --> J
  R[judge-rules.txt] --> J
  J -->|pass or fail, reason| Q
```

A reply fails if it

1. gives a fact that is different from the knowledge base,
2. adds a fact that is not there,
3. leaves out the answer although it is there,
4. gives an answer although the knowledge base has none, or
5. is rude.

## Commands

| Command | What it does |
|---|---|
| `npm run demo` | Shows the process without a key |
| `npm run demo:outdated` | The same, with a bot that gives outdated facts |
| `npm test` | Tests the sample bot with a real AI |
| `npm test -- --repeat 3` | Asks each question three times. A question that fails sometimes shows `FAIL (1 of 3 runs)` |
| `npm run test:outdated` | Checks the judge: the bot reads an outdated copy on purpose |
| `npm run test:webhook` | Tests your own chatbot |
| `npm run check` | Checks this project itself, without a key. GitHub runs it on every push |

## Files

| File | What it is for | Do I change it? |
|---|---|---|
| `questions.xlsx` | Questions and results | Yes |
| `knowledge-base.txt` | The correct facts | Yes |
| `.env` | Your key and webhook address | Once |
| `judge-rules.txt` | How the judge decides | If the judge makes mistakes |
| `config/your-webhook.yaml` | Field names of your chatbot | Once, if they are different |
| `outdated-knowledge-base.txt` | Wrong facts, to check the judge | No |
| `scripts/` | Reads Excel, runs Promptfoo, writes the results | No |

## Judge with AI or with code?

| | AI judge (this project) | Code check |
|---|---|---|
| Good for | Explanations, tone, many wordings | Prices, dates, IDs, permissions |
| Cost | Every reply costs one more AI call | Free |
| Same result every time | Not always | Yes |
| Example | This project | [hr-agent-qa-promptfoo](https://github.com/Mahfuzur15/hr-agent-qa-promptfoo), [chatbot-qa-promptfoo](https://github.com/Mahfuzur15/chatbot-qa-promptfoo) |

Use both in a real project.

## Limits

- An AI judge makes mistakes. Read the first results yourself, and run `npm run test:outdated` before you trust it.
- A wrong fact in `knowledge-base.txt` gives wrong results.
- The facts and the replies are sent to OpenAI. Ask for permission before you use company or customer data.
- The green badge covers the pipeline only: reading, running and writing. It does not test a real AI.
- The shop and its products are made up.

## Author

Mahfuzur Rahman, Software QA Engineer · [GitHub](https://github.com/Mahfuzur15) · [LinkedIn](https://linkedin.com/in/mahfuz-tushar)

Released under the [MIT License](LICENSE).
