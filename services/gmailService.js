const { google } = require('googleapis');
const { parseEmailMetadata } = require('./emailParser');

function getGmailClient() {
  const OAuth2 = google.auth.OAuth2;
  const oauth2Client = new OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );

  oauth2Client.setCredentials({
    refresh_token: process.env.GOOGLE_REFRESH_TOKEN
  });

  return google.gmail({ version: 'v1', auth: oauth2Client });
}

async function fetchRecentEmails(maxResults = 20) {
  try {
    const gmail = getGmailClient();
    const response = await gmail.users.messages.list({
      userId: 'me',
      maxResults: maxResults
    });

    const messages = response.data.messages || [];
    if (messages.length === 0) {
      return [];
    }

    const emailPromises = messages.map(async (msg) => {
      const emailDetail = await gmail.users.messages.get({
        userId: 'me',
        id: msg.id,
        format: 'full'
      });
      
      return await parseEmailMetadata(gmail, emailDetail.data);
    });

    const parsedEmails = await Promise.all(emailPromises);
    return parsedEmails;
  } catch (error) {
    console.error('Error fetching emails from Gmail:', error.message);
    throw error;
  }
}

module.exports = { fetchRecentEmails };
