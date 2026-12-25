// The playable part of students.html. Bundle with: see README ("Student page").
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const EYES = { teal: '#25e6e0', gold: '#ffc233', pink: '#ff5fa8', green: '#6df06a' };

/* ---------- 3D world ---------- */
let world = null;
function makeWorld(host) {
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true });
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = .98;
  host.prepend(gl.domElement);
  gl.domElement.setAttribute('aria-hidden', 'true');
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 60);
  const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
  const sun = new T.DirectionalLight('#fff3d6', 2.6); sun.position.set(-4, 9, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
  scene.add(sun, new T.HemisphereLight('#dffffd', '#0b6a6e', .9));

  const cardTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#cf9f66'; x.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 8) { x.fillStyle = 'rgba(110,68,28,.10)'; x.fillRect(0, y, 256, 3); }
    for (let i = 0; i < 1500; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(90,52,20,.10)' : 'rgba(255,232,190,.14)'; x.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 9, 1); }
    x.strokeStyle = 'rgba(92,54,22,.55)'; x.lineWidth = 5; x.strokeRect(1, 1, 254, 254);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  })();
  const M = (color, o) => new T.MeshStandardMaterial({ color, roughness: .55, ...o });
  const card = M('#ffffff', { map: cardTex, roughness: .92 }), tape = M('#e9d2a4', { roughness: .5 }), dark = M('#1b2a2d', { roughness: .35 }), steel = M('#9aa7a9', { metalness: .8, roughness: .3 }), red = M('#e5482d', { roughness: .3 });
  const white = M('#fbfdfd', { roughness: .16, metalness: .05 }), teal = M('#0e8c8e', { roughness: .25 }), gold = M('#f5b52e', { roughness: .3 });
  const glow = M('#5d696b', { emissive: '#000000', roughness: .25 }), core = glow.clone();
  const mesh = (g, m, p = [0, 0, 0], r = [0, 0, 0]) => { const o = new T.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; return o; };
  const box = (w, h, d, m, p, r) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * .07), m, p, r);
  const pill = (w, h, d, m, p, r) => mesh(new RoundedBoxGeometry(w, h, d, 6, Math.min(w, h, d) * .46), m, p, r);
  const cyl = (a, b, h, m, p, r) => mesh(new T.CylinderGeometry(a, b, h, a > .5 ? 96 : 28), m, p, r);
  const G = (...k) => { const g = new T.Group(); g.add(...k); return g; };
  const FR = [Math.PI / 2, 0, 0];

  // robot: every part exists twice, once in cardboard and once finished
  const part = (a, b) => { const g = G(a, b); b.visible = false; g.userData = { a, b }; return g; };
  const eyesA = [-1, 1].flatMap(s => [cyl(.105, .105, .06, steel, [s * .14, .2, .25], FR), cyl(.07, .07, .075, glow, [s * .14, .2, .255], FR)]);
  const headA = G(box(.62, .44, .5, card, [0, .2, 0]), ...eyesA, box(.26, .05, .02, dark, [0, .05, .255]), cyl(.014, .014, .17, steel, [0, .5, 0]), mesh(new T.SphereGeometry(.05, 20, 14), red, [0, .6, 0]), box(.1, .445, .505, tape, [.22, .201, 0]));
  const headB = G(pill(.72, .56, .6, white, [0, .24, 0]), pill(.56, .36, .2, dark, [0, .23, .235]), ...[-1, 1].flatMap(s => [pill(.12, .15, .05, glow, [s * .13, .24, .33]), cyl(.1, .1, .08, teal, [s * .37, .24, 0], [0, 0, Math.PI / 2]), cyl(.06, .06, .1, glow, [s * .38, .24, 0], [0, 0, Math.PI / 2])]), pill(.16, .02, .02, glow, [0, .13, .335]));
  const head = part(headA, headB); head.position.y = .83;
  const torso = part(G(box(.56, .5, .38, card, [0, .56, 0]), cyl(.1, .1, .03, steel, [0, .58, .195], FR), cyl(.075, .075, .045, core, [0, .58, .195], FR), box(.565, .06, .385, tape, [0, .4, 0])),
    G(pill(.56, .54, .42, white, [0, .56, 0]), cyl(.125, .125, .05, teal, [0, .6, .2], FR), cyl(.085, .085, .07, core, [0, .6, .2], FR), cyl(.14, .14, .1, dark, [0, .82, 0]), pill(.42, .12, .36, teal, [0, .34, 0])));
  const arm = s => { const g = part(G(box(.12, .34, .14, card, [0, -.15, 0]), box(.15, .1, .16, card, [0, -.35, 0]), box(.035, .1, .1, card, [-.05, -.43, 0]), box(.035, .1, .1, card, [.05, -.43, 0])),
    G(mesh(new T.SphereGeometry(.105, 24, 18), teal, [0, 0, 0]), pill(.14, .26, .15, white, [0, -.17, 0]), cyl(.06, .06, .05, glow, [0, -.31, 0]), pill(.17, .18, .18, white, [0, -.4, 0]))); g.position.set(s * .36, .76, 0); return g; };
  const leg = s => { const g = part(G(box(.15, .24, .16, card, [0, -.11, 0]), box(.2, .1, .28, card, [0, -.27, .04])),
    G(cyl(.09, .09, .1, dark, [0, -.02, 0]), pill(.17, .2, .18, white, [0, -.12, 0]), pill(.22, .13, .32, white, [0, -.255, .04]), pill(.225, .04, .325, teal, [0, -.3, .04]))); g.position.set(s * .15, .32, 0); return g; };
  const aL = arm(-1), aR = arm(1), lL = leg(-1), lR = leg(1);
  const body = G(torso, head, aL, aR, lL, lR), bot = G(body); scene.add(bot);

  // board
  const board = new T.Group(), props = new T.Group(); scene.add(board);
  const tA = M('#eefaf9', { roughness: .7 }), tB = M('#7fd6d3', { roughness: .7 }), base = M('#0b5a5f', { roughness: .7 });
  const tg = new RoundedBoxGeometry(.95, .16, .95, 3, .05);
  for (let x = 0; x < 5; x++) for (let z = 0; z < 5; z++) board.add(mesh(tg, (x + z) % 2 ? tA : tB, [x - 2, -.08, z - 2]));
  board.add(mesh(new RoundedBoxGeometry(5.3, .5, 5.3, 4, .2), base, [0, -.42, 0]), props);
  const stand = G(cyl(1.02, 1.02, .14, tA, [0, -.07, 0]), cyl(1.12, 1.08, .2, base, [0, -.21, 0]), mesh(new T.TorusGeometry(1.09, .035, 12, 90), gold, [0, -.11, 0], FR)); scene.add(stand);
  const shade = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: .16 })); shade.rotation.x = -Math.PI / 2; shade.position.y = -.7; shade.receiveShadow = true; scene.add(shade);

  const battery = () => { const g = G(cyl(.17, .17, .34, gold, [0, .3, 0]), cyl(.172, .172, .1, dark, [0, .2, 0]), cyl(.07, .07, .07, steel, [0, .5, 0]), new T.Mesh(new T.TorusGeometry(.32, .03, 10, 40), new T.MeshBasicMaterial({ color: '#f5b52e' }))); g.children[3].rotation.x = Math.PI / 2; g.children[3].position.y = .03; g.userData.spin = 1; return g; };
  const chip = () => { const g = G(box(.28, .28, .07, teal, [0, .38, 0]), box(.14, .14, .09, gold, [0, .38, 0])); g.userData.spin = 1; return g; };
  const crate = (big) => { const s = big ? .78 : .66; return G(box(s, s * .86, s, card, [0, s * .43, 0], [0, Math.random() * .3 - .15, 0]), box(s * .16, s * .87, s * 1.01, tape, [0, s * .43, 0])); };

  const at = (o, [x, z]) => { o.position.x = x - 2; o.position.z = z - 2; return o; };
  let items = [];
  const cv = { p: new T.Vector3(0, 3, 8), t: new T.Vector3(0, .7, 0) }; let want = null, mode = 'near', awake = false, busy = 0;
  const frame = () => {
    board.visible = mode !== 'near'; stand.visible = !board.visible;
    const w = host.clientWidth, h = host.clientHeight, a = w / h, k = Math.tan(T.MathUtils.degToRad(16));
    gl.setSize(w, h, false); cam.aspect = a; cam.updateProjectionMatrix();
    if (mode === 'near') { const d = Math.max(1.3 / k, 1.46 / (k * a)); want = { p: new T.Vector3(.55, .32, 1).normalize().multiplyScalar(d).add(new T.Vector3(0, .5, 0)), t: new T.Vector3(0, .5, 0) }; }
    else { const d = Math.max(3.2 / k, 3.6 / (k * a)); want = { p: new T.Vector3(.36, .84, 1).normalize().multiplyScalar(d), t: new T.Vector3(0, -.12, 0) }; }
  };
  new ResizeObserver(() => { frame(); if (calm) snap(); }).observe(host);
  const snap = () => { cv.p.copy(want.p); cv.t.copy(want.t); };
  const tweens = new Set();
  const tween = (ms, fn) => new Promise(ok => tweens.add({ s: performance.now(), ms: ms, fn, ok }));
  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2, back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
  let seen = true; new IntersectionObserver(e => seen = e[0].isIntersecting).observe(host);
  const v = new T.Vector3(), bubble = $('bubble');
  const loop = now => {
    requestAnimationFrame(loop);
    for (const w of [...tweens]) { const k = Math.min(1, (now - w.s) / w.ms); w.fn(Math.max(0, k)); if (k >= 1) { tweens.delete(w); w.ok(); } }
    if (!seen) return;
    cv.p.lerp(want.p, .07); cv.t.lerp(want.t, .07); cam.position.copy(cv.p); cam.lookAt(cv.t);
    if (!calm) {
      props.children.forEach(o => { if (o.userData.spin) o.rotation.y = now / 900; });
      if (!busy && awake) { body.position.y = Math.abs(Math.sin(now / 420)) * .025; head.rotation.z = Math.sin(now / 900) * .05; }
    }
    if (!bubble.hidden) { v.set(0, 1.5, 0).applyMatrix4(bot.matrixWorld).project(cam); const w = host.clientWidth, h = host.clientHeight, bw = bubble.offsetWidth / 2 + 10; bubble.style.transform = `translate(${Math.min(w - bw, Math.max(bw, (v.x + 1) / 2 * w))}px,${Math.max(bubble.offsetHeight + 12, (1 - v.y) / 2 * h)}px) translate(-50%,-100%)`; }
    gl.render(scene, cam);
  };
  frame(); snap();
  const light = (m, c, i) => { m.color.set(c ? c : '#5d696b'); if (c) m.color.multiplyScalar(.35); m.emissive.set(c || '#000'); m.emissiveIntensity = i || 0; };
  head.rotation.x = .42; aL.rotation.z = -.06; aR.rotation.z = .06;
  const parts = { legs: [lL, lR], torso: [torso, aL, aR], head: [head] };
  const api = {
    view(m) { mode = m; frame(); if (calm) snap(); },
    set(level) {
      props.clear(); items = []; bot.position.set(0, 0, 0); body.position.y = 0; body.rotation.set(0, 0, 0);
      if (!level.map) { bot.rotation.y = .3; api.view('near'); return; }
      const m = level.map; at(bot, m.start); bot.rotation.y = m.face; api.view('board');
      m.boxes.forEach((b, i) => props.add(at(crate(i % 2), b)));
      (m.chips || []).forEach(c => { const o = at(chip(), c); props.add(o); items.push({ c, o }); });
      props.add(at(battery(), m.goal));
    },
    eyes(c) { if (awake) { light(glow, EYES[c], .95); light(core, EYES[c], .95); } },
    async wake(c) {
      busy++; awake = true; const from = head.rotation.x;
      for (const on of [1, 0, 1]) { light(glow, on && EYES[c], .95); light(core, on && EYES[c], .95); await tween(130, () => {}); }
      await tween(420, k => { head.rotation.x = from * (1 - back(k)); }); head.rotation.x = 0; busy--;
    },
    async wave() { busy++; await tween(260, k => { aR.rotation.z = .06 + ease(k) * 2.5; }); await tween(900, k => { aR.rotation.z = 2.56 + Math.sin(k * Math.PI * 6) * .32; }); await tween(260, k => { aR.rotation.z = 2.56 - ease(k) * 2.5; }); busy--; },
    async nod(yes) { busy++; await tween(520, k => { const s = Math.sin(k * Math.PI * 4) * .3; yes ? head.rotation.x = Math.max(0, s) : head.rotation.y = s; }); head.rotation.x = head.rotation.y = 0; busy--; },
    async turn(s) { busy++; const f = bot.rotation.y; await tween(330, k => { bot.rotation.y = f + s * ease(k) * Math.PI / 2; body.position.y = Math.sin(k * Math.PI) * .08; }); busy--; },
    async step(d) { busy++; const x = bot.position.x, z = bot.position.z; await tween(430, k => { const e = ease(k); bot.position.x = x + d[0] * e; bot.position.z = z + d[1] * e; body.position.y = Math.sin(k * Math.PI) * .16; const s = Math.sin(k * Math.PI * 2) * .6; lL.rotation.x = s; lR.rotation.x = aL.rotation.x = -s; aR.rotation.x = s; }); busy--; },
    async bump(d) { busy++; const x = bot.position.x, z = bot.position.z; await tween(420, k => { const e = Math.sin(k * Math.PI) * .22; bot.position.x = x + d[0] * e; bot.position.z = z + d[1] * e; body.rotation.x = -Math.sin(k * Math.PI) * .18; }); body.rotation.x = 0; busy--; },
    grab(c) { const i = items.find(i => i.c + '' === c + ''); if (i) tween(380, k => { i.o.position.y = k * .9; i.o.scale.setScalar(1 - k + .001); }); },
    async cheer() { busy++; await tween(900, k => { body.position.y = Math.abs(Math.sin(k * Math.PI * 2)) * .4; aL.rotation.z = -.06 - Math.sin(k * Math.PI) * 2.5; aR.rotation.z = .06 + Math.sin(k * Math.PI) * 2.5; }); body.position.y = 0; busy--; },
    async upgrade(name) { const ps = parts[name]; if (!ps || ps[0].userData.b.visible) return; busy++; let sw = 0; const r = bot.rotation.y; await tween(900, k => { bot.rotation.y = r + ease(k) * Math.PI * 2; if (k > .5 && !sw) { sw = 1; ps.forEach(p => { p.userData.a.visible = false; p.userData.b.visible = true; }); } const s = k > .5 ? back((k - .5) * 2) : 1 - k * .5; ps.forEach(p => p.scale.setScalar(s)); }); ps.forEach(p => p.scale.setScalar(1)); bot.rotation.y = r; busy--; },
    shot(px) { // a clean picture of the robot for the card
      const s = [board.visible, shade.visible, stand.visible], pr = gl.getPixelRatio(), ps = bot.position.clone(), ry = bot.rotation.y; board.visible = shade.visible = stand.visible = false; bot.position.set(0, 0, 0); bot.rotation.y = .42; body.position.y = 0; head.rotation.z = 0;
      const c2 = new T.PerspectiveCamera(26, 1, .1, 40); c2.position.set(1.1, 1.05, 4.4); c2.lookAt(0, .7, 0); gl.setPixelRatio(1); gl.setSize(px, px, false); gl.render(scene, c2);
      const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(gl.domElement, 0, 0);
      [board.visible, shade.visible, stand.visible] = s; bot.position.copy(ps); bot.rotation.y = ry; gl.setPixelRatio(pr); frame(); return c;
    }
  };
  requestAnimationFrame(loop);
  return api;
}

