// The 3D sunrise city behind the homepage. Bundle with: see README ("Homepage city").
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const V = (x, y, z) => new T.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = t => t * t * (3 - 2 * t);
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const WHY = 40, HELP = 80, GOAL = 27;

function city() {
  const host = $('world'), small = () => innerWidth < 900, forced = new URLSearchParams(location.search).has('hq');
  const gl = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); let ratio = Math.min(devicePixelRatio, small() ? 1.5 : 1.75);
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.08; host.prepend(gl.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .5, 90); scene.fog = new T.Fog('#0b5a63', 14, 50);
  scene.environment = new T.PMREMGenerator(gl).fromScene(new RoomEnvironment(), .04).texture;
  const U = { uDawn: { value: 0 }, uAll: { value: 0 }, uCount: { value: 1 } };
  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { ...U, uSun: { value: new T.Vector2(.5, .4) }, uAsp: { value: 1 } }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `varying vec2 v;uniform float uDawn,uAsp;uniform vec2 uSun;vec3 c(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
      void main(){float y=clamp((v.y-.42)*1.5+.15,0.,1.);
        vec3 n=mix(mix(c(104.,70.,214.),c(12.,112.,122.),smoothstep(0.,.32,y)),c(3.,34.,48.),smoothstep(.25,1.,y));
        vec3 d=mix(mix(c(255.,168.,30.),c(255.,205.,104.),smoothstep(0.,.3,y)),mix(c(58.,206.,198.),c(4.,116.,130.),smoothstep(.5,1.,y)),smoothstep(.2,.62,y));
        vec3 s=mix(n,d,uDawn);vec2 q=(v-uSun)*vec2(uAsp,1.);s+=mix(c(60.,40.,150.),c(255.,190.,80.),uDawn)*.4*exp(-dot(q,q)*5.);gl_FragColor=vec4(s,1.);
        #include <colorspace_fragment>
      }` })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const cardTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#f3ece0'; x.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 8) { x.fillStyle = 'rgba(40,40,40,.09)'; x.fillRect(0, y, 256, 3); } for (let i = 0; i < 1400; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(20,40,40,.08)' : 'rgba(255,255,255,.16)'; x.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 9, 1); } x.strokeStyle = 'rgba(10,40,44,.45)'; x.lineWidth = 5; x.strokeRect(1, 1, 254, 254); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const M = (color, o) => new T.MeshStandardMaterial({ color, roughness: .6, ...o }), E = (c, i = 1) => M('#0a2a2e', { emissive: c, emissiveIntensity: i }), mesh = (g, m, p = [0, 0, 0], r = [0, 0, 0]) => { const o = new T.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; return o; };
  const cyl = (a, b, h, m, p, r) => mesh(new T.CylinderGeometry(a, b, h, 80), m, p, r), G = (...k) => { const g = new T.Group(); g.add(...k); return g; }, cream = M('#fff2d8'), gold = M('#ffb52e', { emissive: '#ff8a00', emissiveIntensity: .15 }), purple = M('#5b34d6'), teal = M('#12a6a6');
  const sun = new T.DirectionalLight('#ffe0a8', 2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  const rim = new T.DirectionalLight('#8f5bff', 2), hemi = new T.HemisphereLight('#9ff5ee', '#0b5a63', 1); scene.add(sun, sun.target, rim, rim.target, hemi);
  const ground = M('#0d7378', { roughness: .95 }); scene.add(mesh(new T.PlaneGeometry(260, 140), ground, [40, -.52, 0], [-Math.PI / 2, 0, 0]), mesh(new T.PlaneGeometry(140, 2.2), M('#3b1f9e', { roughness: .9 }), [40, -.505, 3.4], [-Math.PI / 2, 0, 0]));
  { const n = 72, d = new T.InstancedMesh(new T.BoxGeometry(.8, .02, .12), E('#ffb52e', .9), n), m = new T.Matrix4(); for (let i = 0; i < n; i++) d.setMatrixAt(i, m.makeTranslation(-14 + i * 1.7, -.49, 3.4)); scene.add(d); }

  /* buildings: each has a place in line (aOrder) for the sponsor counter, and a random number (aRand) for the sunrise */
  const winTex = (cols, rows) => { const c = document.createElement('canvas'), s = 40; c.width = cols * s; c.height = rows * s; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); const p = ['#ffc14d', '#ffc14d', '#ffd98a', '#ffe9b8', '#b79bff', '#7ff3ea']; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { if (rnd() < .16) continue; x.fillStyle = p[rnd() * p.length | 0]; x.fillRect(i * s + 10, j * s + 9, s - 20, s - 17); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const patch = (m, dim) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, { uAll: U.uAll, uCount: U.uCount }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aOrder,aRand;uniform float uAll,uCount;varying float vLit;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat own=clamp(uCount-aOrder,0.,1.);vLit=aOrder<900.?own:smoothstep(aRand,aRand+.12,uAll);if(aOrder<900.){float b=own-1.;transformed.y*=mix(.2,1.,1.+2.7*b*b*b+1.7*b*b);}'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLit;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance*=${dim}+vLit;`); }; return m; };
  const paint = ['#14a3a3', '#0e8286', '#1fc0bc', '#0b6a76', '#12959f', '#2ad0c6', '#ffb52e', '#6a45e6', '#0f8f94'].map(c => new T.Color(c)), spots = [], put = (x, z, h, order = 999, col = null) => spots.push({ x, z, h, order, col });
  const wild = (x0, x1, rows, z0, near) => { for (let x = x0; x <= x1; x += 1.8) for (let r = 0; r < rows; r++) put(x + (r % 2) * .85 + rnd() * .4, z0 - r * 2.4 - rnd() * .4, Math.min([near, 4, 7, 8][r], 1.4 + rnd() * rnd() * 6)); };
  wild(-16, 24, 4, -4.6, 2.4); wild(26, 60, 3, -8.4, 4); wild(62, 102, 3, -10.6, 4.4);
  for (let i = 0; i < GOAL; i++) { const c = i % 9, r = i / 9 | 0; put(0, 0, 1.7 + rnd() * 2.6 + r * .25, [4, 13, 3, 5, 22, 12, 14, 2, 6, 21, 23, 11, 15, 1, 7, 20, 24, 10, 16, 0, 8, 19, 25, 9, 17, 18, 26].indexOf(i), [0, 1, 6, 2, 7, 5][i * 5 % 6]); const s = spots.at(-1); s.x = HELP + (c - 4) * 1.42; s.z = 1.1 - r * 2.15; }
  const kinds = [[1.2, 1.2, 3, 1.8], [1.3, 1.2, 4, 2.8], [1.2, 1.25, 3, 3.8], [1.4, 1.35, 4, 5.4]], bag = kinds.map(() => []); spots.forEach(s => bag[s.h < 2.2 ? 0 : s.h < 3.3 ? 1 : s.h < 4.6 ? 2 : 3].push(s));
  kinds.forEach(([w, d, cols, h], k) => { const n = bag[k].length, a = new T.BoxGeometry(w, h, d); a.translate(0, h / 2, 0); const b = new T.BoxGeometry(w * 1.09, .13, d * 1.09); b.translate(0, h, 0); const g = mergeGeometries([a, b], true), ord = new Float32Array(n), ran = new Float32Array(n), side = patch(M('#fff', { map: cardTex, roughness: .9, emissive: '#fff', emissiveMap: winTex(cols, Math.round(h * 2.1)), emissiveIntensity: 1.25 }), '.03'), roof = patch(M('#fff', { map: cardTex, roughness: .8, emissive: '#ffb52e', emissiveIntensity: .1 }), '0.'), inst = new T.InstancedMesh(g, [side, roof], n), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    bag[k].forEach((s, i) => { const f = s.order < 900; e.set(0, f ? 0 : (rnd() - .5) * .16, f ? 0 : (rnd() - .5) * .025); q.setFromEuler(e); m.compose(V(s.x, -.52, s.z), q, V(f ? .84 : 1, s.h / h, f ? .84 : 1)); inst.setMatrixAt(i, m); inst.setColorAt(i, paint[s.col ?? rnd() * paint.length | 0].clone().multiplyScalar(.82 + rnd() * .3)); ord[i] = s.order; ran[i] = rnd() * .88; }); g.setAttribute('aOrder', new T.InstancedBufferAttribute(ord, 1)); g.setAttribute('aRand', new T.InstancedBufferAttribute(ran, 1)); inst.receiveShadow = true; inst.castShadow = k < 3; inst.customDepthMaterial = undefined; inst.frustumCulled = false; scene.add(inst); });

  /* Jabari's stage, and the block that sponsors build */
  scene.add(G(cyl(1.75, 1.75, .2, cream, [0, -.1, .8]), cyl(1.98, 2.1, .4, purple, [0, -.38, .8]), mesh(new T.TorusGeometry(1.87, .055, 12, 120), E('#ffb52e', 1.4), [0, -.18, .8], [Math.PI / 2, 0, 0])));
  scene.add(mesh(new RoundedBoxGeometry(13.6, .3, 7.4, 4, .14), purple, [HELP, -.5, -1.05]), mesh(new RoundedBoxGeometry(13.2, .3, 7, 4, .14), cream, [HELP, -.42, -1.05]));
  /* the funding towers: heights are to scale, $19,249 and $12,922 */
  const H1 = 6.2, H2 = H1 * 12922 / 19249, tower = (x, h, c, tex) => { const g = new T.BoxGeometry(2.3, h, 2); g.translate(0, h / 2, 0); const o = G(mesh(g, M(c, { map: cardTex, roughness: .85, emissive: '#fff', emissiveMap: tex, emissiveIntensity: 1 })), mesh(new RoundedBoxGeometry(2.55, .2, 2.25, 3, .04), cream, [0, h, 0])); o.position.set(x, -.5, 0); scene.add(o); return o; };
  const t1 = tower(WHY - 1.75, H1, '#f5a51e', winTex(5, 13)), t2 = tower(WHY + 1.75, H2, '#6a3fe8', winTex(5, 9)), gapG = new T.BoxGeometry(2.3, H1 - H2 - .12, 2), ghost = G(new T.Mesh(gapG, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .13, depthWrite: false })), new T.LineSegments(new T.EdgesGeometry(gapG), new T.LineBasicMaterial({ color: '#ffffff' }))); ghost.position.set(WHY + 1.75, H2 + (H1 - H2) / 2 - .4, 0); scene.add(ghost, cyl(4.6, 4.75, .3, teal, [WHY, -.62, 0]));

  /* paper sun, clouds and birds on strings */
  const disc = new T.Mesh(new T.CircleGeometry(7.6, 96), new T.ShaderMaterial({ uniforms: U, fog: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float uDawn;void main(){gl_FragColor=vec4(mix(mix(vec3(.55,.2,1.),vec3(1.,.55,.12),v.y),mix(vec3(.9,.2,.0),vec3(.95,.4,.01),v.y),uDawn),1.);\n#include <colorspace_fragment>\n}' })); scene.add(disc);
  const cs = new T.Shape(); cs.moveTo(-1, 0); cs.bezierCurveTo(-1.5, .1, -1.4, .7, -.9, .6); cs.bezierCurveTo(-.7, 1.2, .1, 1.2, .3, .75); cs.bezierCurveTo(.8, 1.05, 1.3, .7, 1.1, .4); cs.bezierCurveTo(1.6, .3, 1.4, 0, 1, 0); const cg = new T.ExtrudeGeometry(cs, { depth: .1, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), cm = [M('#ffffff', { roughness: .8 }), M('#cfc0ff', { roughness: .8 }), M('#c9fbf5', { roughness: .8 })], str = M('#eafffb'), hang = [];
  for (let x = -10; x < 98; x += 4.6) { const c = mesh(cg, cm[rnd() * 3 | 0]); c.scale.setScalar(.6 + rnd() * .55); const g = G(c, mesh(new T.CylinderGeometry(.008, .008, 9, 5), str, [0, 4.6, 0])); g.position.set(x + rnd() * 2, 4.3 + rnd() * 1.9, -3.4 - rnd() * 1.5); g.userData.a = rnd() * 6; hang.push(g); scene.add(g); }

  /* camera */
  const K = Math.tan(T.MathUtils.degToRad(16)), cv = { p: V(0, 3, 14), t: V(0, 1, 0), ox: 0, oy: 0 }, ptr = { x: 0, y: 0, a: 0, b: 0 }; let w = 1, h = 1, at = 0, grow = 0, count = 1, rise = 0, on = true, frames = 0, slow = 0, last = 0;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { ptr.x = e.clientX / innerWidth - .5; ptr.y = e.clientY / innerHeight - .5; } }, { passive: true });
  const fit = (hh, hw, rw, rh) => Math.max(hh / (K * rh), hw / (K * (w / h) * rw)), dir = (x, y, z, d, t) => V(x, y, z).normalize().multiplyScalar(d).add(t);
  const shot = i => { const s = small(); if (i === 0) { const t = V(0, 1.5, .8); return { p: dir(.1, .13, 1, fit(s ? 1.95 : 2.02, s ? 1.2 : 1.9, s ? 1 : .5, s ? .375 : .8), t), t, ox: s ? 0 : -.235, oy: s ? -.2 : .0 }; } if (i === 1) { const t = V(WHY, 2.75, 0); return { p: dir(-.42, .16, 1, fit(3.9, 3.9, s ? 1 : .56, s ? .5 : .9), t), t, ox: s ? 0 : -.21, oy: s ? .21 : .02 }; } const t = V(HELP, .75, -1); return { p: dir(-.3, .62, 1, fit(3.6, s ? 5.6 : 6.2, s ? 1 : .52, s ? .36 : .8), t), t, ox: s ? 0 : -.235, oy: s ? .22 : 0 }; };
  const composer = new EffectComposer(gl, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 })), bloom = new UnrealBloomPass(new T.Vector2(256, 256), .3, .55, 1); composer.addPass(new RenderPass(scene, cam)); composer.addPass(bloom); composer.addPass(new OutputPass());
  let want; const aim = () => { const i = Math.min(1, Math.floor(at)), k = smooth(clamp(at - i)), a = shot(i), b = shot(i + 1); want = { p: a.p.lerp(b.p, k), t: a.t.lerp(b.t, k), ox: mix(a.ox, b.ox, k), oy: mix(a.oy, b.oy, k) }; const s = Math.sin(k * Math.PI); want.p.z += s * 5; want.p.y += s * 3; }, snap = () => { aim(); cv.p.copy(want.p); cv.t.copy(want.t); cv.ox = want.ox; cv.oy = want.oy; };
  const size = () => { w = host.clientWidth; h = host.clientHeight; gl.setPixelRatio(ratio); gl.setSize(w, h, false); composer.setPixelRatio(ratio); composer.setSize(w, h); cam.aspect = w / h; sky.material.uniforms.uAsp.value = w / h; };
  const kid = $('kid'), grown = $('grown'), l1 = $('l1'), l2 = $('l2'), l3 = $('l3'), v = V(0, 0, 0), v2 = V(0, 0, 0), C = c => new T.Color(c), fogN = C('#0a4a5c'), fogD = C('#f3b95a'), gN = C('#0a4f5b'), gD = C('#17a09f');
  const scr = (x, y, z, o = v) => { o.set(x, y, z).project(cam); o.x = (o.x + 1) / 2 * w; o.y = (1 - o.y) / 2 * h; return o; }, pin = (e, x, y, z) => { const p = scr(x, y, z); e.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-50%)`; };
  new ResizeObserver(() => { size(); if (calm || !frames) snap(); }).observe(host); let day = 0, all = 0;
  const loop = now => {
    requestAnimationFrame(loop); const raw = now - last, dt = Math.min(.05, raw / 1000); last = now; if (!on || !w) return; frames++;
    if (!forced && frames > 40 && raw < 400) { slow = slow * .95 + (raw > 42 ? .05 : 0); if (slow > .7) { slow = 0; frames = 0; if (ratio > 1) { ratio = Math.max(1, ratio * .75); size(); } else bloom.enabled = false; } }
    aim(); const f = calm ? 1 : 1 - Math.exp(-dt * 6); if (cv.t.distanceTo(want.t) > 36) snap(); cv.p.lerp(want.p, f); cv.t.lerp(want.t, f); cv.ox = mix(cv.ox, want.ox, f); cv.oy = mix(cv.oy, want.oy, f);
    ptr.a = mix(ptr.a, calm ? 0 : ptr.x, .05); ptr.b = mix(ptr.b, calm ? 0 : ptr.y, .05); const far = cv.p.distanceTo(cv.t); cam.position.copy(cv.p); cam.position.x += ptr.a * far * .11; cam.position.y -= ptr.b * far * .05; cam.setViewOffset(w, h, cv.ox * w, cv.oy * h, w, h); cam.lookAt(cv.t); cam.updateMatrixWorld();
    const g = at > .5 ? (at > 1.5 ? .52 + .48 * count / GOAL : .12) : grow; day = mix(day, g, calm ? 1 : .07); all = mix(all, at > .5 ? (at > 1.5 ? .25 : .8) : .12 + grow * .9, calm ? 1 : .08); U.uDawn.value = day; U.uAll.value = all; U.uCount.value = calm ? count : U.uCount.value + clamp(count - U.uCount.value, -dt * 14, dt * 9);
    scene.fog.near = far * 1.08; scene.fog.far = far + 52; scene.fog.color.copy(fogN).lerp(fogD, day); ground.color.copy(gN).lerp(gD, day); sun.color.set('#8fd6ff').lerp(C('#ffe0a0'), clamp(day * 1.3)); sun.intensity = mix(.9, 1.75, day); rim.intensity = mix(2.6, 1.3, day); hemi.color.set('#58c8d6').lerp(C('#fff3d6'), day); hemi.groundColor.set('#0a3f55').lerp(C('#ffb95c'), day); hemi.intensity = mix(.75, .85, day); scene.environmentIntensity = mix(.16, .24, day);
    const fx = cv.t.x; sun.position.set(fx - 5, 9, 8); sun.target.position.set(fx, 0, 0); rim.position.set(fx + 7, 5, -6); rim.target.position.set(fx, .5, 0); disc.position.set(fx + (small() ? .5 : 1), mix(-2.5, 6.4, day), -27); v.copy(disc.position).project(cam); sky.material.uniforms.uSun.value.set(clamp((v.x + 1) / 2, -.5, 1.5), clamp((v.y + 1) / 2, 0, 1.2));
    hang.forEach(o => { if (!calm && Math.abs(o.position.x - fx) < 15) o.rotation.z = Math.sin(now / 1600 + o.userData.a) * .035; });
    rise = mix(rise, at > .55 && at < 1.6 ? 1 : 0, calm ? 1 : .05); t1.scale.y = Math.max(.02, rise); t2.scale.y = Math.max(.02, rise); ghost.visible = rise > .97; l3.style.opacity = ghost.visible ? 1 : 0;
    // Jabari is a flat picture that stands on the 3D stage
    if (at < .9) { const s = small(), hh = 3.05, foot = scr(0, .0, .95).clone(), top = scr(0, hh, .95, v2), px = foot.y - top.y; [[kid, .74 + grow * .3], [grown, .74 + grow * .26]].forEach(([e, k]) => { e.style.height = px + 'px'; e.style.transform = `translate(${foot.x}px,${foot.y - px + px * .012}px) translateX(-50%) scale(${s ? k * .84 : k})`; }); }
    if (at > .4 && at < 1.6) { pin(l1, WHY - 1.75, H1 * rise * .5 - .5, 1.02); pin(l2, WHY + 1.75, H2 * rise * .5 - .5, 1.02); pin(l3, WHY + 1.75, H2 + (H1 - H2) / 2 - .4, 1.02); }
    composer.render();
  };
  size(); snap(); requestAnimationFrame(loop);
  return { at(x) { at = x; }, grow(x) { grow = x; }, count(x) { count = x; }, run(x) { on = x; } };
}

let c = null; try { c = city(); document.body.classList.add('live'); } catch (e) { console.warn('3D is off:', e.message); document.body.classList.add('flat'); }
if (c) {
  const age = $('age'), views = [$('top'), $('why'), $('help')], hide = [$('programs'), $('community')];
  const track = () => { const m = innerHeight / 2, y = views.map(s => { const b = s.getBoundingClientRect(); return b.height > innerHeight * 1.2 && s.id === 'help' ? Math.min(0, Math.max(b.top, -1)) || b.top : b.top + b.height / 2 - m; }); let t = 0; for (let i = 0; i < 2; i++) if (y[i] <= 0) t = i + clamp(-y[i] / (y[i + 1] - y[i] || 1)); c.at(t); const p = hide[0].getBoundingClientRect(); c.run(!(p.top <= 0 && p.bottom >= innerHeight) && hide[1].getBoundingClientRect().top > 0); document.body.classList.toggle('why-on', t > .55 && t < 1.45); };
  addEventListener('scroll', track, { passive: true }); addEventListener('resize', track); track();
  const g = () => c.grow(age.value / 100); age.addEventListener('input', g); g(); addEventListener('students', e => c.count(e.detail)); c.count(+$('n').textContent);
}
