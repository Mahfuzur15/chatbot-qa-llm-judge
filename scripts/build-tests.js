// Makes one Promptfoo test for each question. Every test uses the same rules: judge-rules.txt
const fs = require('node:fs');
const path = require('node:path');
const { root, knowledgeBase, readQuestions } = require('./questions-and-facts');

module.exports = async () => {
  const rules = fs.readFileSync(path.join(root, 'judge-rules.txt'), 'utf8').trim();
  const facts = knowledgeBase();
  return (await readQuestions()).map(({ row, query }) => ({
    description: query,
    metadata: { row },
    vars: { query, knowledgeBase: facts, reasonLanguage: process.env.REASON_LANGUAGE || 'English' },
    assert: [{ type: 'llm-rubric', value: rules }],
  }));
};
