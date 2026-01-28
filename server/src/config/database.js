const mongoose = require('mongoose');

const connectDB = async (retries = 5) => {
  // Check if already connected
  if (mongoose.connection.readyState === 1) {
    console.log('✓ MongoDB already connected');
    return mongoose.connection;
  }

  for (let i = 0; i < retries; i++) {
    try {
      const conn = await mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
      });
      console.log(`✓ MongoDB Connected: ${conn.connection.host}`);
      return conn;
    } catch (error) {
      console.error(`✗ MongoDB connection attempt ${i + 1}/${retries} failed: ${error.message}`);
      if (i < retries - 1) {
        console.log(`  Retrying in 3 seconds...`);
        await new Promise(resolve => setTimeout(resolve, 3000));
      } else {
        console.error('✗ Failed to connect to MongoDB after all retries');
        throw new Error('Database connection failed: ' + error.message);
      }
    }
  }
};

module.exports = connectDB;
