// The playable part of students.html. Bundle with: see README ("Student page").
import { makeWorld, EYES } from './world.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let world = null;

/* ---------- levels ---------- */
const E = Math.PI / 2;
const LEVELS = [
  { tab: 'Wake it up', goal: 'Name your robot. Pick its eyes. Hit Run.', kind: 'vars', skill: 'Variables', up: null,
    hint: 'Tap the name to change it. Tap the color to switch it. Any choice works.',
    win: ['is awake', 'You just changed a variable. Games use them to remember your name, your score and your skin. The first lights are on.'] },
  { tab: 'Get the battery', goal: 'Walk to the battery. Don’t hit a box.', kind: 'code', max: 10, skill: 'Step-by-step code', up: 'legs',
    map: { start: [0, 3], face: E, goal: [3, 1], boxes: [[4, 3], [1, 2], [2, 1], [0, 1], [2, 4], [4, 0]] },
    hint: 'Go forward 3 times. Turn left. Then go forward 2 more.',
    win: ['got new legs', 'Exact steps, in the right order. Every app you use runs like that. More of the city just woke up.'] },
  { tab: 'Climb with a loop', goal: 'Grab 3 chips and the battery. You get 4 moves, so make them repeat.', kind: 'code', loop: true, max: 4, skill: 'Loops', up: 'torso',
    map: { start: [0, 4], face: E, goal: [4, 0], chips: [[1, 3], [2, 2], [3, 1]], boxes: [[3, 4], [4, 3], [0, 2], [1, 1], [2, 0]] },
    hint: 'One stair is: forward, left, forward, right. There are 4 stairs.',
    win: ['got a new body', 'You wrote four moves and the loop did the rest. Say it once, let the computer repeat it. Here comes the sun.'] },
  { tab: 'Spot the scam', goal: 'Your robot got 4 messages. Which are safe?', kind: 'scam', skill: 'Scam spotting', up: 'head',
    win: ['is finished', 'You checked who was asking, and what for. That’s cybersecurity, and people get paid to do it. The whole city’s up.'] }
];
const MSGS = [
  { from: 'Unknown sender', text: 'FREE GAME COINS! Log in with your password at free-coinz-4u.win in the next 10 minutes or lose them!', scam: 1, why: 'It rushes you, the link looks off, and it wants your password. Real giveaways never need your password.' },
  { from: 'Ms. Dee, your mentor', text: 'Hey! Workshop moved to 5:30 on Friday. Same room. See you there.', scam: 0, why: 'You know her, there’s no link, and she isn’t asking for anything. If you’re ever unsure, ask in person.' },
  { from: 'Easy Money Jobs', text: 'You got the job! $900 a week from home. Just send $50 for your starter kit.', scam: 1, why: 'Real jobs pay you. If you have to pay first, it’s a scam.' },
  { from: 'New number', text: 'It’s me, I got a new phone. Can you send me the 6-digit code you just got?', scam: 1, why: 'That code is the key to your account. Never share one, even with a friend. Call them to check.' }
];
const CMDS = ['forward', 'left', 'right'], ICON = { forward: 'M12 20V5M5 12l7-7 7 7', left: 'M20 19v-4a6 6 0 0 0-6-6H5M10 4 5 9l5 5', right: 'M4 19v-4a6 6 0 0 1 6-6h9M14 4l5 5-5 5' };
let L = 0, running = false, typed = false, done = new Set(), name = 'Box', eye = 'teal', prog = { 1: [], 2: [] }, count = 1, scam = 0, right = 0, tok = 0;

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const sp = (c, x) => el('span', c, x);
const say = (t, ms) => { const b = $('bubble'); b.textContent = t; b.hidden = !t; clearTimeout(say.t); if (ms) say.t = setTimeout(() => b.hidden = true, ms); };
const note = (t, bad) => { const n = $('note'); n.textContent = t || ''; n.className = bad ? 'bad' : ''; };
const line = (n, kids, cls) => { const d = el('div', 'ln' + (cls ? ' ' + cls : '')); d.dataset.n = n; const c = el('div', 'c'); c.append(...kids); d.append(el('i', '', n), c); return d; };
const call = c => [sp('vr', 'robot'), '.', sp('fn', c), '();'];