/* ---------- levels ---------- */
const E = Math.PI / 2;
const LEVELS = [
  { tab: 'Wake it up', goal: 'Name your robot, pick its eye color, then hit Run.', kind: 'vars', skill: 'Variables', up: null,
    hint: 'Tap the name to change it. Tap the color to switch it. Any choice works.',
    win: ['is awake', 'You changed what’s stored in a variable. Games do the same thing to remember your name, your score and your skin.'] },
  { tab: 'Get the battery', goal: 'Walk to the battery without hitting a box.', kind: 'code', max: 10, skill: 'Step-by-step code', up: 'legs',
    map: { start: [0, 3], face: E, goal: [3, 1], boxes: [[4, 3], [1, 2], [2, 1], [0, 1], [2, 4], [4, 0]] },
    hint: 'Go forward 3 times. Turn left. Then go forward 2 more.',
    win: ['got new legs', 'You gave exact steps in the right order. Every app you use runs like that, one line after another.'] },
  { tab: 'Climb with a loop', goal: 'Grab all 3 chips and the battery. You only get 4 lines, so make them repeat.', kind: 'code', loop: true, max: 4, skill: 'Loops', up: 'torso',
    map: { start: [0, 4], face: E, goal: [4, 0], chips: [[1, 3], [2, 2], [3, 1]], boxes: [[3, 4], [4, 3], [0, 2], [1, 1], [2, 0]] },
    hint: 'One stair is: forward, left, forward, right. There are 4 stairs.',
    win: ['got a new body', 'You wrote four moves and the loop did the rest. Coders say it once and let the computer repeat it.'] },
  { tab: 'Spot the scam', goal: 'Your robot got 4 messages. Which ones are safe?', kind: 'scam', skill: 'Scam spotting', up: 'head',
    win: ['is finished', 'You slowed down and checked who was asking, and what for. That’s cybersecurity, and people get paid to do it.'] }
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
const note = (t, bad) => { const n = $('note'); n.textContent = t || ''; n.className = bad ? 'bad' : ''; if (bad) place(); };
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
  if (p.length < lv.max) code.append(line(n++, [sp('add', p.length ? 'add another move' : 'tap a move below to add it')], 'next' + (lv.loop ? ' deep' : '')));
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
const mark = (n, c) => { document.querySelectorAll('#code .ln').forEach(x => x.classList.remove('on', 'stop')); if (n) document.querySelector(`#code .ln[data-n="${n}"]`)?.classList.add(c); };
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
  const lv = LEVELS[L]; done.add(L); tabs();
  await world?.cheer(); if (lv.up) await world?.upgrade(lv.up);
  if (L === 3 && world) { say('Look at me!'); }
  const all = done.size === LEVELS.length, w = $('win'); $('deck').hidden = true; w.hidden = false;
  const who = name.trim() || 'Box';
  $('wh').textContent = all ? `You built ${who}` : L === 3 ? `${who} is safe` : `${who} ${lv.win[0]}`; $('wp').textContent = lv.win[1];
  const next = LEVELS.findIndex((_, i) => !done.has(i)); $('wn').hidden = all; $('wn').textContent = next < 0 ? '' : `Next: ${LEVELS[next].tab}`; $('wn').onclick = () => go(next, 1);
  $('wa').hidden = !all; place(); $('wh').focus({ preventScroll: true }); card();
}
// Keeps the panel in view: under the robot on phones, under the header on wide screens.
function place() {
  const c = document.querySelector('.con').getBoundingClientRect(), small = innerWidth < 900, want = small ? 72 + $('world').offsetHeight : 96;
  if (small ? Math.abs(c.top - want) > 8 : c.top < 80) scrollTo({ top: scrollY + c.top - want, behavior: 'instant' });
}
function tabs() { document.querySelectorAll('#lv button').forEach((b, i) => { b.setAttribute('aria-current', i === L ? 'step' : 'false'); b.classList.toggle('done', done.has(i)); b.querySelector('b').textContent = done.has(i) ? '✓' : i + 1; }); }
function go(i, focus) {
  if (running) return; L = i; const lv = LEVELS[i]; typed = false; tabs(); $('win').hidden = true; $('deck').hidden = false; $('goal').textContent = lv.goal; note(''); say('');
  const isScam = lv.kind === 'scam'; $('scam').hidden = !isScam; $('ide').hidden = isScam; $('pal').hidden = lv.kind !== 'code'; $('mode').hidden = lv.kind !== 'code'; $('redo').hidden = lv.kind !== 'code'; $('mode').textContent = 'Type it myself';
  if (isScam) { scam = right = 0; drawScam(); } else drawCode();
  world?.set(lv); if (i !== 0 && world && !done.has(0) && !go.woke) { go.woke = 1; world.wake(eye); }
  if (focus) { place(); $('goal').focus({ preventScroll: true }); }
}
function drawScam() {
  const m = MSGS[scam]; $('sf').textContent = m.from; $('st').textContent = m.text; $('sn').textContent = `Message ${scam + 1} of ${MSGS.length}`; $('sr').hidden = true; $('sb').hidden = false;
}
async function answer(isScam) {
  if (running) return; const m = MSGS[scam], ok = isScam === !!m.scam; if (ok) right++;
  $('sb').hidden = true; $('sr').hidden = false; $('sr').className = ok ? 'ok' : 'no'; $('srh').textContent = ok ? (m.scam ? 'Yep, that’s a scam.' : 'Right, that one’s fine.') : (m.scam ? 'That one’s a scam.' : 'That one was actually fine.'); $('srp').textContent = m.why;
  $('sx').textContent = scam < MSGS.length - 1 ? 'Next message' : 'Finish'; $('sr').scrollIntoView({ block: 'nearest' }); $('sx').focus({ preventScroll: true }); say(ok ? 'Good eye.' : 'Good to know.', 2200); world?.nod(ok);
}
async function nextMsg() { if (running) return; if (++scam < MSGS.length) { drawScam(); place(); $('sf').focus({ preventScroll: true }); return; } running = true; try { await win(); } finally { running = false; } }

