const axios = require('axios');

async function analyzeEmails(emails) {
  let combinedText = emails.map(email => `
---
From: ${(email.sender || '').substring(0, 100)}
Subject: ${(email.subject || '').substring(0, 200)}
Date: ${email.date}
Snippet: ${(email.snippet || '').substring(0, 300)}
Body & Attachments: ${(email.body || '').substring(0, 2000)}
---
`).join('\n');

  const systemPrompt = `You are an intelligent assistant parsing emails to identify opportunities.
Analyze the provided emails and extract actionable opportunities such as:
- internships
- job openings
- hackathons
- application deadlines
- registrations
- events requiring action

Return ONLY a valid JSON array of objects. Do not include markdown formatting or the text \`\`\`json. Return pure JSON.
The structure of each object should be:
{
  "title": "String, short title of opportunity",
  "company": "String, organization or company name (can be inferred from sender)",
  "deadline": "String, deadline or event date if available, otherwise empty string",
  "link": "String, any URL or registration link if found, otherwise empty string",
  "type": "internship | job | event | other"
}
If there are no opportunities, return an empty array [].`;

  try {
    const response = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Here are the latest emails:\n\n${combinedText}` }
        ],
        temperature: 0.1
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const resultText = response.data.choices[0].message.content;
    
    try {
      const cleanJson = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
      return JSON.parse(cleanJson);
    } catch (parseError) {
      console.error('Failed to parse Groq response as JSON:', resultText);
      return [];
    }
  } catch (error) {
    console.error('Error calling Groq API:', error?.response?.data || error.message);
    throw error;
  }
}

module.exports = { analyzeEmails };