function drawCode() {
  const lv = LEVELS[L], code = $('code'); code.replaceChildren(); $('type').hidden = true; code.hidden = false;
  if (lv.kind === 'vars') {
    const inp = el('input', 'edit'); inp.value = name; inp.maxLength = 12; inp.size = 8; inp.setAttribute('aria-label', 'Robot name'); inp.autocomplete = 'off'; inp.spellcheck = false;
    inp.oninput = () => { name = inp.value; }; inp.onkeydown = e => { if (e.key === 'Enter') run(); };
    const b = el('button', 'edit sw'); b.type = 'button'; const paint = () => { b.replaceChildren(el('u'), `"${eye}"`); b.firstChild.style.background = EYES[eye]; b.setAttribute('aria-label', `Eye color: ${eye}. Tap to change`); }; paint();
    b.onclick = () => { const k = Object.keys(EYES); eye = k[(k.indexOf(eye) + 1) % k.length]; paint(); world?.eyes(eye); };
    code.append(line(1, [sp('kw', 'let '), sp('vr', 'robot'), ' = ', sp('kw', 'new '), sp('fn', 'Robot'), '();']), line(2, [sp('vr', 'robot'), '.name = "', inp, '";']), line(3, [sp('vr', 'robot'), '.eyes = ', b, ';']), line(4, call('wake')), line(5, call('wave')));
    return;
  }
  if (typed) { code.hidden = true; $('type').hidden = false; return; }
  const p = prog[L]; let n = 1;
  const add = (c, i, cls) => { const x = el('button', 'x', '×'); x.type = 'button'; x.setAttribute('aria-label', `Remove line ${n}, ${c}`); x.onclick = () => { if (running) return; p.splice(i, 1); fresh(); drawCode(); }; const ln = line(n++, call(c), cls); ln.append(x); code.append(ln); };
  if (lv.loop) {
    const step = (t, d, lab) => { const b = el('button', 'st', t); b.type = 'button'; b.setAttribute('aria-label', lab); b.onclick = () => { if (running) return; count = Math.min(6, Math.max(1, count + d)); fresh(); drawCode(); $('code').querySelectorAll('.st')[d > 0 ? 1 : 0].focus(); }; return b; };
    const o = el('output', 'num', count); o.setAttribute('aria-label', `Repeat ${count} times`);
    const c = sp('count'); c.append(step('−', -1, 'Repeat one less time'), o, step('+', 1, 'Repeat one more time')); code.append(line(n++, [sp('kw', 'for'), ' (', sp('kw', 'let'), ' i = 0; i < ', c, '; i++) {']));
  }
  p.forEach((c, i) => add(c, i, lv.loop && 'deep'));
  if (p.length < lv.max) code.append(line(n++, [sp('add', p.length ? 'add another move' : 'tap a move to add it')], 'next' + (lv.loop ? ' deep' : '')));
  if (lv.loop) code.append(line(p.length + 2, ['}']));
}
const source = () => { const p = prog[L], b = p.map(c => (LEVELS[L].loop ? '  ' : '') + `robot.${c}();`); return LEVELS[L].loop ? [`for (let i = 0; i < ${count}; i++) {`, ...b, '}'].join('\n') : b.join('\n'); };

