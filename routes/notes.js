const express = require('express');
const router = express.Router();
const Note = require('../models/Note');
const { verifyToken } = require('../middleware/auth');

router.get('/', verifyToken, async (req, res) => {
  try {
    const notes = await Note.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(notes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to load notes.' });
  }
});

router.get('/search', verifyToken, async (req, res) => {
  try {
    const { q } = req.query;
    const searchRegex = new RegExp(q || '', 'i');
    const notes = await Note.find({
      user: req.user.id,
      $or: [
        { title: searchRegex },
        { extractedText: searchRegex },
        { tags: searchRegex }
      ]
    }).sort({ createdAt: -1 });
    res.json(notes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Search failed.' });
  }
});

router.post('/', verifyToken, async (req, res) => {
  try {
    const { title, extractedText, aiNotes, tags = [], screenshotHash, youtube, quiz } = req.body;

    if (!title || !extractedText) {
      return res.status(400).json({ message: 'Title and extracted text are required.' });
    }

    if (screenshotHash) {
      const existing = await Note.findOne({ user: req.user.id, screenshotHash });
      if (existing) {
        return res.status(400).json({ message: 'Duplicate screenshot detected.' });
      }
    }

    const note = new Note({
      user: req.user.id,
      title,
      extractedText,
      aiNotes,
      tags,
      screenshotHash,
      youtube,
      quiz
    });

    await note.save();
    res.status(201).json(note);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to save note.' });
  }
});

router.put('/:id', verifyToken, async (req, res) => {
  try {
    const { title, extractedText, aiNotes, tags } = req.body;
    const updatePayload = {
      title,
      extractedText,
      aiNotes,
      tags,
      updatedAt: Date.now()
    };

    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      updatePayload,
      { new: true }
    );

    if (!note) {
      return res.status(404).json({ message: 'Note not found or not authorized.' });
    }

    res.json(note);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to update note.' });
  }
});

router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const note = await Note.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!note) {
      return res.status(404).json({ message: 'Note not found.' });
    }
    res.json({ message: 'Note deleted.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to delete note.' });
  }
});

module.exports = router;
