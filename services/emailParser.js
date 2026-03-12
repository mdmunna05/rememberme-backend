const { cleanHtml } = require('../utils/cleanHtml');
const pdfParse = require('pdf-parse');
const Tesseract = require('tesseract.js');

function getHeader(headers, name) {
  const header = headers.find(h => h.name.toLowerCase() === name.toLowerCase());
  return header ? header.value : '';
}

function decodeBase64(data) {
  if (!data) return '';
  return Buffer.from(data.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
}

async function extractAttachmentText(gmail, messageId, part) {
  if (!part.body || !part.body.attachmentId) return '';
  
  try {
    const attachment = await gmail.users.messages.attachments.get({
      userId: 'me',
      messageId: messageId,
      id: part.body.attachmentId
    });

    const buffer = Buffer.from(attachment.data.data.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
    let text = '';

    if (part.mimeType === 'application/pdf') {
      const pdfData = await pdfParse(buffer);
      text = `\n[PDF: ${part.filename}]\n${pdfData.text}\n[/PDF]\n`;
    } else if (part.mimeType.startsWith('image/')) {
      // Run OCR on the image
      const ocrResult = await Tesseract.recognize(buffer, 'eng', { logger: m => {} });
      text = `\n[Image OCR: ${part.filename}]\n${ocrResult.data.text}\n[/Image OCR]\n`;
    }
    
    return text;
  } catch (error) {
    console.error(`Error extracting attachment ${part.filename}:`, error.message);
    return `\n[Error parsing attachment: ${part.filename}]\n`;
  }
}

async function parseEmailPayload(gmail, messageId, payload) {
  let bodyContent = '';
  let attachmentContent = '';
  let isHtml = false;

  async function extractBody(part) {
    if (part.filename && part.body && part.body.attachmentId) {
       // It's an attachment
       if (part.mimeType === 'application/pdf' || part.mimeType.startsWith('image/')) {
         attachmentContent += await extractAttachmentText(gmail, messageId, part);
       }
    } else if (part.body && part.body.data) {
      if (part.mimeType === 'text/html') {
        bodyContent = decodeBase64(part.body.data);
        isHtml = true;
      } else if (part.mimeType === 'text/plain' && !isHtml) {
        bodyContent = decodeBase64(part.body.data);
      }
    } else if (part.parts) {
      for (const p of part.parts) {
        await extractBody(p);
      }
    }
  }

  await extractBody(payload);

  if (isHtml) {
    bodyContent = cleanHtml(bodyContent);
  } else {
    bodyContent = bodyContent.replace(/\s+/g, ' ').trim();
  }

  return bodyContent + '\n' + attachmentContent;
}

async function parseEmailMetadata(gmail, message) {
  const payload = message.payload;
  const headers = payload.headers || [];

  const sender = getHeader(headers, 'From');
  const subject = getHeader(headers, 'Subject');
  const date = getHeader(headers, 'Date');

  const parsedBody = await parseEmailPayload(gmail, message.id, payload);

  
  return {
    id: message.id,
    sender,
    subject,
    date,
    snippet: message.snippet,
    body: parsedBody
  };
}

module.exports = { parseEmailMetadata };
