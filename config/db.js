const mongoose = require('mongoose');

// Asynchronous function to connect to MongoDB Atlas
const connectDB = async () => {
  const mongoURI = process.env.MONGO_URI;

  if (!mongoURI) {
    throw new Error('MONGO_URI is missing. Please add it to your .env file.');
  }

  try {
    const conn = await mongoose.connect(mongoURI);
    console.log(
      `MongoDB connected successfully! Host: ${conn.connection.host} | Database: ${conn.connection.name}`
    );
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    console.error(
      'Common things to check:\n' +
      '  1. MONGO_URI in .env has the right username, password, and cluster address.\n' +
      '  2. Your IP address is allowed in MongoDB Atlas -> Network Access.\n' +
      '  3. Special characters in your password are URL-encoded (for example, @ becomes %40).\n' +
      '  4. Your internet connection is active.'
    );
    throw error;
  }
};

module.exports = connectDB;
