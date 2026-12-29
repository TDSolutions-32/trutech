/**
 * @OnlyCurrentDoc
 * TruTech Futures sign-ups. Lives inside the Google Sheet "TruTech Futures Sign-ups"
 * (Extensions > Apps Script) and receives the forms on trutech.us.
 * This file is a copy for safekeeping. After editing the live one: Deploy > Manage deployments > Edit > New version.
 */
const ALERT_TO = 'TDSolutions@trutech.us';
const HELP = ['Sponsor a student', 'Mentor', 'Hire or host an intern', 'Donate equipment or supplies'];
const LEVELS = ['$12 a month per student', '$144 once per student', 'Sponsor a workshop ($1,076)', 'Business: 10 students ($1,440)', 'Not sure yet'];
const AGES = ['12 to 17', '18 to 28'];
const LEARN = ['Coding and web design', 'Cybersecurity', 'Networking and computer repair', 'AI tools', 'Certifications', 'Internships and jobs', 'A mentor'];
const PC = ['Yes', 'No', 'I share one'];
const TABS = {
  Supporters: ['Received', 'Status', 'Name', 'Email', 'Phone', 'Business or organization', 'Wants to', 'Sponsor level', 'Students', 'Skills or roles', 'Message', 'Email updates OK', 'Background check', 'Follow up on', 'Staff notes'],
  Students: ['Received', 'Status', 'Student first name', 'Age group', 'Parent or guardian', 'Contact email', 'Contact phone', 'Interested in', 'Has a computer', 'Anything to know', 'OK to contact', 'Staff notes'],
  Wall: ['Received', 'Status', 'Shown as', 'Note']
};
const STATUS = {
  Supporters: ['New', 'Contacted', 'Confirmed', 'Active', 'Closed'],
  Students: ['New', 'Contacted', 'Enrolled', 'Waitlist', 'Closed'],
  Wall: ['New', 'Approved', 'Hidden']
};

/** Run once: builds and styles the two tabs. Safe to run again; it never touches sign-ups. */
function setup() { Object.keys(TABS).forEach(buildTab); }
function buildTab(name) {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  {
    const heads = TABS[name], sh = book.getSheetByName(name) || book.insertSheet(name);
    sh.getRange(1, 1, 1, heads.length).setValues([heads]).setBackground('#073b40').setFontColor('#ffffff').setFontWeight('bold').setVerticalAlignment('middle');
    sh.setFrozenRows(1); sh.setRowHeight(1, 40); sh.setTabColor({ Students: '#f5b52e', Wall: '#5b34d6' }[name] || '#0e8c8e');
    sh.setColumnWidths(1, heads.length, 170);
    const body = sh.getRange(2, 1, sh.getMaxRows() - 1, heads.length);
    body.setWrap(true).setVerticalAlignment('top');
    sh.getRange('A2:A').setNumberFormat('mmm d, yyyy h:mm am/pm');
    sh.getRange('B2:B').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUS[name], true).build());
    sh.setConditionalFormatRules([SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('New').setBackground('#f5b52e').setBold(true).setRanges([sh.getRange('B2:B')]).build()]);
    if (name === 'Wall') { sh.setColumnWidth(4, 560); sh.getRange('C2:D').setNumberFormat('@'); }
    if (name === 'Supporters') sh.getRange('N2:N').setNumberFormat('mmm d, yyyy').setDataValidation(SpreadsheetApp.newDataValidation().requireDate().build());
  }
  const blank = book.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0) book.deleteSheet(blank);
}

/** Opening the link with ?wall=1 lists the approved notes, newest first. Nothing else in the Sheet can be read. */
function doGet(e) {
  if (e && e.parameter && e.parameter.wall) {
    const cache = CacheService.getScriptCache(), hit = cache.get('wall');
    if (hit) return reply(JSON.parse(hit));
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Wall'), last = sh ? sh.getLastRow() : 0;
    const rows = last > 1 ? sh.getRange(2, 1, last - 1, 4).getDisplayValues() : [];
    const out = { ok: true, notes: rows.filter(r => r[1] === 'Approved' && r[3].trim()).reverse().slice(0, 40).map(r => ({ name: r[2].slice(0, 30) || 'Anonymous', note: r[3].slice(0, 200) })) };
    cache.put('wall', JSON.stringify(out), 60);
    return reply(out);
  }
  return ContentService.createTextOutput('TruTech Futures sign-ups are on.');
}