const dist = (a, b) => { const d = [...Array(a.length + 1)].map((_, i) => [i]); for (let j = 0; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); return d[a.length][b.length]; };
// Reads typed code by matching it against the few commands the robot knows. Nothing typed here is ever run as JavaScript.
function parse(src) {
  const root = [], stack = [{ body: root, n: 1 }]; let used = 0, loops = 0;
  const err = (n, m) => { throw { line: n, msg: `Line ${n}: ${m}` }; };
  src.split('\n').forEach((raw, i) => {
    const n = i + 1; let s = raw.replace(/\/\/.*/, '').trim(); if (!s) return;
    for (const bit of s.split(/(?<=\{)|(?=\})|(?<=\})|(?<=\)\s*;)/)) {
      const t = bit.trim(); if (!t || t === ';') continue; let m;
      if (m = t.match(/^for\s*\(\s*let\s+(\w+)\s*=\s*0\s*;\s*\1\s*<\s*(\d+)\s*;\s*\1\s*\+\+\s*\)\s*\{$/)) { const b = { body: [], times: Math.min(20, +m[2]), n }; stack.at(-1).body.push(b); stack.push(b); loops++; }
      else if (/^for\b/.test(t)) err(n, 'a loop looks like this: for (let i = 0; i < 4; i++) {');
      else if (t === '}') { if (stack.length < 2) err(n, 'there’s an extra } here.'); stack.pop(); }
      else if (m = t.match(/^robot\s*\.\s*(\w+)\s*\(\s*\)\s*;?$/)) { if (!CMDS.includes(m[1])) { const g = CMDS.map(c => [dist(m[1].toLowerCase(), c), c]).sort((a, b) => a[0] - b[0])[0]; err(n, g[0] < 3 ? `“${m[1]}” isn’t a move. Did you mean ${g[1]}?` : `the robot knows forward, left and right, not “${m[1]}”.`); } used++; stack.at(-1).body.push({ op: m[1], n }); }
      else if (m = t.match(/^(?:robot\s*\.?\s*)?(\w+)\b/)) err(n, /^robot\s*\.\s*\w+\s*;?$/.test(t) ? 'don’t forget the () at the end.' : `try it like this: robot.${CMDS.find(c => dist(c, m[1].toLowerCase()) < 3) || 'forward'}();`);
      else err(n, 'the robot can’t read this one.');
    }
  });
  if (stack.length > 1) err(stack.at(-1).n, 'this loop needs a } to close it.');
  const out = []; const flat = b => b.forEach(x => { if (out.length > 200) return; if (x.op) out.push(x); else for (let i = 0; i < x.times; i++) flat(x.body); }); flat(root);
  return { ops: out, used, loops };
}
const mark = (n, c) => { document.querySelectorAll('#code .ln').forEach(x => x.classList.remove('on', 'stop')); if (n) { const x = document.querySelector(`#code .ln[data-n="${n}"]`); if (x) { x.classList.add(c); seeLine(x); } } };
const seeLine = x => { const b = $('code'); if (x.offsetTop < b.scrollTop + 8) b.scrollTop = x.offsetTop - 8; else if (x.offsetTop + x.offsetHeight > b.scrollTop + b.clientHeight - 8) b.scrollTop = x.offsetTop + x.offsetHeight - b.clientHeight + 8; };
function fresh() { note(''); mark(); world?.set(LEVELS[L]); say(''); }

async function run() {
  if (running) return; const lv = LEVELS[L], my = ++tok; running = true; $('run').disabled = true; note(''); mark();
  try {
    if (lv.kind === 'vars') { name = name.trim() || 'Box'; drawCode(); mark(4, 'on'); await world?.wake(eye); mark(5, 'on'); say(`Hi! I’m ${name}.`); await world?.wave(); mark(); await win(my); return; }
    let p; try { p = parse(typed ? $('type').value : source()); } catch (e) { if (!e.msg) throw e; note(e.msg, 1); mark(e.line, 'stop'); return; }
    if (!p.ops.length) { note(typed ? 'Type a move first, like robot.forward();' : 'Add a move first. Tap forward() to start.', 1); return; }
    if (lv.loop && p.used > lv.max) { note(`That’s ${p.used} moves written out. Try it with ${lv.max} or fewer inside a loop.`, 1); return; }
    world?.set(lv); 
    const m = lv.map; let [x, z] = m.start, a = m.face; const left = new Set((m.chips || []).map(String));
    for (const o of p.ops) {
      mark(o.n, 'on');
      if (o.op !== 'forward') { const s = o.op === 'left' ? 1 : -1; a += s * E; await world?.turn(s); continue; }
      const d = [Math.round(Math.sin(a)), Math.round(Math.cos(a))], nx = x + d[0], nz = z + d[1], hit = m.boxes.some(b => b[0] === nx && b[1] === nz), off = nx < 0 || nz < 0 || nx > 4 || nz > 4;
      if (hit || off) { await world?.bump(d); mark(o.n, 'stop'); say(hit ? 'Ow. Box.' : 'Whoa, edge!', 2600); note(`Line ${o.n}: ${hit ? 'that move runs into a box' : 'that move goes off the edge'}. Change it and run again.`, 1); return; }
      await world?.step(d); x = nx; z = nz; const k = x + ',' + z; if (left.delete(k)) world?.grab([x, z]);
      if (x === m.goal[0] && z === m.goal[1] && !left.size) { world?.grab(m.goal); mark(); await win(my); return; }
    }
    mark(); await world?.nod(false);
    const away = Math.abs(m.goal[0] - x) + Math.abs(m.goal[1] - z);
    note(away ? `Good moves so far. The battery is ${away} ${away === 1 ? 'square' : 'squares'} away.` : 'You reached the battery, but missed a chip. Take the stairs.', 1); say(away ? 'Almost. Keep going!' : 'Missed a chip!', 2600);
  } finally { running = false; $('run').disabled = false; }
}

