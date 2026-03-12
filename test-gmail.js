require('dotenv').config();
const { fetchRecentEmails } = require('./services/gmailService');

async function testFetch() {
  try {
    console.log('Fetching recent 5 emails...');
    const emails = await fetchRecentEmails(5);
    
    if (emails.length === 0) {
      console.log('No recent emails found.');
      return;
    }

    console.log(`\nFound ${emails.length} emails. Here are the details:\n`);
    
    emails.forEach((email, index) => {
      console.log(`--- Email ${index + 1} ---`);
      console.log(`From:    ${email.sender}`);
      console.log(`Subject: ${email.subject}`);
      console.log(`Date:    ${email.date}`);
      console.log(`Snippet: ${(email.snippet || '').substring(0, 100)}...`);
      console.log('-------------------\n');
    });

  } catch (error) {
    console.error('Error:', error);
  }
}

testFetch();