function doPost(e) {
  try {
    const p = e.parameter, all = k => (e.parameters[k] || []);
    if (p.website) return reply({ ok: true }); // hidden field that only bots fill in
    if (p.form === 'wall') return wallNote(p);
    const kind = p.form === 'student' ? 'Students' : p.form === 'supporter' ? 'Supporters' : null;
    const email = text(p.email, 120);
    if (!kind || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply({ ok: false, why: 'email' });
    const pick = (v, list) => list.includes(v) ? v : '';
    const picks = (k, list) => all(k).filter(v => list.includes(v)).join(', ');
    let row;
    if (kind === 'Supporters') {
      if (!text(p.name, 100)) return reply({ ok: false, why: 'name' });
      const n = Math.min(27, Math.max(0, parseInt(p.students, 10) || 0));
      row = [new Date(), 'New', text(p.name, 100), email, text(p.phone, 30), text(p.org, 120), picks('help', HELP), pick(p.level, LEVELS), n || '', text(p.skills, 500), text(p.message, 1500), p.updates ? 'Yes' : 'No', '', '', ''];
    } else {
      const age = pick(p.age, AGES), adult = text(p.guardian, 100);
      if (!text(p.name, 60) || !age || !p.permission || (age === AGES[0] && !adult)) return reply({ ok: false, why: 'missing' });
      row = [new Date(), 'New', text(p.name, 60), age, adult, email, text(p.phone, 30), picks('learn', LEARN), pick(p.computer, PC), text(p.message, 1000), 'Yes', ''];
    }
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    const cache = CacheService.getScriptCache(), id = 'id' + text(p.id, 60);
    try {
      if (cache.get(id)) return reply({ ok: true }); // same sign-up sent twice
      const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(kind);
      sh.appendRow(row.map(v => typeof v === 'string' && /^[=+\-@\d(]/.test(v) ? "'" + v : v));
      SpreadsheetApp.flush();
      if (p.id) cache.put(id, '1', 21600);
    } finally { lock.releaseLock(); }
    try { alertStaff(kind, row, cache); } catch (err) { console.error('Saved, but the alert email failed: ' + err); }
    return reply({ ok: true });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, why: 'server' });
  }
}

/** A note for the message wall. It stays hidden until staff set its Status to Approved. */
function wallNote(p) {
  const name = text(p.name, 30).replace(/\s+/g, ' ') || 'Anonymous', note = text(p.note, 200).replace(/\s+/g, ' ');
  if (note.length < 2) return reply({ ok: false, why: 'note' });
  if (isPrivate(name + ' ' + note)) return reply({ ok: false, why: 'private' });
  const cache = CacheService.getScriptCache(), id = 'id' + text(p.id, 60);
  const row = [new Date(), 'New', name, note], lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (p.id && cache.get(id)) return reply({ ok: true }); // same note sent twice
    const count = Number(cache.get('notes') || 0);
    if (count >= 60) return reply({ ok: false, why: 'busy' }); // stops a flood of junk
    const book = SpreadsheetApp.getActiveSpreadsheet();
    if (!book.getSheetByName('Wall')) buildTab('Wall');
    book.getSheetByName('Wall').appendRow(row.map(v => typeof v === 'string' && /^[=+\-@\d(]/.test(v) ? "'" + v : v));
    SpreadsheetApp.flush();
    cache.put('notes', String(count + 1), 3600);
    if (p.id) cache.put(id, '1', 21600);
  } finally { lock.releaseLock(); }
  try { alertStaff('Wall', row, cache); } catch (err) { console.error('Saved, but the alert email failed: ' + err); }
  return reply({ ok: true });
}
/** Links, emails and phone numbers don't belong on a public wall. */
function isPrivate(s) { return /https?:|www\.|\S@\S|\b[\w-]+\.(com|net|org|us|io|co|gov|edu|me)\b|(?:\d[\s().-]*){7,}/i.test(s); }