/* ---------- robot card ---------- */
function card() {
  const n = [...done].sort().map(i => LEVELS[i].skill), who = name.trim() || 'Box';
  $('cn').textContent = who; $('cs').replaceChildren(...n.map(s => el('li', '', s))); $('pc').hidden = false;
  if (world) { const s = world.shot(560), c = $('ci'); c.width = c.height = 560; c.getContext('2d').drawImage(s, 0, 0); }
}
async function saveCard() {
  await document.fonts.ready; const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
  x.fillStyle = '#f5b52e'; x.fillRect(0, 0, 1080, 1350); x.fillStyle = '#ffd36b'; x.beginPath(); x.arc(540, 470, 400, 0, 7); x.fill();
  if (world) x.drawImage(world.shot(900), 90, 40, 900, 900);
  x.fillStyle = '#073b40'; x.beginPath(); x.roundRect(60, 890, 960, 400, 48); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = '900 104px Gabarito,sans-serif'; x.fillText(name.trim() || 'Box', 110, 1005, 860);
  x.fillStyle = '#f5b52e'; x.font = '700 38px Figtree,sans-serif'; x.fillText('I woke this robot up with code.', 110, 1066);
  x.fillStyle = '#d7f5f3'; x.font = '600 34px Figtree,sans-serif'; const s = [...done].sort().map(i => LEVELS[i].skill); s.forEach((t, i) => x.fillText('✓ ' + t, 110 + (i % 2) * 430, 1130 + (i >> 1) * 50)); x.fillStyle = '#fff'; x.font = '700 34px Figtree,sans-serif'; x.fillText('Try it: trutech.us/students.html', 110, 1250);
  c.toBlob(b => { const a = el('a'); a.href = URL.createObjectURL(b); a.download = 'my-robot.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
}

/* ---------- wire up ---------- */
try { world = makeWorld($('world')); } catch (e) { console.warn('3D is off:', e.message); $('world').classList.add('flat'); }
LEVELS.forEach((l, i) => { const b = el('button'); b.type = 'button'; b.append(el('b', '', i + 1), sp('', l.tab)); b.onclick = () => go(i, 1); $('lv').append(b); });
CMDS.forEach(c => { const b = el('button'); b.type = 'button'; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[c]}"/></svg>`; b.append(c + '()'); b.onclick = () => { if (running) return; if (typed) { const t = $('type'), pad = t.value && !t.value.endsWith('\n') ? '\n' : ''; t.value += pad + `robot.${c}();\n`; return; } if (prog[L].length >= LEVELS[L].max) { note(`That’s all ${LEVELS[L].max} lines. Remove one to change your plan.`, 1); return; } prog[L].push(c); fresh(); drawCode(); }; $('pal').append(b); });
$('run').onclick = run; $('hint').onclick = () => note(LEVELS[L].hint || '');
$('redo').onclick = () => { if (running) return; prog[L] = []; if (LEVELS[L].loop) count = 1; $('type').value = ''; fresh(); drawCode(); };
$('mode').onclick = () => { if (running) return; typed = !typed; if (typed) $('type').value = source(); $('mode').textContent = typed ? 'Use buttons' : 'Type it myself'; fresh(); drawCode(); if (typed) $('type').focus(); };
$('type').addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') run(); });
$('byes').onclick = () => answer(false); $('bno').onclick = () => answer(true); $('sx').onclick = nextMsg; $('save').onclick = saveCard;
document.querySelectorAll('[data-replay]').forEach(b => b.onclick = () => go(0, 1));
go(0);
