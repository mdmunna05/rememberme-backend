const axios = require('axios');

async function analyzeEmails(emails) {
  let combinedText = emails.map((email, idx) => `
[Email ${idx + 1}]
From: ${(email.sender || '').substring(0, 100)}
Subject: ${(email.subject || '').substring(0, 200)}
Date: ${email.date}
Snippet: ${(email.snippet || '').substring(0, 300)}
Body & Attachments: ${(email.body || '').substring(0, 2000)}
[/Email ${idx + 1}]
`).join('\n');

  const systemPrompt = `You are an intelligent email analyzer. Analyze ALL provided emails and extract comprehensive information.

For EACH email, determine:
1. Importance level: critical, high, medium, low (based on urgency, sender reputation, content)
2. Category: job_opportunity, event, deadline, invoice, notification, urgent_action, personal, promotional, other
3. Key information: deadlines, dates, action items, amounts, required actions
4. Summary: brief 1-2 sentence summary of what the email is about

Extract deadlines, end dates, and any time-sensitive information.

Return ONLY a valid JSON object with this structure (NO markdown, NO \`\`\`json):
{
  "analyzed_emails": [
    {
      "email_index": number,
      "sender": "String",
      "subject": "String",
      "importance": "critical | high | medium | low",
      "category": "job_opportunity | event | deadline | invoice | notification | urgent_action | personal | promotional | other",
      "summary": "Brief summary of email content",
      "key_dates": ["dates mentioned in email"],
      "deadlines": ["any action deadlines"],
      "action_items": ["what needs to be done"],
      "links": ["any URLs or action links"],
      "financial_info": "any amounts/costs mentioned or null"
    }
  ],
  "important_emails": [
    {
      "email_index": number,
      "reason": "why this email is important",
      "requires_action": boolean
    }
  ],
  "summary": "Overall summary of key findings across all emails"
}`;

  try {
    const response = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Here are the latest emails:\n\n${combinedText}` }
        ],
        temperature: 0.2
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
      console.error('Raw response:', resultText);
      return { analyzed_emails: [], important_emails: [], summary: 'Error analyzing emails' };
    }
  } catch (error) {
    console.error('Error calling Groq API:', error?.response?.data || error.message);
    throw error;
  }
}

module.exports = { analyzeEmails };