function text(v, max) { return String(v || '').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, max); }
function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function esc(s) { return String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'); }

/** The branded alert. Student details stay in the Sheet and out of email. */
function alertStaff(kind, row, cache) {
  const sent = Number(cache.get('sent') || 0);
  if (sent >= 40) return; // stops a flood of junk from filling the inbox
  cache.put('sent', String(sent + 1), 3600);
  const student = kind === 'Students', wall = kind === 'Wall', heads = TABS[kind];
  const sheet = SpreadsheetApp.getActiveSpreadsheet();
  const link = sheet.getUrl() + '#gid=' + sheet.getSheetByName(kind).getSheetId();
  const lines = student ? [] : heads.map((h, i) => [h, row[i]]).slice(2, 12).filter(x => x[1] !== '');
  const title = wall ? 'A new note for the message wall' : student ? 'A student just signed up' : esc(row[2]) + ' wants to help';
  const intro = wall ? 'It is hidden for now. To show it on trutech.us, open the sheet and change its Status from New to Approved. Set it to Hidden to keep it off.' : student ? 'Their details are in your private sheet. We keep them out of email to protect young people.' : 'This came in from trutech.us. A quick reply today goes a long way.';
  const btn = (href, label, bg, fg) => '<a href="' + esc(href) + '" style="display:inline-block;margin:0 10px 10px 0;padding:14px 26px;border-radius:99px;background:' + bg + ';color:' + fg + ';font-weight:bold;font-size:16px;text-decoration:none">' + label + '</a>';
  const html = '<div style="background:#e8f8f8;padding:28px 12px;font-family:Figtree,Helvetica,Arial,sans-serif;color:#17282b">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:auto;background:#ffffff;border-radius:24px;overflow:hidden">' +
    '<tr><td style="background:#073b40;padding:22px 30px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:#ffffff;border-radius:12px;padding:5px"><img src="https://trutech.us/assets/favicon.png" width="38" height="38" alt="" style="display:block"></td><td style="padding-left:14px;color:#ffffff;font-size:20px;font-weight:bold">TruTech Futures</td></tr></table></td></tr>' +
    '<tr><td style="background:' + (student ? '#f5b52e' : '#30cac9') + ';height:8px;font-size:0;line-height:0">&nbsp;</td></tr>' +
    '<tr><td style="padding:32px 30px 10px"><h1 style="margin:0 0 12px;font-size:30px;line-height:1.15;color:#073b40">' + title + '</h1><p style="margin:0 0 22px;font-size:17px;line-height:1.5">' + intro + '</p>' +
    (lines.length ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:26px">' + lines.map(x => '<tr><td style="padding:12px 14px 12px 0;border-bottom:1px solid #cfe6e6;color:#0b6a6e;font-weight:bold;font-size:15px;vertical-align:top;width:36%">' + esc(x[0]) + '</td><td style="padding:12px 0;border-bottom:1px solid #cfe6e6;font-size:16px;line-height:1.45">' + esc(x[1]).replace(/\n/g, '<br>') + '</td></tr>').join('') + '</table>' : '') +
    (wall ? btn(link, 'Review the note', '#f5b52e', '#1c1503') : student ? btn(link, 'Open the student list', '#f5b52e', '#1c1503') : btn('mailto:' + encodeURIComponent(row[3]) + '?subject=' + encodeURIComponent('Thank you from TruTech Futures'), 'Reply', '#f5b52e', '#1c1503') + btn(link, 'Open the sheet', '#0b6a6e', '#ffffff')) +
    '</td></tr><tr><td style="padding:14px 30px 28px;font-size:13px;line-height:1.5;color:#4b5b5e">TruTech Futures is a fiscally sponsored project of One Step Transitional Home Ministry, Inc., a 501(c)(3) nonprofit.</td></tr></table></div>';
  const plain = (wall ? 'A new note for the message wall. Change its Status to Approved to show it.\n' + row[2] + ': ' + row[3] + '\n' : student ? 'A student just signed up. ' : row[2] + ' wants to help.\n' + lines.map(x => x[0] + ': ' + x[1]).join('\n') + '\n') + '\nOpen the sheet: ' + link;
  const mail = { to: ALERT_TO, name: 'TruTech Futures', subject: wall ? 'New note to approve: message wall' : student ? 'New student sign-up' : 'New supporter: ' + row[2], body: plain, htmlBody: html };
  if (!student && !wall) mail.replyTo = row[3];
  MailApp.sendEmail(mail);
}
