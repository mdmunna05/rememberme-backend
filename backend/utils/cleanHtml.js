const cheerio = require('cheerio');

function cleanHtml(htmlContent) {
  if (!htmlContent) return '';
  try {
    const $ = cheerio.load(htmlContent);

    // Process tables before removing other tags to keep structured text
    $('table').each((i, table) => {
      let tableText = '\n[Table Start]\n';
      $(table).find('tr').each((j, row) => {
        let rowText = [];
        $(row).find('th, td').each((k, cell) => {
          rowText.push($(cell).text().replace(/\s+/g, ' ').trim());
        });
        tableText += '| ' + rowText.join(' | ') + ' |\n';
      });
      tableText += '[Table End]\n';
      $(table).replaceWith(tableText);
    });

    // Remove non-content elements
    $('script, style, link, noscript, footer, nav, header, iframe').remove();

    // Extract visible text
    let text = $.text();

    // Replace multiple spaces and newlines with a single space
    text = text.replace(/\s+/g, ' ').trim();

    return text;
  } catch (error) {
    console.error('Error cleaning HTML:', error);
    return '';
  }
}

module.exports = { cleanHtml };
