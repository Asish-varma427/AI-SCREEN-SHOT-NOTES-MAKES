const express = require('express');
const path = require('path');
const cors = require('cors');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();
const authRoutes = require('./routes/auth');
const notesRoutes = require('./routes/notes');
const analysisRoutes = require('./routes/analysis');

const app = express();
app.use(cors());
app.use(express.json({ limit: '15mb' }));

const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ai-screenshot-notes';

mongoose
  .connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('Connected to MongoDB'))
  .catch((error) => console.error('MongoDB connection failed:', error));

app.use('/api/auth', authRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/analysis', analysisRoutes);

app.get('/signup', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'signup.html'));
});

app.use(express.static(path.join(__dirname, 'public'), { index: false }));

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
