const { Configuration, OpenAIApi } = require('openai');
const dotenv = require('dotenv');

dotenv.config();

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
let client = null;

if (OPENAI_API_KEY) {
  const configuration = new Configuration({ apiKey: OPENAI_API_KEY });
  client = new OpenAIApi(configuration);
}

async function askOpenAI(prompt) {
  if (!client) {
    throw new Error('OpenAI API key not configured');
  }

  const response = await client.createChatCompletion({
    model: 'gpt-3.5-turbo',
    messages: [
      {
        role: 'system',
        content: 'You are an assistant that creates study notes, summaries, quizzes, and YouTube recommendations for academic content.'
      },
      { role: 'user', content: prompt }
    ],
    max_tokens: 700,
    temperature: 0.7
  });

  return response.data.choices[0].message.content.trim();
}

module.exports = {
  askOpenAI,
  openaiEnabled: !!client
};
