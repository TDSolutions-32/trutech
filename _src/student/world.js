// The 3D city behind students.html: a painted cardboard town that wakes up as levels are beaten.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import letters from './letters.json';

export const EYES = { teal: '#25e6e0', gold: '#ffc233', pink: '#ff5fa8', green: '#6df06a' };
const STOP = 26, V = (x, y, z) => new T.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = t => t * t * (3 - 2 * t);
const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2, back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function makeWorld(host, bubble, calm) {
  const small = () => innerWidth < 900, forced = new URLSearchParams(location.search).has('hq');
  const gl = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  let ratio = Math.min(devicePixelRatio, small() ? 1.5 : 1.75); gl.setPixelRatio(ratio);
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
  host.prepend(gl.domElement); gl.domElement.setAttribute('aria-hidden', 'true');
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .5, 90); scene.fog = new T.Fog('#3a1382', 13, 46);
  scene.environment = new T.PMREMGenerator(gl).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .35;

  /* sky and sun: uDawn goes from deep night (0) to sunrise (1) */
  const U = { uDawn: { value: 0 }, uLit: { value: [0, 0, 0, 0, 0] } };
  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { ...U, uSun: { value: new T.Vector2(.5, .5) }, uAsp: { value: 1 } }, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `varying vec2 v;uniform float uDawn,uAsp;uniform vec2 uSun;
      vec3 c(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){float y=clamp((v.y-uSun.y)*1.35+.18,0.,1.);
        vec3 n=mix(mix(c(150.,42.,170.),c(72.,26.,150.),smoothstep(0.,.3,y)),c(18.,8.,62.),smoothstep(.25,1.,y));
        vec3 d=mix(mix(c(255.,176.,60.),c(255.,92.,108.),smoothstep(0.,.32,y)),mix(c(190.,58.,190.),c(82.,44.,214.),smoothstep(.55,1.,y)),smoothstep(.25,.62,y));
        vec3 s=mix(n,d,uDawn);vec2 q=(v-uSun)*vec2(uAsp,1.);s+=mix(c(120.,30.,120.),c(255.,150.,60.),uDawn)*.5*exp(-dot(q,q)*5.);
        s+=(h(floor(v*vec2(uAsp,1.)*900.))-.5)*.005;gl_FragColor=vec4(s,1.);
        #include <colorspace_fragment>
      }` })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  const cardTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#f1e4d2'; x.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 8) { x.fillStyle = 'rgba(80,40,30,.10)'; x.fillRect(0, y, 256, 3); } for (let i = 0; i < 1400; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(70,30,20,.09)' : 'rgba(255,255,255,.16)'; x.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 9, 1); }
    x.strokeStyle = 'rgba(70,34,20,.5)'; x.lineWidth = 5; x.strokeRect(1, 1, 254, 254); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const M = (color, o) => new T.MeshStandardMaterial({ color, roughness: .55, ...o }), E = (color, i = 1) => M('#16082e', { emissive: color, emissiveIntensity: i });
  const card = M('#d9a566', { map: cardTex, roughness: .9 }), tape = M('#f3dcae', { roughness: .5 }), dark = M('#1c1238', { roughness: .35 }), steel = M('#a9a4c4', { metalness: .8, roughness: .3 }), red = M('#ff4b3a', { roughness: .3 });
  const white = M('#ece8f6', { roughness: .16, metalness: .05 }), teal = M('#12a6a6', { roughness: .25 }), gold = M('#ffb52e', { roughness: .3, emissive: '#ff8a00', emissiveIntensity: .12 }), pink = M('#ff3f86', { roughness: .35 }), purple = M('#5b34d6', { roughness: .45 }), orange = M('#ff7a35', { roughness: .4 });
  const mesh = (g, m, p = [0, 0, 0], r = [0, 0, 0]) => { const o = new T.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; return o; };
  const box = (w, h, d, m, p, r) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * .07), m, p, r), pill = (w, h, d, m, p, r) => mesh(new RoundedBoxGeometry(w, h, d, 6, Math.min(w, h, d) * .46), m, p, r);
  const cyl = (a, b, h, m, p, r) => mesh(new T.CylinderGeometry(a, b, h, a > .5 ? 72 : 28), m, p, r), G = (...k) => { const g = new T.Group(); g.add(...k); return g; }, FR = [Math.PI / 2, 0, 0];

  /* lights */
  const sun = new T.DirectionalLight('#ffd9a8', 2.2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 }); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
  const rim = new T.DirectionalLight('#ff4fa0', 2.4), hemi = new T.HemisphereLight('#8f7bff', '#4a1470', 1.2); const spot = new T.SpotLight('#ffe2b8', 90, 22, .34, .8, 1.6); scene.add(sun, sun.target, rim, rim.target, hemi, spot, spot.target);

  /* robots: each part exists in cardboard and in its finished form */
  function robot() {
    const glow = M('#5d5570', { emissive: '#000', roughness: .25 }), part = (a, b) => { const g = G(a, b); b.visible = false; g.userData = { a, b }; return g; };
    const headA = G(box(.62, .44, .5, card, [0, .2, 0]), ...[-1, 1].flatMap(s => [cyl(.105, .105, .06, steel, [s * .14, .2, .25], FR), cyl(.07, .07, .075, glow, [s * .14, .2, .255], FR)]), box(.26, .05, .02, dark, [0, .05, .255]), cyl(.014, .014, .17, steel, [0, .5, 0]), mesh(new T.SphereGeometry(.05, 20, 14), red, [0, .6, 0]), box(.1, .445, .505, tape, [.22, .201, 0]));
    const headB = G(pill(.72, .56, .6, white, [0, .24, 0]), pill(.56, .36, .2, dark, [0, .23, .235]), ...[-1, 1].flatMap(s => [pill(.12, .15, .05, glow, [s * .13, .24, .33]), cyl(.1, .1, .08, teal, [s * .37, .24, 0], [0, 0, Math.PI / 2]), cyl(.06, .06, .1, glow, [s * .38, .24, 0], [0, 0, Math.PI / 2])]), pill(.16, .02, .02, glow, [0, .13, .335]));
    const head = part(headA, headB); head.position.y = .83;
    const torso = part(G(box(.56, .5, .38, card, [0, .56, 0]), cyl(.1, .1, .03, steel, [0, .58, .195], FR), cyl(.075, .075, .045, glow, [0, .58, .195], FR), box(.565, .06, .385, tape, [0, .4, 0])), G(pill(.56, .54, .42, white, [0, .56, 0]), cyl(.125, .125, .05, teal, [0, .6, .2], FR), cyl(.085, .085, .07, glow, [0, .6, .2], FR), cyl(.14, .14, .1, dark, [0, .82, 0]), pill(.42, .12, .36, teal, [0, .34, 0])));
    const arm = s => { const g = part(G(box(.12, .34, .14, card, [0, -.15, 0]), box(.15, .1, .16, card, [0, -.35, 0]), box(.035, .1, .1, card, [-.05, -.43, 0]), box(.035, .1, .1, card, [.05, -.43, 0])), G(mesh(new T.SphereGeometry(.105, 24, 18), teal), pill(.14, .26, .15, white, [0, -.17, 0]), cyl(.06, .06, .05, glow, [0, -.31, 0]), pill(.17, .18, .18, white, [0, -.4, 0]))); g.position.set(s * .36, .76, 0); return g; };
    const leg = s => { const g = part(G(box(.15, .24, .16, card, [0, -.11, 0]), box(.2, .1, .28, card, [0, -.27, .04])), G(cyl(.09, .09, .1, dark, [0, -.02, 0]), pill(.17, .2, .18, white, [0, -.12, 0]), pill(.22, .13, .32, white, [0, -.255, .04]), pill(.225, .04, .325, teal, [0, -.3, .04]))); g.position.set(s * .15, .32, 0); return g; };
    const aL = arm(-1), aR = arm(1), lL = leg(-1), lR = leg(1), body = G(torso, head, aL, aR, lL, lR), bot = G(body); aL.rotation.z = -.06; aR.rotation.z = .06;
    const light = (c, i = 1.5) => { glow.color.set(c || '#5d5570'); if (c) glow.color.multiplyScalar(.4); glow.emissive.set(c || '#000'); glow.emissiveIntensity = c ? i : 0; };
    return { bot, body, head, torso, aL, aR, lL, lR, light, parts: { legs: [lL, lR], torso: [torso, aL, aR], head: [head] }, finish() { [head, torso, aL, aR, lL, lR].forEach(p => { p.userData.a.visible = false; p.userData.b.visible = true; }); return this; } };
  }
  const R = robot(), { bot, body, head, aL, aR, lL, lR } = R; scene.add(bot); head.rotation.x = .42; bot.rotation.y = .3;

  /* ground, road and city */
  scene.add(mesh(new T.PlaneGeometry(260, 120), M('#3a1a86', { roughness: .95 }), [50, -.52, 0], [-Math.PI / 2, 0, 0]));
  scene.add(mesh(new T.PlaneGeometry(STOP * 4 + 30, 2.4), M('#28105f', { roughness: .9 }), [STOP * 2 + 2, -.505, 1.5], [-Math.PI / 2, 0, 0]));
  { const n = 70, dash = new T.InstancedMesh(new T.BoxGeometry(.8, .02, .12), E('#ffb52e', .9), n), m = new T.Matrix4(); for (let i = 0; i < n; i++) dash.setMatrixAt(i, m.makeTranslation(3.6 + i * 1.7, -.49, 1.5)); scene.add(dash); }
  const winTex = (cols, rows) => { const c = document.createElement('canvas'), s = 40; c.width = cols * s; c.height = rows * s; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); const p = ['#ffc14d', '#ffc14d', '#ff8a3d', '#ff5fa8', '#45f0e6', '#ffe3a0']; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { if (rnd() < .2) continue; x.fillStyle = p[rnd() * p.length | 0]; x.fillRect(i * s + 10, j * s + 9, s - 20, s - 17); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const paint = ['#7d4bff', '#4c35d8', '#e0418f', '#a04df0', '#2f6be0', '#ff6d3a', '#c93bb4', '#3f2bb0'].map(c => new T.Color(c)), spots = [];
  const put = (x, z, zone, max = 5) => spots.push({ x: x + rnd() * .5 - .25, z: z + rnd() * .5 - .25, zone, h: Math.min(max, 1.4 + rnd() * rnd() * 5.4) });
  for (let x = -15; x <= 13.5; x += 1.75) for (let r = 0; r < 4; r++) put(x + (r % 2) * .8, -4.9 - r * 2.3, Math.min(3, Math.abs(x) / 4 + r * .6 + rnd() - .3 | 0), r < 1 ? 2.5 : r < 2 ? 4 : 7);
  for (let s = -1; s <= 1; s += 2) for (let z = -3; z < 1.5; z += 1.9) for (let r = 0; r < 3; r++) if (s < 0) put(s * (12.2 + r * 2), z, 1 + r, 3);
  for (let x = 15; x < STOP * 4 + 18; x += 1.8) for (let r = 0; r < 3; r++) put(x + (r % 2) * .8, -5.4 - r * 2.4, 4, r < 1 ? 2.6 : r < 2 ? 4.4 : 7);
  const kinds = [[1.25, 1.25, 3, 1.7], [1.45, 1.2, 4, 2.6], [1.2, 1.3, 3, 3.6], [1.5, 1.4, 4, 5]], bag = kinds.map(() => []); spots.forEach(s => bag[s.h < 2.1 ? 0 : s.h < 3.2 ? 1 : s.h < 4.4 ? 2 : 3].push(s));
  kinds.forEach(([w, d, cols, h], k) => {
    const g = new T.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); const n = bag[k].length; if (!n) return; const zone = new Float32Array(n), roof = new T.InstancedMesh(new T.BoxGeometry(w * 1.08, .12, d * .86), M('#ffffff', { map: cardTex, roughness: .9 }), n);
    const side = M('#ffffff', { map: cardTex, roughness: .9, emissive: '#ffffff', emissiveMap: winTex(cols, Math.round(h * 2.1)), emissiveIntensity: 1.5 });
    side.onBeforeCompile = s => { s.uniforms.uLit = U.uLit; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aZone;uniform float uLit[5];varying float vLit;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit=uLit[int(aZone+.5)];'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLit;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=.012+vLit;'); };
    const plain = M('#ffffff', { map: cardTex, roughness: .9 }), inst = new T.InstancedMesh(g, [side, side, plain, plain, side, side], n), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    bag[k].forEach((s, i) => { e.set(0, (rnd() - .5) * .16, (rnd() - .5) * .025); q.setFromEuler(e); m.compose(V(s.x, -.52, s.z), q, V(1, s.h / h, 1)); inst.setMatrixAt(i, m); const c = paint[rnd() * paint.length | 0].clone().multiplyScalar(.75 + rnd() * .35); inst.setColorAt(i, c); m.compose(V(s.x, -.52 + s.h, s.z), q, V(1, 1, 1)); roof.setMatrixAt(i, m); roof.setColorAt(i, c.clone().lerp(new T.Color('#fff'), .25)); zone[i] = s.zone; });
    g.setAttribute('aZone', new T.InstancedBufferAttribute(zone, 1)); inst.receiveShadow = true; scene.add(inst, roof);
  });

  /* paper sun, moon, stars and clouds hanging on strings */
  const disc = new T.Mesh(new T.CircleGeometry(7, 96), new T.ShaderMaterial({ uniforms: U, transparent: true, fog: false, toneMapped: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float uDawn;void main(){vec3 a=mix(vec3(1.,.06,.3),vec3(1.,.22,.06),v.y),b=mix(vec3(1.,.13,.16),vec3(1.,.62,.06),v.y);gl_FragColor=vec4(mix(a,b,uDawn),1.);\n#include <colorspace_fragment>\n}' })); disc.position.set(0, 2, -26); scene.add(disc);
  const hang = [], string = M('#cbb8ff', { roughness: 1 }); const shape = (pts) => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); return s; }, ex = (s, d = .08) => new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 });
  const star = ex(shape([...Array(10)].map((_, i) => { const r = i % 2 ? .13 : .3, a = i / 10 * Math.PI * 2 + Math.PI / 2; return [Math.cos(a) * r, Math.sin(a) * r]; }))), starM = E('#ffc850', 1.1);
  const cs = new T.Shape(); cs.moveTo(-1, 0); cs.bezierCurveTo(-1.5, .1, -1.4, .7, -.9, .6); cs.bezierCurveTo(-.7, 1.2, .1, 1.2, .3, .75); cs.bezierCurveTo(.8, 1.05, 1.3, .7, 1.1, .4); cs.bezierCurveTo(1.6, .3, 1.4, 0, 1, 0); const cloud = ex(cs, .1), cloudM = [M('#cdb6ff', { roughness: .8 }), M('#ff9fc9', { roughness: .8 })];
  const drop = (o, x, y, z) => { const g = G(o, mesh(new T.CylinderGeometry(.008, .008, 9, 5), string, [0, 4.6, 0])); g.position.set(x, y, z); g.userData.a = rnd() * 6; hang.push(g); scene.add(g); return g; };
  for (let x = -9; x < STOP * 4 + 8; x += 2.9) drop(mesh(star, starM), x + rnd(), 3.7 + rnd() * 2, -3.5 - rnd() * 1.5); for (let x = -8; x < STOP * 4 + 8; x += 7.2) { const c = mesh(cloud, cloudM[rnd() * 2 | 0]); c.scale.setScalar(.7 + rnd() * .5); drop(c, x + rnd() * 2, 4 + rnd() * 1.2, -5.2 - rnd()); }

  /* giant letters: WAKE [robot] UP */
  const font = new Font(letters), word = t => { const g = new TextGeometry(t, { font, size: 1, depth: .24, curveSegments: 10, bevelEnabled: true, bevelThickness: .035, bevelSize: .022, bevelSegments: 4 }); g.computeBoundingBox(); return g; };
  const face = M('#fff0d2', { roughness: .5, emissive: '#ffcf9a', emissiveIntensity: .5 }), edge = M('#ff2f7d', { roughness: .4, emissive: '#ff2f7d', emissiveIntensity: .25 });
  const title = [...'WAKE', ...'UP'].map((c, i) => { const g = word(c), o = mesh(g, [face, edge]); o.userData = { i, w: g.boundingBox.max.x - g.boundingBox.min.x, l: g.boundingBox.min.x, h: g.boundingBox.max.y }; scene.add(o); return o; }), T0 = { off: 0, cx: 0, hw: 4, hh: 2, y: 1 };
  function layTitle(port) {
    const cap = port ? 1.42 : 2.15, gap = .055 * cap, A = title.slice(0, 4), B = title.slice(4), W = a => a.reduce((s, o) => s + o.userData.w * cap / o.userData.h + gap, -gap), row = (a, x, y) => a.forEach(o => { const s = cap / o.userData.h; o.scale.set(s, s, s); o.userData.p = [x - o.userData.l * s, y, -.75]; x += o.userData.w * s + gap; });
    if (port) { const w = W(A); row(A, -w / 2 - .3, cap + .02); row(B, -w / 2 - .3, -.48 + .06); const u = W(B); Object.assign(T0, { cx: -.3, hw: w / 2 + .22, hh: 1.75, y: 1.15, bx: -w / 2 - .3 + u + (w - u) / 2 }); }
    else { row(A, -.78 - W(A), -.48); row(B, .78, -.48); Object.assign(T0, { cx: (.78 + W(B) - .78 - W(A)) / 2, hw: (W(A) + W(B) + 1.56) / 2 + .75, hh: 1.75, y: .72, bx: 0 }); }
  }

  /* the board for levels 2 and 3 */
  const board = new T.Group(), props = new T.Group(), tA = M('#f0dfc9', { roughness: .7 }), tB = M('#ffb06b', { roughness: .7 }), tg = new RoundedBoxGeometry(.95, .16, .95, 3, .05);
  for (let x = 0; x < 5; x++) for (let z = 0; z < 5; z++) board.add(mesh(tg, (x + z) % 2 ? tA : tB, [x - 2, -.08, z - 2])); board.add(mesh(new RoundedBoxGeometry(5.3, .4, 5.3, 4, .18), pink, [0, -.36, 0]), props); board.visible = false;
  const stand = G(cyl(1.02, 1.02, .16, tA, [0, -.08, 0]), cyl(1.2, 1.28, .36, purple, [0, -.34, 0]), mesh(new T.TorusGeometry(1.12, .04, 12, 96), E('#ffb52e', 1.3), [0, -.15, 0], FR)); scene.add(board, stand);
  const ring = c => { const o = new T.Mesh(new T.TorusGeometry(.34, .035, 10, 40), E(c, 1.8)); o.rotation.x = Math.PI / 2; o.position.y = .04; return o; };
  const battery = () => { const g = G(cyl(.17, .17, .34, M('#25e6c0', { emissive: '#19c9a8', emissiveIntensity: .7, roughness: .3 }), [0, .3, 0]), cyl(.172, .172, .1, dark, [0, .2, 0]), cyl(.07, .07, .07, steel, [0, .5, 0]), ring('#25e6c0')); g.userData.spin = 1; return g; };
  const chip = () => { const g = G(box(.28, .28, .07, purple, [0, .38, 0]), box(.14, .14, .09, E('#ffc233', 1.2), [0, .38, 0])); g.userData.spin = 1; return g; };
  const crate = b => { const s = b ? .78 : .66; return G(box(s, s * .86, s, card, [0, s * .43, 0], [0, Math.random() * .3 - .15, 0]), box(s * .16, s * .87, s * 1.01, tape, [0, s * .43, 0])); }, at = (o, [x, z]) => { o.position.x = x - 2; o.position.z = z - 2; return o; };

  /* four places on the tour */
  const live = [], place = (i, ...k) => { const g = G(cyl(3.1, 3.2, .3, [purple, pink, orange, teal][i], [0, -.38, -.4]), ...k); g.position.x = STOP * (i + 1); scene.add(g); return g; };
  { // workshop: a big laptop with code running
    const c = document.createElement('canvas'); c.width = 512; c.height = 320; const x = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const pal = ['#ff5fa8', '#45f0e6', '#ffc850', '#ffffff', '#a98bff'], rows = [...Array(9)].map((_, r) => [...Array(2 + (rnd() * 3 | 0))].map(() => [30 + rnd() * 90, pal[rnd() * 5 | 0], r])); let last = -1;
    const draw = k => { if (k === last) return; last = k; x.fillStyle = '#1a0b45'; x.fillRect(0, 0, 512, 320); let n = 0; rows.forEach((r, i) => { let px = 34 + (i % 4 && i % 4 < 3 ? 34 : 0); r.forEach(([w, col]) => { if (n++ < k) { x.fillStyle = col; x.beginPath(); x.roundRect(px, 24 + i * 31, w, 15, 7); x.fill(); } px += w + 12; }); }); t.needsUpdate = true; }; draw(0);
    const scr = G(box(3.3, 2.15, .14, white, [0, 1.07, 0]), mesh(new T.PlaneGeometry(3.04, 1.9), new T.MeshBasicMaterial({ map: t, toneMapped: false }), [0, 1.08, .075])); scr.position.set(0, -.1, -1.15); scr.rotation.x = -.2; const keys = [...Array(27)].map((_, i) => box(.24, .06, .2, [pink, teal, gold, purple][i * 7 % 4], [-1.16 + (i % 9) * .29, .02, -.55 + (i / 9 | 0) * .28]));
    place(0, scr, box(3.3, .16, 1.9, white, [0, -.1, -.2]), ...keys, pill(.8, .02, .4, tape, [0, -.01, .47])).rotation.y = -.16; live.push(now => { draw((now / 130 | 0) % 44); keys.forEach((k, i) => k.position.y = .02 - Math.max(0, Math.sin(now / 130 + i * 5) - .82) * .2); });
  }
  const mentor = robot().finish(); mentor.light('#ffc233'); mentor.bot.scale.setScalar(1.95); mentor.bot.position.set(1, -.22 + .0, -.7); mentor.bot.rotation.y = -.3; place(1, mentor.bot); live.push(now => { mentor.aR.rotation.z = .1; mentor.aL.rotation.z = -2.35 + Math.sin(now / 240) * .22; mentor.head.rotation.z = Math.sin(now / 900) * .07; mentor.body.position.y = Math.abs(Math.sin(now / 520)) * .03; });
  { // grant rocket
    const fire = new T.Mesh(new T.ConeGeometry(.3, 1, 24), new T.MeshBasicMaterial({ color: '#ffb52e', toneMapped: false })); fire.rotation.x = Math.PI; fire.position.y = -.5; const fire2 = new T.Mesh(new T.ConeGeometry(.16, .6, 20), new T.MeshBasicMaterial({ color: '#fff3c4', toneMapped: false })); fire2.rotation.x = Math.PI; fire2.position.set(0, -.3, .1);
    const fin = ex(shape([[0, 0], [.62, -.35], [.62, .1], [0, .85]]), .06), rocket = G(mesh(new T.LatheGeometry([[0, 0], [.42, 0], [.56, .5], [.56, 1.25], [.42, 1.8]].map(p => new T.Vector2(...p)), 48), card), mesh(new T.LatheGeometry([[.42, 1.8], [.24, 2.2], [0, 2.5]].map(p => new T.Vector2(...p)), 48), pink), cyl(.2, .2, .1, gold, [0, 1.2, .54], FR), cyl(.14, .14, .12, E('#25e6e0', 1.3), [0, 1.2, .55], FR), ...[0, 1, 2, 3].map(i => { const f = mesh(fin, gold); f.rotation.y = i * Math.PI / 2 + Math.PI / 4; const w = G(f); f.position.set(Math.cos(f.rotation.y) * .5, .2, -Math.sin(f.rotation.y) * .5); return w; }), fire, fire2);
    const coins = [...Array(9)].map((_, i) => { const c = G(cyl(.19, .19, .05, gold, [0, 0, 0], FR)); c.userData.i = i; return c; }); rocket.position.set(.7, .75, -.7); place(2, rocket, ...coins, box(.95, .7, .7, card, [-1.1, .12, -1]), box(.96, .1, .72, tape, [-1.1, .12, -1]), box(.7, .5, .6, orange, [-1.05, .72, -1.05], [0, .3, 0]));
    live.push(now => { rocket.position.y = .85 + Math.sin(now / 700) * .16; rocket.rotation.set(0, now / 2600, -.12 + Math.sin(now / 900) * .03); fire.scale.set(1, .85 + Math.sin(now / 45) * .2, 1); fire2.scale.y = .9 + Math.sin(now / 37) * .2; coins.forEach(c => { const a = now / 1500 + c.userData.i * .7; c.position.set(.7 + Math.cos(a) * 1.5, .5 + (c.userData.i % 3) * .75 + Math.sin(a * 2) * .12, -.7 + Math.sin(a) * 1.1); c.rotation.y = a * 2; }); });
  }
  { // Fun Friday: DJ booth
    const dj = robot().finish(); dj.light('#ff5fa8'); dj.bot.scale.setScalar(1.35); dj.bot.position.set(.3, .05, -1.5); const plate = s => { const g = G(cyl(.44, .44, .05, dark), cyl(.17, .17, .06, s > 0 ? E('#ffb52e', .9) : E('#25e6e0', .9), [0, .005, 0]), box(.05, .03, .2, white, [.3, .03, 0])); g.position.set(.3 + s * .72, .8, -.55); return g; }, pl = [plate(-1), plate(1)];
    const cone = [], spk = s => { const x = .3 + s * 1.95, g = G(box(.95, 1.9, .8, dark, [x, .72, -1.1])); [[.27, 1.25], [.36, .45]].forEach(([r, y]) => { const c = G(cyl(r, r * .55, .12, pink, [0, 0, 0], FR), cyl(r * .35, r * .35, .1, gold, [0, 0, .05], FR)); c.position.set(x, y, -.67); cone.push(c); g.add(c); }); return g; };
    const beams = ['#ff3f86', '#25e6e0', '#ffb52e', '#8f5bff'].map((c, i) => { const g = new T.ConeGeometry(.75, 6, 32, 1, true); g.translate(0, -3, 0); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .2, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false, fog: false })); m.position.set(-1.8 + i * 1.4, 5, -1.8); return m; }), ball = mesh(new T.IcosahedronGeometry(.42, 2), M('#ffffff', { metalness: 1, roughness: .12, flatShading: true }), [.3, 3.05, -1]);
    const bars = [...Array(12)].map((_, i) => box(.16, .5, .05, E(['#ff3f86', '#ffb52e', '#25e6e0'][i % 3], 1.3), [-.8 + i * .2, .35, -.1])); place(3, box(2.7, 1.05, .9, purple, [.3, .25, -.6]), ...pl, box(.36, .08, .5, white, [.3, .82, -.55]), spk(-1), spk(1), dj.bot, ...beams, ball, ...bars);
    live.push(now => { const b = now / 480 * Math.PI; pl.forEach(p => p.rotation.y = -now / 500); cone.forEach(c => c.scale.setScalar(1 + Math.abs(Math.sin(b)) * .09)); dj.body.position.y = Math.abs(Math.sin(b)) * .09; dj.head.rotation.x = Math.sin(b * 2) * .13 + .1; dj.aL.rotation.set(-1.15, 0, -.1); dj.aR.rotation.set(-1.15 - Math.max(0, Math.sin(b / 4)) * 1.7, 0, .1); beams.forEach((m, i) => { m.rotation.z = Math.sin(now / 900 + i * 1.7) * .5; m.rotation.x = Math.cos(now / 1100 + i) * .25; }); ball.rotation.y = now / 1200; bars.forEach((m, i) => { const s = .35 + Math.abs(Math.sin(now / 190 + i * 1.3) * Math.sin(now / 330 + i)) * 1.1; m.scale.y = s; m.position.y = -.05 + s * .25; }); });
  }

  /* confetti */
  const CN = 170, conf = new T.InstancedMesh(new T.PlaneGeometry(.1, .16), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), CN), cp = []; conf.frustumCulled = false; conf.visible = false; for (let i = 0; i < CN; i++) conf.setColorAt(i, new T.Color(['#ff3f86', '#ffb52e', '#25e6e0', '#8f5bff', '#fff', '#ff7a35'][i % 6])); scene.add(conf);
  const burst = () => { if (calm) return; conf.visible = true; conf.userData.t = 0; for (let i = 0; i < CN; i++) cp[i] = { p: V(bot.position.x + (Math.random() - .5), 1, bot.position.z), v: V((Math.random() - .5) * 7, 4 + Math.random() * 5.5, (Math.random() - .3) * 5), r: Math.random() * 6 }; };

  /* camera */
  const cv = { p: V(-1, 2, 14), t: V(0, 1, 0), ox: 0, oy: 0 }, ptr = { x: 0, y: 0, a: 0, b: 0 }; let want = null, mode = 'title', awake = false, busy = 0, tour = 0, lit = 0, dawn = 0, w = 1, h = 1, titleOn = 1; const gp = { x: 0, z: 0, ry: .3 }, K = Math.tan(T.MathUtils.degToRad(16));
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { ptr.x = e.clientX / innerWidth - .5; ptr.y = e.clientY / innerHeight - .5; } }, { passive: true });
  const fit = (hh, hw, rw, rh) => Math.max(hh / (K * rh), hw / (K * (w / h) * rw)), dir = (x, y, z, d, t) => V(x, y, z).normalize().multiplyScalar(d).add(t);
  function shots() {
    const s = small(), port = w / h < .95, ox = s ? 0 : -.2, oy = s ? .235 : 0, rw = s ? 1 : .56, rh = s ? .47 : .84;
    if (mode === 'title') { const t = V(T0.cx, T0.y, 0); return { p: dir(.06, .07, 1, fit(T0.hh / (port ? .56 : .66), T0.hw, 1, 1), t), t, ox: 0, oy: port ? .07 : -.015 }; }
    if (mode === 'near') { const t = V(0, .62, 0); return { p: dir(.34, .2, 1, fit(s ? 1.32 : 1.18, 1.45, rw, rh), t), t, ox, oy: s ? .2 : 0 }; }
    const t = V(0, -.1, 0); return { p: dir(.36, .84, 1, fit(3.05, 3.65, rw, rh), t), t, ox, oy };
  }
  const stopShot = i => { const s = small(), l = i % 2, t = V(STOP * i, 1.05, -.3); return { p: dir(l ? .3 : -.3, .2, 1, fit(1.95, 2.75, s ? 1 : .56, s ? .44 : .86), t), t, ox: s ? 0 : l ? -.225 : .225, oy: s ? .25 : 0 }; };
  const blend = (a, b, k) => ({ p: a.p.clone().lerp(b.p, k), t: a.t.clone().lerp(b.t, k), ox: mix(a.ox, b.ox, k), oy: mix(a.oy, b.oy, k) });
  function aim() { const i = Math.min(3, Math.floor(tour)), k = smooth(clamp(tour - i)), a = i ? stopShot(i) : shots(), b = stopShot(i + 1); want = tour <= 0 ? shots() : blend(a, b, k); if (tour > 0) { const s = Math.sin(k * Math.PI); want.p.y += s * .9; want.p.z += s * 1.5; } }
  const composer = new EffectComposer(gl, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 })), bloom = new UnrealBloomPass(new T.Vector2(256, 256), .36, .55, 1); composer.addPass(new RenderPass(scene, cam)); composer.addPass(bloom); composer.addPass(new OutputPass());
  const size = () => { w = host.clientWidth; h = host.clientHeight; gl.setPixelRatio(ratio); gl.setSize(w, h, false); composer.setPixelRatio(ratio); composer.setSize(w, h); cam.aspect = w / h; sky.material.uniforms.uAsp.value = w / h; layTitle(w / h < .95); };
  const snap = () => { aim(); cv.p.copy(want.p); cv.t.copy(want.t); cv.ox = want.ox; cv.oy = want.oy; }; new ResizeObserver(() => { size(); if (calm || !frames) snap(); }).observe(host);

  const tweens = new Set(), tween = (ms, fn) => new Promise(ok => tweens.add({ s: performance.now(), ms, fn, ok })); let frames = 0, slow = 0, lastT = 0, on = true, px = 0; const v = V(0, 0, 0), m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), C = c => new T.Color(c), fogN = C('#3a1382'), fogD = C('#ff8468');
  const loop = now => {
    requestAnimationFrame(loop); const dt = Math.min(.05, (now - lastT) / 1000), raw = now - lastT; lastT = now;
    for (const t of [...tweens]) { const k = clamp((now - t.s) / t.ms); t.fn(k); if (k >= 1) { tweens.delete(t); t.ok(); } }
    if (!on || !w) return; frames++;
    // step quality down on slower devices
    if (!forced && frames > 40 && raw < 400) { slow = slow * .95 + (raw > 42 ? 1 : 0) * .05; if (slow > .7) { slow = 0; frames = 0; if (ratio > 1) { ratio = Math.max(1, ratio * .75); size(); } else if (bloom.enabled) bloom.enabled = false; } }
    aim(); const f = calm ? 1 : 1 - Math.exp(-dt * (tour > 0 ? 7 : 3.6)); cv.p.lerp(want.p, f); cv.t.lerp(want.t, f); cv.ox = mix(cv.ox, want.ox, f); cv.oy = mix(cv.oy, want.oy, f);
    ptr.a = mix(ptr.a, calm ? 0 : ptr.x, .05); ptr.b = mix(ptr.b, calm ? 0 : ptr.y, .05); cam.position.copy(cv.p); const far = cv.p.distanceTo(cv.t); cam.position.x += ptr.a * far * .13; cam.position.y = Math.max(.1, cam.position.y - ptr.b * far * .06); cam.setViewOffset(w, h, cv.ox * w, cv.oy * h, w, h); cam.lookAt(cv.t); cam.updateMatrixWorld();
    // the day: levels bring the sunrise, and so does scrolling on
    const day = Math.max(lit / 4, clamp(tour / 3.2)); dawn = mix(dawn, day, calm ? 1 : .03); U.uDawn.value = dawn; for (let i = 0; i < 4; i++) U.uLit.value[i] = mix(U.uLit.value[i], i < lit ? 1 : tour > .4 ? .7 : 0, .05); U.uLit.value[4] = mix(U.uLit.value[4], tour > .25 ? 1 : .15, .05);
    scene.fog.color.copy(fogN).lerp(fogD, dawn); sun.color.set('#a99bff').lerp(C('#ffd2a0'), dawn * .8 + .2); sun.intensity = mix(.6, 2.1, dawn); rim.intensity = mix(2.6, 1.7, dawn); hemi.color.set('#7f6bff').lerp(C('#ffc0d8'), dawn); hemi.groundColor.set('#54188a').lerp(C('#ff7a5c'), dawn); hemi.intensity = mix(.62, 1.15, dawn); scene.environmentIntensity = mix(.12, .4, dawn); rim.intensity *= mix(.75, 1, dawn); spot.intensity = mix(mode === 'title' ? 60 : 42, 6, dawn); spot.position.set(bot.position.x + 1.5, 7, 7); spot.target.position.set(bot.position.x, .4, 0); edge.emissiveIntensity = mix(.45, .25, dawn);
    const fx = cv.t.x; sun.position.set(fx - 4, 8, 7); sun.target.position.set(fx, 0, 0); rim.position.set(fx + 6, 4, -5); rim.target.position.set(fx, .5, 0); disc.position.set(fx + (small() ? .4 : 2.2) + cv.ox * -9, mix(-3.4, 5.2, dawn), -26); v.copy(disc.position).project(cam); sky.material.uniforms.uSun.value.set(clamp((v.x + 1) / 2, -.5, 1.5), clamp((cam.position.y * .0 + .42) + cv.oy, 0, 1));
    title.forEach(o => { const u = o.userData, k = clamp(titleOn * 1.9 - u.i * .15); o.visible = k > .01 && tour < .9; if (u.p) { o.position.set(u.p[0], u.p[1] - (1 - back(k)) * 4.6 * (k < 1 ? 1 : 0), u.p[2]); o.rotation.z = calm ? 0 : Math.sin(now / 1300 + u.i) * .012; } });
    hang.forEach(o => { if (!calm && Math.abs(o.position.x - fx) < 14) o.rotation.z = Math.sin(now / 1500 + o.userData.a) * .035; }); live.forEach((fn, i) => { if (Math.abs(tour - i - 1) < .95) fn(calm ? 1000 : now); });
    if (!calm) props.children.forEach(o => { if (o.userData.spin) o.rotation.y = now / 900; });
    // robot: game pose at the plaza, then it walks the road with you
    const show = mode === 'title'; let bx = gp.x + (show ? T0.bx : 0), bz = gp.z + (show ? .1 : 0), ry = gp.ry, by = show ? -.48 : 0;
    if (tour > 0) { const i = Math.min(3, Math.floor(tour)), k = smooth(clamp(tour - i)), s = [0, -1.75, -1.15, -1.55, -1.95], tx = mix(i ? STOP * i + s[i] : 0, STOP * (i + 1) + s[i + 1], k), e = clamp(tour * 8), dx = tx - px; bx = mix(bx, tx, i ? 1 : Math.max(e * k, k)); bz = mix(bz, 1.35, clamp(tour * 5)); by = mix(by, -.18, clamp(tour * 5)); if (tour > .97 || k > .02) { const mv = Math.abs(dx) > .012; R.walk = mix(R.walk || 0, mv ? 1 : 0, .15); R.face = mix(R.face || .3, mv ? Math.sign(dx) * 1.35 : .35, .1); ry = R.face; const s = Math.sin(tx * 3.2) * .75 * R.walk; lL.rotation.x = s; lR.rotation.x = aL.rotation.x = -s; aR.rotation.x = s; body.position.y = Math.abs(Math.sin(tx * 3.2)) * .09 * R.walk; } px = tx; }
    else if (R.walk) { R.walk = 0; lL.rotation.x = lR.rotation.x = aL.rotation.x = aR.rotation.x = body.position.y = 0; }
    bot.position.set(bx, by, bz); bot.rotation.y = ry; const near = mode !== 'board'; board.visible = !near && tour < .8; stand.visible = mode === 'near' && tour < .8;
    if (!calm && !busy && awake && tour <= 0) { body.position.y = Math.abs(Math.sin(now / 420)) * .025; head.rotation.z = Math.sin(now / 900) * .05; head.rotation.y = mix(head.rotation.y, near ? ptr.x * .9 : 0, .08); }
    if (conf.visible) { conf.userData.t += dt; cp.forEach((c, i) => { c.v.y -= 9 * dt; c.v.multiplyScalar(1 - dt * 1.3); c.p.addScaledVector(c.v, dt); q4.setFromEuler(e3.set(c.r + now / 170, c.r + now / 230, 0)); conf.setMatrixAt(i, m4.compose(c.p, q4, v.set(1, 1, 1))); }); conf.instanceMatrix.needsUpdate = true; if (conf.userData.t > 3) conf.visible = false; }
    if (!bubble.hidden) { bot.updateMatrixWorld(); v.set(0, 1.5, 0).applyMatrix4(bot.matrixWorld).project(cam); const bw = bubble.offsetWidth / 2 + 12; bubble.style.transform = `translate(${clamp((v.x + 1) / 2 * w, bw, w - bw)}px,${Math.max(bubble.offsetHeight + 78, (1 - v.y) / 2 * h)}px) translate(-50%,-100%)`; bubble.style.opacity = tour > .05 ? 0 : 1; }
    composer.render();
  };
  let items = []; size(); snap(); requestAnimationFrame(loop);
  return {
    get ready() { return frames > 2; },
    title(k) { titleOn = k ? 1 : titleOn; if (k) mode = 'title'; else { tween(calm ? 1 : 900, t => { titleOn = 1 - t; }); } },
    progress(n) { lit = n; }, tour(t) { tour = t; }, run(x) { on = x; }, burst,
    set(l) { mode = l.map ? 'board' : 'near'; props.clear(); items = []; gp.x = gp.z = 0; gp.ry = .3; body.rotation.set(0, 0, 0); if (!l.map) return; const m = l.map; gp.x = m.start[0] - 2; gp.z = m.start[1] - 2; gp.ry = m.face; m.boxes.forEach((b, i) => props.add(at(crate(i % 2), b))); (m.chips || []).forEach(c => { const o = at(chip(), c); props.add(o); items.push({ c, o }); }); const g = at(battery(), m.goal); props.add(g); items.push({ c: m.goal, o: g }); },
    eyes(c) { if (awake) R.light(EYES[c]); },
    async wake(c) { busy++; awake = true; const f = head.rotation.x; for (const o of [1, 0, 1]) { R.light(o && EYES[c]); await tween(130, () => {}); } await tween(420, k => { head.rotation.x = f * (1 - back(k)); }); head.rotation.x = 0; busy--; },
    async wave() { busy++; await tween(260, k => { aR.rotation.z = .06 + ease(k) * 2.5; }); await tween(900, k => { aR.rotation.z = 2.56 + Math.sin(k * Math.PI * 6) * .32; }); await tween(260, k => { aR.rotation.z = 2.56 - ease(k) * 2.5; }); busy--; },
    async nod(yes) { busy++; await tween(520, k => { const s = Math.sin(k * Math.PI * 4) * .3; yes ? head.rotation.x = Math.max(0, s) : head.rotation.y = s; }); head.rotation.x = head.rotation.y = 0; busy--; },
    async turn(s) { busy++; const f = gp.ry; await tween(330, k => { gp.ry = f + s * ease(k) * Math.PI / 2; body.position.y = Math.sin(k * Math.PI) * .08; }); busy--; },
    async step(d) { busy++; const x = gp.x, z = gp.z; await tween(430, k => { const e = ease(k); gp.x = x + d[0] * e; gp.z = z + d[1] * e; body.position.y = Math.sin(k * Math.PI) * .16; const s = Math.sin(k * Math.PI * 2) * .6; lL.rotation.x = s; lR.rotation.x = aL.rotation.x = -s; aR.rotation.x = s; }); busy--; },
    async bump(d) { busy++; const x = gp.x, z = gp.z; await tween(420, k => { const e = Math.sin(k * Math.PI) * .22; gp.x = x + d[0] * e; gp.z = z + d[1] * e; body.rotation.x = -Math.sin(k * Math.PI) * .18; }); body.rotation.x = 0; busy--; },
    grab(c) { const i = items.find(i => i.c + '' === c + ''); if (i) tween(420, k => { i.o.position.y = k * 1.1; i.o.scale.setScalar(1 - k + .001); }); },
    async cheer() { busy++; await tween(900, k => { body.position.y = Math.abs(Math.sin(k * Math.PI * 2)) * .4; aL.rotation.z = -.06 - Math.sin(k * Math.PI) * 2.5; aR.rotation.z = .06 + Math.sin(k * Math.PI) * 2.5; }); body.position.y = 0; busy--; },
    async upgrade(n) { const ps = R.parts[n]; if (!ps || ps[0].userData.b.visible) return; busy++; let sw = 0; const r = gp.ry; await tween(900, k => { gp.ry = r + ease(k) * Math.PI * 2; if (k > .5 && !sw) { sw = 1; ps.forEach(p => { p.userData.a.visible = false; p.userData.b.visible = true; }); } const s = k > .5 ? back((k - .5) * 2) : 1 - k * .5; ps.forEach(p => p.scale.setScalar(s)); }); ps.forEach(p => p.scale.setScalar(1)); gp.ry = r; busy--; },
    shot(size2) { // a clean picture of the robot for the card
      const hid = scene.children.filter(o => o !== bot && !o.isLight && !o.isObject3D === false && o.visible), P = bot.position.clone(), ry = bot.rotation.y, fog = scene.fog, sc = sun.color.clone(), si = sun.intensity; hid.forEach(o => { if (o !== sun.target && o !== rim.target && !o.isLight) o.visible = false; }); scene.fog = null;
      bot.position.set(0, 0, 0); bot.rotation.y = .42; body.position.y = 0; head.rotation.set(0, 0, 0); sun.position.set(-4, 8, 7); sun.target.position.set(0, 0, 0); rim.position.set(6, 4, -5); rim.target.position.set(0, .5, 0); sun.color.set('#ffe8cc'); sun.intensity = 2.6; const c2 = new T.PerspectiveCamera(26, 1, .1, 40); c2.position.set(1.1, 1.05, 4.4); c2.lookAt(0, .7, 0);
      const rt = new T.WebGLRenderTarget(size2, size2, { samples: 4, colorSpace: T.SRGBColorSpace }); gl.setRenderTarget(rt); gl.setClearColor(0, 0); gl.clear(); gl.render(scene, c2); const buf = new Uint8Array(size2 * size2 * 4); gl.readRenderTargetPixels(rt, 0, 0, size2, size2, buf); gl.setRenderTarget(null); rt.dispose();
      const c = document.createElement('canvas'); c.width = c.height = size2; const im = new ImageData(size2, size2), g = x => { x /= 255; return 255 * (x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055); }; for (let y = 0; y < size2; y++) for (let x = 0; x < size2; x++) { const a = ((size2 - 1 - y) * size2 + x) * 4, b = (y * size2 + x) * 4; im.data[b] = g(buf[a] * .86); im.data[b + 1] = g(buf[a + 1] * .86); im.data[b + 2] = g(buf[a + 2] * .86); im.data[b + 3] = buf[a + 3]; } c.getContext('2d').putImageData(im, 0, 0);
      hid.forEach(o => o.visible = true); scene.fog = fog; bot.position.copy(P); bot.rotation.y = ry; sun.color.copy(sc); sun.intensity = si; return c;
    }
  };
}
