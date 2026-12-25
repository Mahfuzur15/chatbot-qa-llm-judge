// The sample chatbot. It answers from the knowledge base.
// With npm run test:outdated it reads the outdated copy, so some of its answers are wrong on purpose.
const { knowledgeBase } = require('./questions-and-facts');

module.exports = ({ vars }) => [
  {
    role: 'system',
    content: 'You are the assistant of a shop. Reply in the language of the user, politely, in one or two sentences. '
      + 'Use only the text below. If the answer is not there, say you do not know. Write numbers as 0-9.\n\n'
      + knowledgeBase({ outdated: process.env.OUTDATED === '1' }),
  },
  { role: 'user', content: vars.query },
];
