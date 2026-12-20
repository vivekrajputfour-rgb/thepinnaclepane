/**
 * The Pinnacle Pane — website lead capture (Google Apps Script)
 *
 * Saves every website enquiry to a Google Sheet and emails you a copy.
 * Free. Setup steps: see docs/lead-capture-setup.md
 */

// Email address that receives a notification for every new enquiry.
var NOTIFY_EMAIL = 'thepinnaclepane@gmail.com';

var HEADERS = ['Received', 'Name', 'Phone', 'Email', 'Location', 'Product',
               'Message', 'Channel', 'Page', 'Referrer', 'UTM', 'Status'];

function doPost(e) {
  var p = (e && e.parameter) || {};

  // Spam trap: real visitors never fill the hidden "website" field.
  if (p.website) return ok_();
  if (!p.name || !p.phone) return ok_();

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
    sheet.appendRow([
      new Date(), clean_(p.name), clean_(p.phone), clean_(p.email), clean_(p.location),
      clean_(p.product), clean_(p.message), clean_(p.channel), clean_(p.page),
      clean_(p.referrer), clean_(p.utm), 'New'
    ]);
  } finally {
    lock.releaseLock();
  }

  var wa = String(p.phone).replace(/\D/g, '');
  if (wa.length === 10) wa = '91' + wa;
  MailApp.sendEmail({
    to: NOTIFY_EMAIL,
    subject: 'New website enquiry: ' + clean_(p.name) + ' (' + clean_(p.product || 'product not set') + ')',
    body:
      'Name: ' + clean_(p.name) + '\n' +
      'Phone: ' + clean_(p.phone) + '\n' +
      'Email: ' + clean_(p.email) + '\n' +
      'Location: ' + clean_(p.location) + '\n' +
      'Product: ' + clean_(p.product) + '\n' +
      'Message: ' + clean_(p.message) + '\n' +
      'Sent via: ' + (p.channel === 'callback' ? 'CALL-BACK REQUEST (did not use WhatsApp)' : 'WhatsApp button') + '\n\n' +
      'Reply on WhatsApp: https://wa.me/' + wa + '\n' +
      'Call: tel:+' + wa
  });

  return ok_();
}

// Stops formula injection in the sheet (values starting with = + - @) and trims length.
function clean_(v) {
  v = String(v == null ? '' : v).slice(0, 2000);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function ok_() {
  return ContentService.createTextOutput('ok');
}
