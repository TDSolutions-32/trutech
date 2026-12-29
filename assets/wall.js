// The message wall: shows approved donor notes from the Google Sheet as lit windows. Stays out of sight until there is one.
(() => {
  const spot = document.querySelector('[data-wall]');
  if (!spot) return;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const css = `.wl{position:relative;color:#fff;background:linear-gradient(#1d0d57,#5b34d6 58%,#ff9a4a 125%);padding:clamp(60px,8vw,120px) 0 0;overflow:clip}
.wl .wi{width:min(1180px,100% - 40px);margin-inline:auto;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:40px clamp(30px,6vw,90px);align-items:end}
.wl h2{font-size:clamp(42px,5.6vw,84px)}.wl .wt{padding-bottom:clamp(50px,6vw,90px);align-self:center}
.wl figure{margin:30px 0 26px;background:#ffe9a8;color:#06282d;border-radius:28px;padding:30px;min-height:212px;display:flex;flex-direction:column;justify-content:space-between;gap:18px}
.wl blockquote{margin:0;font:800 clamp(22px,2vw,28px)/1.25 Gabarito,sans-serif;letter-spacing:-.01em;overflow-wrap:anywhere}.wl figcaption{font-weight:700}
.wl .wg{color:inherit;font-weight:700}
.wb{background:#0b4c53;border-radius:20px 20px 0 0;padding:clamp(16px,2.4vw,32px);display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:clamp(8px,1.2vw,16px);box-shadow:0 -16px 0 #073b40,18px 0 0 #06323a}
.wb>*{aspect-ratio:1/1.12;border-radius:7px;background:#06333a;border:0;padding:0}.wb button{background:#ffd98a;cursor:pointer;box-shadow:0 0 18px #ffb52e88;transition:transform .15s}.wb button:hover{transform:scale(1.07)}
.wb button[aria-pressed=true]{background:#fff;box-shadow:0 0 0 5px #ffb52e,0 0 30px #ffb52e}.wl :focus-visible{outline:3px solid #fff;outline-offset:6px}
@media(max-width:860px){.wl .wi{grid-template-columns:minmax(0,1fr);gap:0}.wl .wt{padding-bottom:44px}.wb{margin-right:12px;box-shadow:0 -12px 0 #073b40,12px 0 0 #06323a}.wl figure{padding:24px 22px}}
@media(prefers-reduced-motion:reduce){.wb button{transition:none}}`;
  const show = notes => {
    const sec = el('section', 'wl'), wrap = el('div', 'wi'), side = el('div', 'wt'), fig = el('figure'), q = el('blockquote'), who = el('figcaption'), wall = el('div', 'wb');
    sec.id = 'wall'; sec.setAttribute('aria-labelledby', 'wall-h');
    const h = el('h2', '', 'Every window is someone who believes in them.'); h.id = 'wall-h';
    fig.setAttribute('aria-live', 'polite'); fig.append(q, who);
    const give = el('a', 'wg', 'Give, and leave your own note'); give.href = 'give.html';
    side.append(h, fig); if (!document.getElementById('note')) side.append(give);
    wall.setAttribute('role', 'group'); wall.setAttribute('aria-label', 'Notes from supporters');
    const pick = i => { q.textContent = '“' + notes[i].note + '”'; who.textContent = notes[i].name; [...wall.querySelectorAll('button')].forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === i)); };
    const total = Math.max(30, Math.ceil(notes.length / 6) * 6);
    // Spread the lit windows over the building; 7 shares no factor with 30, 36 or 48 (42 uses 5).
    const step = total % 7 ? 7 : 5, at = {}; notes.forEach((_, i) => { at[(8 + i * step) % total] = i; });
    for (let w = 0; w < total; w++) {
      const i = at[w];
      if (i === undefined) { wall.append(el('span')); continue; }
      const b = el('button'); b.type = 'button'; b.dataset.i = i; b.setAttribute('aria-label', 'Read the note from ' + notes[i].name); b.onclick = () => pick(i); wall.append(b);
    }
    wrap.append(side, wall); sec.append(wrap); spot.replaceWith(el('style', '', css), sec); pick(0);
  };
  fetch(spot.dataset.wall + '?wall=1').then(r => r.json()).then(d => { if (d.ok && d.notes && d.notes.length) show(d.notes.slice(0, 40)); }).catch(() => {});
})();
