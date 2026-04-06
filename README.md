# AI Screenshot Notes Maker

A full-stack web app that converts screenshots into clean notes, generates quizzes, and recommends YouTube learning resources.

## Features

- User signup and login with JWT authentication
- Clipboard and upload screenshot detection
- OCR text extraction with Tesseract.js
- AI-powered note generation
- Quiz generation (MCQ, True/False, short-answer)
- YouTube topic suggestions and hover popups
- Notes storage, search, edit, delete
- Export notes to TXT and PDF
- Dark mode, text-to-speech, auto-tags

## Tech Stack

- Frontend: HTML, CSS, JavaScript
- Backend: Node.js, Express
- Database: MongoDB
- AI: OpenAI API (optional)
- OCR: Tesseract.js

## Setup

1. Clone or copy the project files.
2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file from `.env.example` and configure your MongoDB URI, JWT secret, and OpenAI API key.

4. Start the app:

```bash
npm run dev
```

5. Open your browser and navigate to `http://localhost:4000`.

## Notes

- The app uses JWT in `localStorage` for authentication.
- If `OPENAI_API_KEY` is missing, the app uses fallback local AI helpers.
- You can upload screenshots or paste images from the clipboard after enabling detection.
