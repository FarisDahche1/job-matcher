require('dotenv').config();
const Anthropic = require('@anthropic-ai/sdk');
const client = new Anthropic();

client.messages.create({
  model: 'claude-sonnet-4-6',
  max_tokens: 10,
  messages: [{ role: 'user', content: 'hi' }]
}).then(r => {
  console.log('SUCCESS:', r.content[0].text);
}).catch(e => {
  console.log('ERROR:', e.message);
  console.log('STATUS:', e.status);
});