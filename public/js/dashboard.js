const token = localStorage.getItem('notesMakerToken');
if (!token) {
  window.location.href = 'index.html';
}

const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const detectStatus = document.getElementById('detectStatus');
const screenshotInput = document.getElementById('screenshotInput');
const extractedTextEl = document.getElementById('extractedText');
const noteSummaryEl = document.getElementById('noteSummary');
const keyConceptsEl = document.getElementById('keyConcepts');
const youtubeTopicEl = document.getElementById('youtubeTopic');
const saveNoteBtn = document.getElementById('saveNote');
const actionMessage = document.getElementById('actionMessage');
const notesList = document.getElementById('notesList');
const searchInput = document.getElementById('searchInput');
const quizArea = document.getElementById('quizArea');
const logoutButton = document.getElementById('logoutButton');
const themeToggle = document.getElementById('themeToggle');
const copyTextBtn = document.getElementById('copyText');
const downloadTxtBtn = document.getElementById('downloadTxt');
const downloadPdfBtn = document.getElementById('downloadPdf');
const speakTextBtn = document.getElementById('speakText');
const noteMode = document.getElementById('noteMode');
const hoverPopup = document.getElementById('hoverPopup');

// Word Meaning Mode elements
const startWordMeaningBtn = document.getElementById('startWordMeaning');
const stopWordMeaningBtn = document.getElementById('stopWordMeaning');
const wordMeaningStatus = document.getElementById('wordMeaningStatus');
const wordMeaningPopup = document.getElementById('wordMeaningPopup');
const wordMeaningTitle = document.getElementById('wordMeaningTitle');
const wordMeaningPos = document.getElementById('wordMeaningPos');
const wordMeaningDefinition = document.getElementById('wordMeaningDefinition');
const wordMeaningExample = document.getElementById('wordMeaningExample');
const wordMeaningExampleContainer = document.getElementById('wordMeaningExampleContainer');
const closeWordMeaningBtn = document.getElementById('closeWordMeaning');
const speakWordMeaningBtn = document.getElementById('speakWordMeaning');

// Notes Session elements
const startSessionBtn = document.getElementById('startSession');
const finishSessionBtn = document.getElementById('finishSession');
const createNewNoteBtn = document.getElementById('createNewNote');
const sessionStatus = document.getElementById('sessionStatus');
const sessionMessage = document.getElementById('sessionMessage');
const currentNoteInfo = document.getElementById('currentNoteInfo');

let detectionActive = false;
let currentAnalysis = null;
let seenHashes = new Set();

// Word Meaning Mode variables
let meaningModeActive = false;
const wordMeaningCache = {};

// Notes Session variables
let sessionActive = false;
let activeNoteId = null;
let sessionScreenshotCount = 0;

function updateStatus() {
  detectStatus.textContent = detectionActive ? 'ACTIVE' : 'STOPPED';
  detectStatus.classList.toggle('active', detectionActive);
  detectStatus.classList.toggle('stopped', !detectionActive);
}

startBtn.addEventListener('click', () => {
  detectionActive = true;
  updateStatus();
  actionMessage.textContent = 'Detection is active. Paste or upload a screenshot.';
  actionMessage.className = 'message-banner success';
});

stopBtn.addEventListener('click', () => {
  detectionActive = false;
  updateStatus();
  actionMessage.textContent = 'Detection paused.';
  actionMessage.className = 'message-banner';
});

logoutButton.addEventListener('click', () => {
  localStorage.removeItem('notesMakerToken');
  window.location.href = 'index.html';
});

themeToggle.addEventListener('click', () => {
  document.documentElement.classList.toggle('dark-mode');
  themeToggle.textContent = document.documentElement.classList.contains('dark-mode') ? '☀️' : '🌙';
});

copyTextBtn.addEventListener('click', async () => {
  const content = noteSummaryEl.value || extractedTextEl.value;
  if (!content) return;
  await navigator.clipboard.writeText(content);
  actionMessage.textContent = 'Content copied to clipboard.';
  actionMessage.className = 'message-banner success';
});

downloadTxtBtn.addEventListener('click', () => {
  const content = noteSummaryEl.value || extractedTextEl.value;
  if (!content) return;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'ai-notes.txt';
  document.body.appendChild(link);
  link.click();
  link.remove();
});

