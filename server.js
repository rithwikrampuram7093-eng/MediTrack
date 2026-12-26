
const isEntrypoint = require.main === module;

if (isEntrypoint) {
  require('dotenv').config();
}

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const patientRoutes = require('./routes/patientRoutes');

// Create the Express application
const app = express();

// Use the PORT from .env, or fall back to 5000
const PORT = process.env.PORT || 5000;

// Enable CORS for the deployed frontend (CLIENT_URL) or local Vite dev server
const allowedOrigin = (
  (process.env.CLIENT_URL || '').trim() || 'http://localhost:5173'
).replace(/\/+$/, '');

app.use(
  cors({
    origin: allowedOrigin,
  })
);

// Allow Express to read JSON data
app.use(express.json());

// Basic test route
app.get('/', (req, res) => {
  res.json({
    message: 'MediTrack API is running',
    status: 'OK',
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);

// Connect to MongoDB FIRST, then start server
const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server is running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Server did not start because the database connection failed.');
    process.exit(1);
  }
};

if (isEntrypoint) {
  startServer();
}

module.exports = app;