async function win() {
  const lv = LEVELS[L]; done.add(L); tabs(); world?.progress(done.size); world?.burst();
  await world?.cheer(); if (lv.up) await world?.upgrade(lv.up);
  if (L === 3 && world) { say('Look at me!'); }
  const all = done.size === LEVELS.length, w = $('win'); $('deck').hidden = true; w.hidden = false;
  const who = name.trim() || 'Box';
  $('wh').textContent = all ? `You built ${who}` : L === 3 ? `${who} is safe` : `${who} ${lv.win[0]}`; $('wp').textContent = lv.win[1];
  const next = LEVELS.findIndex((_, i) => !done.has(i)); $('wn').hidden = all; $('wn').textContent = next < 0 ? '' : `Next: ${LEVELS[next].tab}`; $('wn').onclick = () => go(next, 1);
  $('wa').hidden = !all; $('wh').focus({ preventScroll: true }); card();
}
function tabs() { document.querySelectorAll('#lv button').forEach((b, i) => { b.setAttribute('aria-current', i === L ? 'step' : 'false'); b.classList.toggle('done', done.has(i)); b.querySelector('b').textContent = done.has(i) ? '✓' : i + 1; }); }
function go(i, focus) {
  if (running) return; L = i; const lv = LEVELS[i]; typed = false; tabs(); $('win').hidden = true; $('deck').hidden = false; $('goal').textContent = lv.goal; note(''); say('');
  const isScam = lv.kind === 'scam'; $('scam').hidden = !isScam; $('ide').hidden = isScam; $('pal').hidden = lv.kind !== 'code'; $('mode').hidden = lv.kind !== 'code'; $('redo').hidden = lv.kind !== 'code'; $('mode').textContent = 'Type it myself';
  if (isScam) { scam = right = 0; drawScam(); } else drawCode();
  if (started) world?.set(lv); if (i !== 0 && world && !done.has(0) && !go.woke) { go.woke = 1; world.wake(eye); }
  if (focus) $('goal').focus({ preventScroll: true });
}
function drawScam() {
  const m = MSGS[scam]; $('sf').textContent = m.from; $('st').textContent = m.text; $('sn').textContent = `Message ${scam + 1} of ${MSGS.length}`; $('sr').hidden = true; $('sb').hidden = false;
}
async function answer(isScam) {
  if (running) return; const m = MSGS[scam], ok = isScam === !!m.scam; if (ok) right++;
  $('sb').hidden = true; $('sr').hidden = false; $('sr').className = ok ? 'ok' : 'no'; $('srh').textContent = ok ? (m.scam ? 'Yep, that’s a scam.' : 'Right, that one’s fine.') : (m.scam ? 'That one’s a scam.' : 'That one was actually fine.'); $('srp').textContent = m.why;
  $('sx').textContent = scam < MSGS.length - 1 ? 'Next message' : 'Finish'; $('sr').scrollIntoView({ block: 'nearest' }); $('sx').focus({ preventScroll: true }); say(ok ? 'Good eye.' : 'Good to know.', 2200); world?.nod(ok);
}
async function nextMsg() { if (running) return; if (++scam < MSGS.length) { drawScam(); $('sf').focus({ preventScroll: true }); return; } running = true; try { await win(); } finally { running = false; } }