downloadPdfBtn.addEventListener('click', () => {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const lines = (noteSummaryEl.value || extractedTextEl.value || '').split('\n');
  let y = 40;
  doc.setFontSize(14);
  doc.text('AI Screenshot Notes Maker', 40, y);
  y += 30;
  doc.setFontSize(11);
  lines.forEach((line) => {
    if (y > 740) {
      doc.addPage();
      y = 40;
    }
    doc.text(line, 40, y);
    y += 18;
  });
  doc.save('ai-notes.pdf');
});

speakTextBtn.addEventListener('click', () => {
  const text = noteSummaryEl.value || extractedTextEl.value;
  if (!text || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  window.speechSynthesis.speak(utterance);
});

// Word Meaning Mode event listeners
startWordMeaningBtn.addEventListener('click', () => {
  meaningModeActive = true;
  updateWordMeaningStatus();
  actionMessage.textContent = 'Word Meaning Mode activated. Select any word to see its meaning.';
  actionMessage.className = 'message-banner success';
});

stopWordMeaningBtn.addEventListener('click', () => {
  meaningModeActive = false;
  updateWordMeaningStatus();
  hideWordMeaningPopup();
  actionMessage.textContent = 'Word Meaning Mode deactivated.';
  actionMessage.className = 'message-banner';
});

closeWordMeaningBtn.addEventListener('click', hideWordMeaningPopup);

speakWordMeaningBtn.addEventListener('click', () => {
  const word = wordMeaningTitle.textContent;
  if (!word || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = 'en-US';
  window.speechSynthesis.speak(utterance);
});

// Word selection event listeners
document.addEventListener('dblclick', handleWordSelection);
document.addEventListener('mouseup', handleWordSelection);

// Notes Session event listeners
startSessionBtn.addEventListener('click', () => {
  sessionActive = true;
  activeNoteId = null;
  sessionScreenshotCount = 0;
  updateSessionStatus();
  actionMessage.textContent = 'Notes session started. First screenshot will create a new note.';
  actionMessage.className = 'message-banner success';
});

finishSessionBtn.addEventListener('click', () => {
  sessionActive = false;
  activeNoteId = null;
  sessionScreenshotCount = 0;
  updateSessionStatus();
  actionMessage.textContent = 'Notes session finished. Next screenshot will create a new note.';
  actionMessage.className = 'message-banner';
});

createNewNoteBtn.addEventListener('click', () => {
  sessionActive = false;
  activeNoteId = null;
  sessionScreenshotCount = 0;
  updateSessionStatus();
  actionMessage.textContent = 'Switched to create new notes mode.';
  actionMessage.className = 'message-banner';
});

async function fetchWithAuth(url, config = {}) {
  const headers = config.headers || {};
  headers.Authorization = `Bearer ${token}`;
  config.headers = headers;
  return fetch(url, config);
}

async function loadNotes(query = '') {
  const path = query ? `/api/notes/search?q=${encodeURIComponent(query)}` : '/api/notes';
  const response = await fetchWithAuth(path);
  const notes = await response.json();
  renderNotes(notes);
}

function renderNotes(notes) {
  notesList.innerHTML = '';
  if (!notes.length) {
    notesList.innerHTML = '<p class="hint-text">No saved notes yet. Save one from the preview.</p>';
    return;
  }

  notes.forEach((note) => {
    const noteEl = document.createElement('article');
    noteEl.className = 'note-card';
    noteEl.innerHTML = `
      <h3>${note.title}</h3>
      <p>${note.aiNotes.summary ? note.aiNotes.summary.slice(0, 120) + '...' : note.extractedText.slice(0, 120) + '...'}</p>
      <div class="note-tags">
        ${note.tags.map(tag => `<span class="note-tag">${tag}</span>`).join('')}
      </div>
      <div class="note-actions">
        <button class="btn btn-secondary" data-action="open" data-id="${note._id}">View</button>
        <button class="btn btn-primary" data-action="edit" data-id="${note._id}">Edit</button>
        <button class="btn btn-danger" data-action="delete" data-id="${note._id}">Delete</button>
      </div>
    `;
    notesList.appendChild(noteEl);
  });
}

notesList.addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (!button) return;

  const action = button.dataset.action;
  const id = button.dataset.id;
  if (action === 'delete') {
    const response = await fetchWithAuth(`/api/notes/${id}`, { method: 'DELETE' });
    if (response.ok) {
      actionMessage.textContent = 'Note deleted successfully.';
      actionMessage.className = 'message-banner success';
      loadNotes(searchInput.value.trim());
    }
  }

  if (action === 'open' || action === 'edit') {
    const noteResponse = await fetchWithAuth(`/api/notes`);
    const notes = await noteResponse.json();
    const note = notes.find((item) => item._id === id);
    if (note) {
      extractedTextEl.value = note.extractedText;
      noteSummaryEl.value = note.aiNotes.summary || note.extractedText;
      renderKeywordTags(note.aiNotes.keyConcepts || []);
      renderYouTube(topicToSuggestion(note.youtube));
      renderQuiz(note.quiz);
      actionMessage.textContent = action === 'open' ? 'Loaded note preview.' : 'Loaded note for editing.';
      actionMessage.className = 'message-banner success';
      if (action === 'edit') {
        const newTitle = prompt('Update note title:', note.title);
        const newTags = prompt('Update tags (comma-separated):', note.tags.join(', '));
        if (newTitle) {
          await fetchWithAuth(`/api/notes/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: newTitle,
              extractedText: note.extractedText,
              aiNotes: note.aiNotes,
              tags: newTags ? newTags.split(',').map((tag) => tag.trim()).filter(Boolean) : note.tags
            })
          });
          loadNotes(searchInput.value.trim());
        }
      }
    }
  }
});

searchInput.addEventListener('input', () => {
  const query = searchInput.value.trim();
  loadNotes(query);
});

function renderKeywordTags(keywords) {
  keyConceptsEl.innerHTML = '';
  if (!keywords?.length) {
    keyConceptsEl.innerHTML = '<span class="hint-text">No concepts yet.</span>';
    return;
  }
  keywords.forEach((tag) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'tag-chip';
    chip.textContent = tag;
    chip.addEventListener('mouseenter', (event) => showPopup(event, tag));
    chip.addEventListener('mouseleave', hidePopup);
    keyConceptsEl.appendChild(chip);
  });
}

function showPopup(event, keyword) {
  const suggestions = [
    { title: `${keyword} quick review`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(keyword + ' tutorial')}` },
    { title: `${keyword} exam tips`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(keyword + ' study tips')}` }
  ];
  hoverPopup.innerHTML = `
    <h4>${keyword}</h4>
    <p>Smart video suggestions while you study.</p>
    ${suggestions.map((video) => `<a href="${video.url}" target="_blank">${video.title}</a>`).join('<br/>')}
  `;
  const rect = event.target.getBoundingClientRect();
  hoverPopup.style.left = `${rect.left + rect.width / 2}px`;
  hoverPopup.style.top = `${rect.bottom + 12}px`;
  hoverPopup.classList.add('visible');
}

function hidePopup() {
  hoverPopup.classList.remove('visible');
}

function topicToSuggestion(youtube) {
  if (!youtube) return 'No topic available';
  return `${youtube.topic || 'Suggested learning topic'}`;
}

function renderYouTube(topic) {
  youtubeTopicEl.textContent = topic;
}

function renderQuiz(quiz) {
  if (!quiz) {
    quizArea.innerHTML = '<p class="hint-text">No quiz generated yet.</p>';
    return;
  }

  quizArea.innerHTML = '';
  if (quiz.mcq?.length) {
    quiz.mcq.forEach((item, idx) => {
      const section = document.createElement('div');
      section.className = 'quiz-question';
      section.innerHTML = `
        <h3>MCQ ${idx + 1}</h3>
        <p>${item.question}</p>
        <ul>${item.options.map((option) => `<li>${option}</li>`).join('')}</ul>
      `;
      quizArea.appendChild(section);
    });
  }

  if (quiz.trueFalse?.length) {
    quiz.trueFalse.forEach((item, idx) => {
      const section = document.createElement('div');
      section.className = 'quiz-question';
      section.innerHTML = `
        <h3>True / False ${idx + 1}</h3>
        <p>${item.question}</p>
        <p><strong>Answer:</strong> ${item.answer}</p>
      `;
      quizArea.appendChild(section);
    });
  }

  if (quiz.shortAnswer?.length) {
    quiz.shortAnswer.forEach((item, idx) => {
      const section = document.createElement('div');
      section.className = 'quiz-question';
      section.innerHTML = `
        <h3>Short Answer ${idx + 1}</h3>
        <p>${item.question}</p>
      `;
      quizArea.appendChild(section);
    });
  }
}

async function runOCR(imageFile) {
  actionMessage.textContent = 'Extracting text from screenshot...';
  actionMessage.className = 'message-banner';
  const result = await Tesseract.recognize(imageFile, 'eng', { logger: (m) => console.log(m) });
  return result.data.text;
}

async function computeHash(file) {
  const arrayBuffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', arrayBuffer);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function handleFileInput(file) {
  if (!detectionActive) {
    actionMessage.textContent = 'Enable detection before uploading or pasting screenshots.';
    actionMessage.className = 'message-banner error';
    return;
  }

  const hash = await computeHash(file);
  if (seenHashes.has(hash)) {
    actionMessage.textContent = 'Duplicate screenshot ignored.';
    actionMessage.className = 'message-banner error';
    return;
  }

  seenHashes.add(hash);
  const text = await runOCR(file);
  extractedTextEl.value = text;
  actionMessage.textContent = 'Text extracted. Generating AI notes...';
  actionMessage.className = 'message-banner';

  const response = await fetchWithAuth('/api/analysis/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ extractedText: text, mode: noteMode.value, screenshotHash: hash })
  });
  const payload = await response.json();

  if (payload.duplicate) {
    actionMessage.textContent = 'This screenshot has already been processed and saved.';
    actionMessage.className = 'message-banner error';
    return;
  }

  currentAnalysis = payload;
  noteSummaryEl.value = payload.aiNotes.summary || 'AI summary is not available.';
  renderKeywordTags(payload.aiNotes.keyConcepts || []);
  renderYouTube(payload.youtube.topic);
  renderQuiz(payload.quiz);
  actionMessage.textContent = 'AI note generation complete. Save your note to store it.';
  actionMessage.className = 'message-banner success';
}

screenshotInput.addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  if (file) {
    await handleFileInput(file);
  }
});

window.addEventListener('paste', async (event) => {
  if (!detectionActive) return;
  const file = Array.from(event.clipboardData.files).find((item) => item.type.startsWith('image/'));
  if (file) {
    await handleFileInput(file);
  }
});

saveNoteBtn.addEventListener('click', async () => {
  if (!currentAnalysis) {
    actionMessage.textContent = 'No note is ready to save yet.';
    actionMessage.className = 'message-banner error';
    return;
  }

  const tags = currentAnalysis.aiNotes.keyConcepts || [];

  if (sessionActive && activeNoteId) {
    // Append to existing note
    const body = {
      extractedText: currentAnalysis.extractedText,
      aiNotes: currentAnalysis.aiNotes,
      screenshotHash: currentAnalysis.screenshotHash || ''
    };

    const response = await fetchWithAuth(`/api/notes/${activeNoteId}/append`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (response.ok) {
      sessionScreenshotCount++;
      updateSessionStatus();
      actionMessage.textContent = `Content appended to current note. Total screenshots: ${sessionScreenshotCount}`;
      actionMessage.className = 'message-banner success';
      loadNotes(searchInput.value.trim());
    } else {
      const result = await response.json();
      actionMessage.textContent = result.message || 'Append failed.';
      actionMessage.className = 'message-banner error';
    }
  } else {
    // Create new note
    const body = {
      title: currentAnalysis.title,
      extractedText: currentAnalysis.extractedText,
      aiNotes: currentAnalysis.aiNotes,
      tags,
      screenshotHash: currentAnalysis.screenshotHash || '',
      youtube: currentAnalysis.youtube,
      quiz: currentAnalysis.quiz
    };

    const response = await fetchWithAuth('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (response.ok) {
      const newNote = await response.json();
      if (sessionActive) {
        activeNoteId = newNote._id;
        sessionScreenshotCount = 1;
        updateSessionStatus();
        actionMessage.textContent = 'New note created and session started. Future screenshots will append to this note.';
      } else {
        actionMessage.textContent = 'Note saved successfully.';
      }
      actionMessage.className = 'message-banner success';
      loadNotes(searchInput.value.trim());
    } else {
      const result = await response.json();
      actionMessage.textContent = result.message || 'Save failed.';
      actionMessage.className = 'message-banner error';
    }
  }
});

function updateWordMeaningStatus() {
  wordMeaningStatus.textContent = `Word Meaning Mode: ${meaningModeActive ? 'ON' : 'OFF'}`;
  wordMeaningStatus.className = meaningModeActive ? 'status-text active' : 'status-text';
}

function updateSessionStatus() {
  sessionStatus.textContent = sessionActive ? 'ACTIVE' : 'INACTIVE';
  sessionStatus.classList.toggle('active', sessionActive);
  sessionStatus.classList.toggle('inactive', !sessionActive);

  startSessionBtn.disabled = sessionActive;
  finishSessionBtn.disabled = !sessionActive;

  if (sessionActive) {
    sessionMessage.textContent = 'Notes session active. New screenshots will be appended to the current note.';
    if (activeNoteId) {
      currentNoteInfo.style.display = 'block';
      currentNoteInfo.textContent = `Current note: ${sessionScreenshotCount} screenshot(s) added`;
    } else {
      currentNoteInfo.style.display = 'none';
    }
  } else {
    sessionMessage.textContent = 'No active notes session. Each screenshot will create a new note.';
    currentNoteInfo.style.display = 'none';
  }
}

function handleWordSelection(event) {
  if (!meaningModeActive) return;

  const selectedText = window.getSelection().toString().trim();
  if (!selectedText) return;

  // Clean the word
  const word = selectedText.replace(/[^\w\s]/g, '').split(/\s+/)[0].toLowerCase();
  if (!word || word.length < 2 || word.length > 20) return;

  // Highlight briefly
  const selection = window.getSelection();
  if (selection.rangeCount > 0) {
    const range = selection.getRangeAt(0);
    const span = document.createElement('span');
    span.className = 'word-highlight';
    span.textContent = range.toString();
    range.deleteContents();
    range.insertNode(span);
    setTimeout(() => {
      const textNode = document.createTextNode(span.textContent);
      span.parentNode.replaceChild(textNode, span);
    }, 500);
  }

  fetchWordMeaning(word);
}

async function fetchWordMeaning(word) {
  // Check cache first
  if (wordMeaningCache[word]) {
    showWordMeaningPopup(wordMeaningCache[word]);
    return;
  }

  try {
    const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`);
    if (!response.ok) {
      throw new Error('Word not found');
    }

    const data = await response.json();
    const meaning = processDictionaryData(data[0]);
    wordMeaningCache[word] = meaning;
    showWordMeaningPopup(meaning);
  } catch (error) {
    console.error('Error fetching word meaning:', error);
    // Show a simple message for unknown words
    const meaning = {
      word: word,
      partOfSpeech: 'Unknown',
      definition: 'Word not found in dictionary.',
      example: null
    };
    showWordMeaningPopup(meaning);
  }
}

function processDictionaryData(data) {
  const word = data.word;
  const meanings = data.meanings[0]; // Take first meaning
  const partOfSpeech = meanings.partOfSpeech;
  const definition = meanings.definitions[0].definition;
  const example = meanings.definitions[0].example || null;

  return {
    word,
    partOfSpeech,
    definition,
    example
  };
}

function showWordMeaningPopup(meaning) {
  wordMeaningTitle.textContent = meaning.word;
  wordMeaningPos.textContent = meaning.partOfSpeech;
  wordMeaningDefinition.textContent = meaning.definition;

  if (meaning.example) {
    wordMeaningExample.textContent = meaning.example;
    wordMeaningExampleContainer.style.display = 'block';
  } else {
    wordMeaningExampleContainer.style.display = 'none';
  }

  wordMeaningPopup.classList.add('visible');
}

function hideWordMeaningPopup() {
  wordMeaningPopup.classList.remove('visible');
}

(async function init() {
  updateStatus();
  updateWordMeaningStatus();
  updateSessionStatus();
  themeToggle.textContent = document.documentElement.classList.contains('dark-mode') ? '☀️' : '🌙';
  await loadNotes();
})();
