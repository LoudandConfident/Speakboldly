// Decorates the existing client delivery without changing sender, recipient, or attachments.
function sbApplyNewYearClientEmail_(message, now = new Date()) {
 const to = String(message.to || '').trim().toLowerCase();
 if (!/^[^\s<>,;@]+@[^\s<>,;@]+\.[^\s<>,;@]+$/.test(to) || to.endsWith('@speakboldly.space')) return message;
 const day = Utilities.formatDate(now, 'Africa/Cairo', 'MM-dd');
 if (day !== '12-31' && (day < '01-01' || day > '01-14')) return message;
 const properties = PropertiesService.getScriptProperties();
 const sheetId = properties.getProperty('CLIENT_SHEET_ID');
 if (!sheetId) return message;
 const sheet = SpreadsheetApp.openById(sheetId).getSheetByName('Clients');
 if (!sheet || sheet.getLastRow() < 2) return message;
 const rows = sheet.getRange(2, 2, sheet.getLastRow() - 1, 2).getValues();
 const clients = rows.filter(row => String(row[1] || '').trim().replace(/^'/, '').toLowerCase() === to);
 if (clients.length !== 1) return message;
 const name = String(clients[0][0] || '').replace(/^'/, '').replace(/\s+/g, ' ').trim();
 if (!name) return message;

 const greeting = 'Happy New Year, ' + name + '!';
 const body = String(message.body || '');
 const escape = value => value.replace(/[&<>"']/g, character => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
 })[character]);
 const nameForms = [...new Set([name, name.split(' ')[0]])];
 const salutation = encode => {
  const names = nameForms.map(value => encode(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  return new RegExp('^(?:Hi|Hello|Dear|Welcome,?|Happy New Year,)\\s+(?:' + names + ')[!,](?=\\s|<|$)', 'i');
 };
 const remaining = body.replace(salutation(value => value), '').trimStart();
 const next = {...message, body: greeting + (remaining ? '\n\n' + remaining : '')};
 if (typeof message.htmlBody !== 'string' || !message.htmlBody) return next;

 const safeGreeting = escape(greeting);
 let html = message.htmlBody.replace(/https:\/\/speakboldly\.space\/images\/sb-christmas-logo-[\d]+\.(?:webp|png)(?:\?[^"'\s<>]*)?/gi,
  'https://speakboldly.space/document-templates/sb-policy-logo.png');
 // The first paragraph is the greeting or body lead in the existing branded templates.
 const paragraph = /(<p\b[^>]*>)([\s\S]*?)(<\/p>)/i;
 if (paragraph.test(html)) {
  html = html.replace(paragraph, (whole, open, copy, close) => {
   const leading = salutation(escape);
   if (leading.test(copy.trim())) return open + copy.trim().replace(leading, () => safeGreeting) + close;
   return '<p style="margin:0 0 18px;line-height:1.6">' + safeGreeting + '</p>' + whole;
  });
 } else {
  const line = '<p>' + safeGreeting + '</p>';
  html = /<body\b[^>]*>/i.test(html) ? html.replace(/<body\b[^>]*>/i, tag => tag + line) : line + html;
 }
 next.htmlBody = html;
 return next;
}
