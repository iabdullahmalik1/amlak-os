/**
 * Amlak OS: email sign-in codes for the Amlak app (anyone may open an account) and the
 * Amlak team console (team list only).
 *
 * Deploy: script.google.com > New project > paste this file > Project settings > Script properties:
 *   SECRET   a long random string (signs the session tokens)
 *   TEAM     comma separated emails or @domains allowed into the team console,
 *            for example: @amlakfinance.com,@daoproptech.com
 * Then Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone.
 * Paste the /exec URL into public/config.js as AMLAK_OTP_URL.
 *
 * Calls (GET):
 *   ?action=send&mode=app|team&email=..&name=..   -> { ok, msg }
 *   ?action=verify&mode=app|team&email=..&code=.. -> { ok, msg, email, token, exp }
 *
 * Limits: codes last 10 minutes, 5 attempts per code, 5 codes per email per hour,
 * and MailApp's daily quota (100 a day on a personal Google account, 1,500 on Workspace).
 */
function doGet(e) {
  var p = e.parameter || {};
  var out;
  try {
    if (p.action === 'send') out = send_(String(p.email || '').trim().toLowerCase(), p.mode === 'team' ? 'team' : 'app', String(p.name || ''));
    else if (p.action === 'verify') out = verify_(String(p.email || '').trim().toLowerCase(), p.mode === 'team' ? 'team' : 'app', String(p.code || ''));
    else out = { ok: false, msg: 'Unknown request.' };
  } catch (err) {
    out = { ok: false, msg: 'Something went wrong. Please try again.' };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }
function validEmail_(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e); }
function teamAllowed_(e) {
  return prop_('TEAM').split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(String).some(function (r) {
    return r.charAt(0) === '@' ? e.slice(-r.length) === r : e === r;
  });
}
function hash_(s) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s + prop_('SECRET')));
}

function send_(email, mode, name) {
  if (!validEmail_(email)) return { ok: false, msg: 'Enter a valid email address.' };
  if (mode === 'team' && !teamAllowed_(email)) return { ok: false, msg: 'This email is not on the Amlak team list.' };
  var cache = CacheService.getScriptCache();
  var rateKey = 'r:' + email;
  var sent = Number(cache.get(rateKey) || 0);
  if (sent >= 5) return { ok: false, msg: 'Too many codes requested. Try again in an hour.' };
  var code = String(Math.floor(100000 + Math.random() * 900000));
  cache.put('c:' + mode + ':' + email, JSON.stringify({ h: hash_(code), n: 0 }), 600);
  cache.put(rateKey, String(sent + 1), 3600);
  var subject = mode === 'team' ? 'Your Amlak team sign-in code' : 'Your Amlak code';
  var greet = name ? 'Hello ' + name.split(' ')[0] + ',' : 'Hello,';
  var html =
    '<div style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif;max-width:480px;margin:auto;padding:32px 24px;color:#0b1a14">' +
    '<div style="font-size:20px;font-weight:600;color:#0C653A">Amlak</div>' +
    '<p style="font-size:15px;margin-top:24px">' + greet + '</p>' +
    '<p style="font-size:15px">Your ' + (mode === 'team' ? 'team console ' : '') + 'sign-in code is:</p>' +
    '<div style="font-size:34px;font-weight:700;letter-spacing:8px;margin:16px 0 20px">' + code + '</div>' +
    '<p style="font-size:13px;color:#5b6b64">It expires in 10 minutes. If you did not ask for it, you can ignore this email.</p>' +
    '<p style="font-size:12px;color:#8a9a93;margin-top:28px">Amlak Finance PJSC, Dubai. Powered by DAO Proptech.</p></div>';
  MailApp.sendEmail({ to: email, subject: subject, htmlBody: html, name: 'Amlak' });
  return { ok: true, msg: 'We sent a six-digit code to ' + email + '.' };
}

function verify_(email, mode, code) {
  var cache = CacheService.getScriptCache();
  var key = 'c:' + mode + ':' + email;
  var raw = cache.get(key);
  if (!raw) return { ok: false, msg: 'The code has expired. Request a new one.' };
  var rec = JSON.parse(raw);
  if (rec.n >= 5) { cache.remove(key); return { ok: false, msg: 'Too many attempts. Request a new code.' }; }
  if (hash_(String(code).replace(/\D/g, '')) !== rec.h) {
    rec.n += 1; cache.put(key, JSON.stringify(rec), 600);
    return { ok: false, msg: 'That code is not right. Check the email and try again.' };
  }
  cache.remove(key);
  var exp = Date.now() + (mode === 'team' ? 8 : 720) * 3600 * 1000;
  var token = hash_(email + '|' + mode + '|' + exp);
  return { ok: true, msg: 'Verified.', email: email, token: token, exp: exp };
}