/* ---------- robot card ---------- */
function card() {
  const n = [...done].sort().map(i => LEVELS[i].skill), who = name.trim() || 'Box';
  $('cn').textContent = who; $('cs').replaceChildren(...n.map(s => el('li', '', s))); $('pc').hidden = false;
  if (world) { const s = world.shot(560), c = $('ci'); c.width = c.height = 560; c.getContext('2d').drawImage(s, 0, 0); }
}
async function saveCard() {
  await document.fonts.ready; const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, '#4a2bd0'); g.addColorStop(.38, '#e0418f'); g.addColorStop(.72, '#ff9a45'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
  const q = x.createLinearGradient(0, 90, 0, 860); q.addColorStop(0, '#ffc93d'); q.addColorStop(1, '#ff4b6e'); x.fillStyle = q; x.beginPath(); x.arc(540, 480, 390, 0, 7); x.fill();
  if (world) x.drawImage(world.shot(900), 90, 50, 900, 900);
  x.fillStyle = '#1c0d45'; x.beginPath(); x.roundRect(60, 890, 960, 400, 48); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = '900 104px Gabarito,sans-serif'; x.fillText(name.trim() || 'Box', 110, 1005, 860);
  x.fillStyle = '#ffb52e'; x.font = '700 38px Figtree,sans-serif'; x.fillText(done.size === 4 ? 'We woke up a whole city with code.' : 'I woke this robot up with code.', 110, 1066);
  x.fillStyle = '#e6dcff'; x.font = '600 34px Figtree,sans-serif'; [...done].sort().map(i => LEVELS[i].skill).forEach((t, i) => x.fillText('✓ ' + t, 110 + (i % 2) * 430, 1130 + (i >> 1) * 50)); x.fillStyle = '#fff'; x.font = '700 34px Figtree,sans-serif'; x.fillText('Try it: trutech.us/students.html', 110, 1250);
  c.toBlob(b => { const a = el('a'); a.href = URL.createObjectURL(b); a.download = 'my-robot.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
}

/* ---------- wire up ---------- */
try { world = makeWorld($('world'), $('bubble'), calm); } catch (e) { console.warn('3D is off:', e.message); document.body.classList.add('flat'); }
let started = false;
function start() { if (started) return; started = true; document.body.classList.add('on'); $('title').inert = true; $('con').inert = false; world?.title(0); go(0, 1); }
$('start').onclick = start; $('con').inert = true;
// scrolling past the game walks the robot through town
const stops = [$('play'), ...document.querySelectorAll('.trip')], join = $('join');
const track = () => { const c = innerHeight / 2, y = stops.map(s => { const b = s.getBoundingClientRect(); return b.top + b.height / 2 - c; }); let t = 0; for (let i = 0; i < y.length - 1; i++) if (y[i] <= 0) t = i + Math.min(1, Math.max(0, -y[i] / (y[i + 1] - y[i]))); world?.tour(t); world?.run(join.getBoundingClientRect().top > 0); if (t > .15 && world && !done.has(0) && !go.woke) { go.woke = 1; world.wake(eye); } document.body.classList.toggle('past', t > .3); document.body.classList.toggle('at', join.getBoundingClientRect().top < 90); };
addEventListener('scroll', track, { passive: true }); addEventListener('resize', track); track();
LEVELS.forEach((l, i) => { const b = el('button'); b.type = 'button'; b.append(el('b', '', i + 1), sp('', l.tab)); b.onclick = () => go(i, 1); $('lv').append(b); });
CMDS.forEach(c => { const b = el('button'); b.type = 'button'; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[c]}"/></svg>`; b.append(c + '()'); b.onclick = () => { if (running) return; if (typed) { const t = $('type'), pad = t.value && !t.value.endsWith('\n') ? '\n' : ''; t.value += pad + `robot.${c}();\n`; return; } if (prog[L].length >= LEVELS[L].max) { note(`That’s all ${LEVELS[L].max} lines. Remove one to change your plan.`, 1); return; } prog[L].push(c); fresh(); drawCode(); const nx = $('code').querySelector('.next') || $('code').lastChild; seeLine(nx); }; $('pal').append(b); });
$('run').onclick = run; $('hint').onclick = () => note(LEVELS[L].hint || '');
$('redo').onclick = () => { if (running) return; prog[L] = []; if (LEVELS[L].loop) count = 1; $('type').value = ''; fresh(); drawCode(); };
$('mode').onclick = () => { if (running) return; typed = !typed; if (typed) $('type').value = source(); $('mode').textContent = typed ? 'Use buttons' : 'Type it myself'; fresh(); drawCode(); if (typed) $('type').focus(); };
$('type').addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') run(); });
$('byes').onclick = () => answer(false); $('bno').onclick = () => answer(true); $('sx').onclick = nextMsg; $('save').onclick = saveCard;
document.querySelectorAll('[data-replay]').forEach(b => b.onclick = () => go(0, 1));
document.querySelectorAll('[data-play]').forEach(a => a.onclick = e => { e.preventDefault(); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); start(); });
tabs(); drawCode();
