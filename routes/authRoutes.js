const express = require('express');
const router = express.Router();
const { google } = require('googleapis');

function getOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    // Google Developer Console must have this EXACT URL registered under "Authorized redirect URIs"
    'http://localhost:3000/auth/google/callback'
  );
}

// 1. Initiate Google Login
router.get('/google', (req, res) => {
  const oauth2Client = getOAuth2Client();
  
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent', // Force to get refresh token
    scope: ['https://www.googleapis.com/auth/gmail.readonly', 'https://www.googleapis.com/auth/userinfo.email']
  });
  
  res.redirect(authUrl);
});

// 2. Google OAuth Callback
router.get('/google/callback', async (req, res) => {
  const { code } = req.query;
  
  if (!code) {
    return res.status(400).send('Authorization code not provided');
  }

  try {
    const oauth2Client = getOAuth2Client();
    const { tokens } = await oauth2Client.getToken(code);
    
    // In a production app, you would save tokens.refresh_token to your database here 
    // associated with the user.

    console.log('Successfully acquired tokens. Redirecting to AWS API Gateway...');
    
    // Redirect the user to the AWS API Gateway URL requested
    res.redirect('https://7vsys3nf7j.execute-api.us-east-2.amazonaws.com/process-mails');
  } catch (error) {
    console.error('Error during Google OAuth Callback:', error.message);
    res.status(500).send('Authentication failed');
  }
});

module.exports = router;
