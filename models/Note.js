const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  extractedText: { type: String, required: true },
  aiNotes: { type: Object, default: {} },
  quiz: { type: Object, default: {} },
  youtube: { type: Object, default: {} },
  tags: { type: [String], default: [] },
  screenshotHash: { type: String, index: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Note', noteSchema);
