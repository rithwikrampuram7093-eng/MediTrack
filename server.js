
const isEntrypoint = require.main === module;

if (isEntrypoint) {
  require('dotenv').config();
}

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const patientRoutes = require('./routes/patientRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const departmentRoutes = require('./routes/departmentRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

// Create the Express application
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((_req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
  });
  next();
});

// Use the PORT from .env, or fall back to 5000
const PORT = process.env.PORT || 5000;

// Enable CORS for the deployed frontend (CLIENT_URL) or local Vite dev server
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ''))) {
        return callback(null, true);
      }
      return callback(null, false);
    },
  })
);

// Allow Express to read JSON data
app.use(express.json({ limit: '100kb' }));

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
app.use('/api/doctors', doctorRoutes);
app.use('/api/departments', departmentRoutes);

// Keep unmatched routes and unexpected Express errors in the API JSON format.
app.use(notFound);
app.use(errorHandler);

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
