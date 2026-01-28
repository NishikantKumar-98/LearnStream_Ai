const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const ProcessingJob = require('../models/ProcessingJob');
const Video = require('../models/Video');
const { processVideo } = require('../services/videoProcessor');

const router = express.Router();

/**
 * Extract video ID from YouTube URL
 */
function extractVideoId(url) {
  if (!url) return null;
  
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)([^&\n?#]+)/,
    /^([a-zA-Z0-9_-]{11})$/
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

/**
 * POST /api/videos/process
 * Start processing a YouTube video
 */
router.post('/process', authenticateToken, async (req, res, next) => {
  try {
    const { videoUrl, videoTitle } = req.body;
    const userId = req.user._id;
    
    // Validate URL
    if (!videoUrl) {
      return res.status(400).json({
        success: false,
        error: 'Video URL is required',
        code: 'VALIDATION_ERROR'
      });
    }
    
    const youtubeVideoId = extractVideoId(videoUrl);
    if (!youtubeVideoId) {
      return res.status(400).json({
        success: false,
        error: 'Invalid YouTube URL. Please provide a valid YouTube video URL.',
        code: 'INVALID_URL'
      });
    }
    
    // Check if already processed
    const existingVideo = await Video.findOne({ 
      userId, 
      youtubeVideoId 
    });
    
    if (existingVideo) {
      return res.json({
        success: true,
        status: 'already-processed',
        videoId: existingVideo._id,
        message: 'This video has already been processed'
      });
    }
    
    // Check for existing pending job
    const existingJob = await ProcessingJob.findOne({
      userId,
      videoUrl,
      status: { $in: ['queued', 'processing'] }
    });
    
    if (existingJob) {
      return res.json({
        success: true,
        jobId: existingJob._id,
        status: existingJob.status,
        progress: existingJob.progress,
        message: 'This video is already being processed'
      });
    }
    
    // Create processing job
    const job = await ProcessingJob.create({
      userId,
      videoUrl,
      videoTitle: videoTitle || 'Processing...',
      status: 'queued',
      progress: 0,
      steps: [
        { name: 'fetching', status: 'pending' },
        { name: 'transcribing', status: 'pending' },
        { name: 'summarizing', status: 'pending' },
        { name: 'extracting', status: 'pending' },
        { name: 'quiz-generation', status: 'pending' }
      ]
    });
    
    // Start processing in background
    processVideo(job._id, videoUrl, userId).catch(err => {
      console.error('Background processing error:', err);
    });
    
    res.status(202).json({
      success: true,
      jobId: job._id,
      status: 'queued',
      estimatedTime: 60,
      message: 'Video processing started'
    });
    
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/videos/status/:jobId
 * Get processing job status
 */
router.get('/status/:jobId', authenticateToken, async (req, res, next) => {
  try {
    const job = await ProcessingJob.findOne({
      _id: req.params.jobId,
      userId: req.user._id
    });
    
    if (!job) {
      return res.status(404).json({
        success: false,
        error: 'Job not found',
        code: 'NOT_FOUND'
      });
    }
    
    const response = {
      jobId: job._id,
      status: job.status,
      progress: job.progress,
      currentStep: job.currentStep,
      steps: job.steps
    };
    
    if (job.status === 'completed' && job.resultVideoId) {
      response.videoId = job.resultVideoId;
    }
    
    if (job.status === 'failed' && job.errorMessage) {
      response.error = job.errorMessage;
    }
    
    res.json(response);
    
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/videos/:videoId
 * Get processed video content
 */
router.get('/:videoId', authenticateToken, async (req, res, next) => {
  try {
    const video = await Video.findOne({
      _id: req.params.videoId,
      userId: req.user._id
    });
    
    if (!video) {
      return res.status(404).json({
        success: false,
        error: 'Video not found',
        code: 'NOT_FOUND'
      });
    }
    
    res.json({
      id: video._id,
      videoUrl: video.videoUrl,
      videoTitle: video.videoTitle,
      videoId: video.youtubeVideoId,
      thumbnail: video.thumbnail,
      duration: video.duration,
      channelName: video.channelName,
      processedAt: video.processedAt,
      summary: video.summary,
      keyPoints: video.keyPoints,
      quiz: video.quiz,
      quizTaken: video.quizTaken,
      quizScore: video.quizScore
    });
    
  } catch (error) {
    next(error);
  }
});

module.exports = router;
