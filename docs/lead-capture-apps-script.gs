/**
 * The Pinnacle Pane — website lead capture (Google Apps Script)
 *
 * Saves every website enquiry to a Google Sheet and emails you a copy.
 * Optional (later): also sends each lead to Meta's Conversions API so your
 * Facebook/Instagram ads learn which visitors become enquiries.
 * Free. Setup steps: see docs/lead-capture-setup.md
 */

// Email address that receives a notification for every new enquiry.
var NOTIFY_EMAIL = 'thepinnaclepane@gmail.com';

// --- Meta Conversions API (leave both '' until you run Meta ads) ---
// Pixel / Dataset ID from Meta Events Manager, and a Conversions API access token
// (Events Manager -> your dataset -> Settings -> Generate access token).
// Keep the token here in the script only — never put it in the website code.
var META_PIXEL_ID = '';
var META_ACCESS_TOKEN = '';
var META_API_VERSION = 'v23.0'; // update if Meta retires this version

var HEADERS = ['Received', 'Name', 'Phone', 'Email', 'Location', 'Product', 'Message',
               'Channel', 'Status', 'Page', 'Referrer', 'UTM source', 'UTM medium',
               'UTM campaign', 'UTM content', 'gclid', 'fbc', 'fbp', 'Event ID', 'Sent to Meta'];

function doPost(e) {
  var p = (e && e.parameter) || {};

  // Spam trap: real visitors never fill the hidden "website" field.
  if (p.website) return ok_();
  if (!p.name || !p.phone) return ok_();

  var metaResult = sendToMeta_(p);

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
    sheet.appendRow([
      new Date(), clean_(p.name), clean_(p.phone), clean_(p.email), clean_(p.location),
      clean_(p.product), clean_(p.message), clean_(p.channel), 'New', clean_(p.page),
      clean_(p.referrer), clean_(p.utm_source), clean_(p.utm_medium), clean_(p.utm_campaign),
      clean_(p.utm_content), clean_(p.gclid), clean_(p.fbc), clean_(p.fbp),
      clean_(p.event_id), metaResult
    ]);
  } finally {
    lock.releaseLock();
  }

  var wa = phoneDigits_(p.phone);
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
      'Sent via: ' + (p.channel === 'callback' ? 'CALL-BACK REQUEST (did not use WhatsApp)' : 'WhatsApp button') + '\n' +
      (p.utm_campaign ? 'Campaign: ' + clean_(p.utm_campaign) + '\n' : '') + '\n' +
      'Reply on WhatsApp: https://wa.me/' + wa + '\n' +
      'Call: tel:+' + wa
  });

  return ok_();
}

// Sends the lead to Meta Conversions API. Name/phone/email are SHA-256 hashed
// before sending, as Meta requires. Returns a short status for the sheet.
function sendToMeta_(p) {
  if (!META_PIXEL_ID || !META_ACCESS_TOKEN) return 'off';
  try {
    var user = { client_user_agent: String(p.user_agent || '') };
    var ph = phoneDigits_(p.phone);
    if (ph) user.ph = [sha256_(ph)];
    if (p.email) user.em = [sha256_(String(p.email).trim().toLowerCase())];
    var first = String(p.name).trim().split(/\s+/)[0].toLowerCase();
    if (first) user.fn = [sha256_(first)];
    user.country = [sha256_('in')];
    if (p.fbc) user.fbc = String(p.fbc);
    if (p.fbp) user.fbp = String(p.fbp);

    var payload = { data: [{
      event_name: 'Lead',
      event_time: Math.floor(Date.now() / 1000),
      event_id: String(p.event_id || ''),     // matches the browser Pixel event -> no double count
      action_source: 'website',
      event_source_url: String(p.page || 'https://thepinnaclepane.com/'),
      user_data: user,
      custom_data: { content_name: String(p.product || ''), content_category: String(p.channel || '') }
    }] };
    var res = UrlFetchApp.fetch(
      'https://graph.facebook.com/' + META_API_VERSION + '/' + META_PIXEL_ID + '/events?access_token=' + encodeURIComponent(META_ACCESS_TOKEN),
      { method: 'post', contentType: 'application/json', payload: JSON.stringify(payload), muteHttpExceptions: true });
    return res.getResponseCode() === 200 ? 'sent' : 'error ' + res.getResponseCode();
  } catch (err) {
    return 'error';
  }
}

function phoneDigits_(v) {
  var d = String(v || '').replace(/\D/g, '');
  if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
  if (d.length === 10) d = '91' + d;
  return d;
}

function sha256_(text) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

// Stops formula injection in the sheet (values starting with = + - @) and trims length.
function clean_(v) {
  v = String(v == null ? '' : v).slice(0, 2000);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function ok_() {
  return ContentService.createTextOutput('ok');
}
