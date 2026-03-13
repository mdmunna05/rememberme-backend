const express = require('express');
const router = express.Router();
const { fetchRecentEmails } = require('../services/gmailService');
const { analyzeEmails } = require('../services/groqService');

router.get('/process-mails', async (req, res) => {
  try {
    const emails = await fetchRecentEmails(5);
    
    if (emails.length === 0) {
      return res.json({ 
        success: true,
        message: 'No recent emails found.',
        analyzed_emails: [],
        important_emails: [],
        summary: 'No emails to analyze'
      });
    }

    const analysis = await analyzeEmails(emails);

    return res.json({
      success: true,
      processedCount: emails.length,
      ...analysis
    });
  } catch (error) {
    console.error('Error in /process-mails route:', error.message);
    return res.status(500).json({ success: false, error: 'Failed to process emails' });
  }
});

module.exports = router;
