const mongoose = require('mongoose');

const connectDB = async () => {
  // Default to local MongoDB if MONGO_URI is not provided or is the placeholder
  let mongoUri = process.env.MONGO_URI;
  
  // Check if it's the placeholder URI
  if (!mongoUri || mongoUri.includes('cluster0.mongodb.net') || mongoUri.includes('your-cluster-name')) {
    console.log('⚠️  No valid MongoDB Atlas URI found!');
    console.log('   Falling back to local MongoDB connection...');
    mongoUri = 'mongodb://localhost:27017/code-insight';
  }

  // Mask password for logging (if exists)
  const maskedUri = mongoUri.includes('@') 
    ? mongoUri.replace(/:[^:@]+@/, ':****@') 
    : mongoUri;
    
  console.log('Attempting to connect to MongoDB...');
  console.log(`MongoDB URI (masked): ${maskedUri}`);

  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(`✅ MongoDB Connected Successfully! Host: ${conn.connection.host}`);
    console.log(`   Database: ${conn.connection.name}`);
    
    if (mongoUri.includes('localhost')) {
      console.log('\n📝 Note: Using local MongoDB!');
      console.log('   To switch to MongoDB Atlas, update MONGO_URI in .env file');
    }
  } catch (error) {
    console.error('\n❌ MongoDB Connection Failed!');
    console.error(`   Error Message: ${error.message}`);
    console.error(`   Error Code: ${error.code}`);
    
    if (error.message.includes('ECONNREFUSED') && mongoUri.includes('localhost')) {
      console.error('\n   Common Causes for Local MongoDB:');
      console.error('   1. Local MongoDB is not running!');
      console.error('      To install and run:');
      console.error('      - Download: https://www.mongodb.com/try/download/community');
      console.error('      - Or use Docker: docker run -d -p 27017:27017 mongo:latest');
    }
    
    if (error.message.includes('ENOTFOUND')) {
      console.error('\n   Common Causes:');
      console.error('   1. The MongoDB Atlas cluster hostname is incorrect');
      console.error('   2. Your cluster has been paused or terminated');
      console.error('   3. Check your internet connection');
    }
    
    if (error.message.includes('Authentication failed')) {
      console.error('\n   Common Causes:');
      console.error('   1. Incorrect username or password in MONGO_URI');
      console.error('   2. Database user does not have proper permissions');
    }
    
    process.exit(1);
  }
};

module.exports = connectDB;
