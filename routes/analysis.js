const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const Note = require('../models/Note');
const { askOpenAI, openaiEnabled } = require('../utils/openai');

function buildSummary(text) {
  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  return sentences.slice(0, 4).join(' ');
}

function buildBullets(text) {
  return text
    .split(/\n|\r|\.\s+/)
    .filter((line) => line.trim().length > 15)
    .slice(0, 6)
    .map((line) => line.trim())
    .map((line) => `• ${line}`);
}

function buildConcepts(text) {
  const words = text
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 5)
    .map((word) => word.toLowerCase());
  const frequency = {};
  words.forEach((word) => {
    frequency[word] = (frequency[word] || 0) + 1;
  });
  return Object.entries(frequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([keyword]) => keyword);
}

function buildQuiz(text) {
  const lines = text.split(/\n|\r/).filter((line) => line.trim().length > 20);
  const firstLine = lines[0] || text;
  const summary = buildSummary(text);

  return {
    mcq: [
      {
        question: `What is the main topic described in the following content: ${firstLine.slice(0, 90)}?`,
        options: [
          'A key concept from the text',
          'An unrelated topic',
          'A detailed summary of the text',
          'A random technical term'
        ],
        answer: 'A key concept from the text'
      }
    ],
    trueFalse: [
      {
        question: `The summary of the content is: ${summary.slice(0, 80)}...`,
        answer: 'True'
      }
    ],
    shortAnswer: [
      {
        question: 'List one key concept or term found in this screenshot text.',
        answer: buildConcepts(text)[0] || 'A key concept from the text'
      }
    ]
  };
}

function buildSuggestions(text) {
  const concepts = buildConcepts(text).slice(0, 3);
  const topic = concepts.join(' ') || 'learning topic';

  return {
    topic,
    videos: [
      {
        title: `Top YouTube channel for ${topic}`,
        url: `https://www.youtube.com/results?search_query=${encodeURIComponent(topic + ' tutorial')}`,
        channel: 'StudySmart Channel'
      },
      {
        title: `Quick ${topic} review video`,
        url: `https://www.youtube.com/results?search_query=${encodeURIComponent(topic + ' overview')}`,
        channel: 'Academic Explainer'
      }
    ]
  };
}

async function generateNotesWithAI(text, mode) {
  if (openaiEnabled) {
    const prompt = `Create a ${mode} note output for the following academic text. Include a short description, a summary, bullet points, and 4 key concepts. Use markdown style with clear sections. Text:\n${text}`;
    const raw = await askOpenAI(prompt);
    return {
      summary: raw,
      bulletPoints: buildBullets(text),
      keyConcepts: buildConcepts(text)
    };
  }

  return {
    summary: buildSummary(text),
    bulletPoints: buildBullets(text),
    keyConcepts: buildConcepts(text)
  };
}

router.post('/generate', verifyToken, async (req, res) => {
  try {
    const { extractedText, mode = 'short', screenshotHash = '', title = '' } = req.body;

    if (!extractedText || extractedText.trim().length < 20) {
      return res.status(400).json({ message: 'Please provide a screenshot with readable text.' });
    }

    if (screenshotHash) {
      const duplicate = await Note.findOne({ user: req.user.id, screenshotHash });
      if (duplicate) {
        return res.json({ duplicate: true, note: duplicate });
      }
    }

    const aiNotes = await generateNotesWithAI(extractedText, mode);
    const quiz = buildQuiz(extractedText);
    const youtube = buildSuggestions(extractedText);
    const generatedTitle = title || `Smart Notes • ${new Date().toLocaleDateString()}`;

    res.json({
      duplicate: false,
      title: generatedTitle,
      extractedText,
      aiNotes,
      quiz,
      youtube,
      screenshotHash
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'AI generation failed.' });
  }
});

module.exports = router;
