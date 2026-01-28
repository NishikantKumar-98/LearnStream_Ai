const mongoose = require('mongoose');

const quizQuestionSchema = new mongoose.Schema({
  id: Number,
  question: String,
  options: [String],
  correctAnswer: Number,
  explanation: String
}, { _id: false });

const videoSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  youtubeVideoId: {
    type: String,
    required: true
  },
  videoUrl: {
    type: String,
    required: true
  },
  videoTitle: {
    type: String,
    required: true
  },
  thumbnail: String,
  duration: Number,
  channelName: String,
  summary: {
    type: String,
    required: true
  },
  keyPoints: {
    type: [String],
    required: true
  },
  quiz: {
    type: [quizQuestionSchema],
    required: true
  },
  quizTaken: {
    type: Boolean,
    default: false
  },
  quizScore: Number,
  processedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Compound index to prevent duplicate videos per user
videoSchema.index({ userId: 1, youtubeVideoId: 1 }, { unique: true });
videoSchema.index({ userId: 1, processedAt: -1 });

module.exports = mongoose.model('Video', videoSchema);
