import { Lens } from './lens.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TAU = Math.PI * 2, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, sm = t => t * t * (3 - 2 * t);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, TURNS = 26, img = n => `img/${n}.webp`, phone = () => innerWidth <= 820;

// ---------- photos under glass
const AR = 1.5, place = (h, cx, cy, ix, iy) => { const w = h * AR; return [cx - w * ix, cy - h * iy, w, h]; };
const cover = (W, H, ix, iy) => { const w = Math.max(W, H * AR), h = w / AR; return [cl(W / 2 - w * ix, W - w, 0), cl(H / 2 - h * iy, H - h, 0), w, h]; };
const make = async (sel, o) => { const c = $(sel); try { const l = await Lens(c, o); l.c = c; return l; } catch (e) { console.warn(e.message); const i = new Image(); i.src = Object.values(o.imgs)[0]; i.alt = c.getAttribute('aria-label'); i.style.cssText = getComputedStyle(c).position == 'absolute' ? 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover' : 'width:100%;object-fit:cover'; c.replaceWith(i); return null; } };
const hero = await make('#c-hero', { imgs: { watch: img('watch'), open: img('open') }, inside: 'open', zoom: 1.22, soft: 1, fit: (W, H) => phone() ? place(W * 1.42, W * .5, H * .33, .5, .46) : place(Math.min(H * 1.24, W * .72), W * .69, H * .5, .5, .46) });
const heat = await make('#c-heat', { imgs: { screws: img('screws') }, zoom: 2.3, fit: (W, H) => phone() ? place(H * 1.15, W * .5, H * .46, .52, .4) : cover(W, H, .5, .46) });
const parts = await make('#c-parts', { imgs: { parts: img('parts') }, zoom: 2.1, fit: (W, H) => cover(W, H, .5, .5) });
const dial = await make('#c-dial', { imgs: { watch: img('watch'), cornflower: img('cornflower'), oxblood: img('oxblood'), moss: img('moss') }, soft: 1, fit: (W, H) => phone() ? place(W * 1.42, W * .5, H * .5, .5, .46) : place(Math.min(H * 1.16, W * .74), W * .3, H * .5, .5, .46) });
const all = [hero, heat, parts, dial].filter(Boolean);

// a loupe follows the pointer, wanders when left alone, and can be carried by finger or arrow keys
function carry(l, R, path) {
  if (!l) return; l.held = 0; l.tx = null; l.path = path; l.size0 = R; const c = l.c;
  const pos = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  addEventListener('pointermove', e => { if (e.pointerType == 'touch') return; const b = c.getBoundingClientRect(), [x, y] = pos(e), over = x > 0 && y > 0 && x < b.width && y < b.height && !e.target.closest('header,#crown,a'); if (over) { l.tx = [x, y]; l.held = performance.now() + 2600; } });
  let d = null; c.addEventListener('touchstart', e => { const t = e.touches[0], p = pos(t); if (Math.hypot(p[0] - l.x, p[1] - l.y) < l.R * 1.15) { d = [l.x - p[0], l.y - p[1]]; e.preventDefault(); } }, { passive: false });
  c.addEventListener('touchmove', e => { if (!d) return; e.preventDefault(); const p = pos(e.touches[0]); l.tx = [p[0] + d[0], p[1] + d[1]]; l.held = performance.now() + 4000; }, { passive: false }); c.addEventListener('touchend', () => d = null);
  c.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k) return; e.preventDefault(); l.tx = [cl((l.tx || [l.x])[0] + k[0] * 36, 0, l.w), cl((l.tx || [0, l.y])[1] + k[1] * 36, 0, l.h)]; l.held = performance.now() + 9000; });
}
const onPhoto = (l, u, v) => [l.rect[0] + l.rect[2] * u, l.rect[1] + l.rect[3] * v];
carry(hero, l => phone() ? l.w * .25 : l.h * .215, (l, t) => onPhoto(l, .5 + Math.cos(t * .42) * .085, .47 + Math.sin(t * .63) * .13));
carry(parts, l => phone() ? l.w * .27 : l.w * .125, (l, t) => onPhoto(l, .5 + Math.sin(t * .23) * (phone() ? .16 : .34), .47 + Math.sin(t * .37 + 1) * .27));
const loupe = (l, t, dt, now) => {
  const R = l.size0(l), free = now > l.held; let [x, y] = free || !l.tx ? l.path(l, calm ? 1.2 : t) : l.tx; if (l.x == 0) { l.x = x; l.y = y; }
  const k = 1 - Math.exp(-dt * (free ? 2.2 : 16)); l.x = mix(l.x, x, k); l.y = mix(l.y, y, k); l.R = mix(l.R, R, 1 - Math.exp(-dt * 5)); l.draw();
};

// ---------- heat: the slider carries the loupe along the seven screws
const HT = [[20, '#8f959c', 'bare steel'], [220, '#d9c184', 'pale straw'], [240, '#d29a3f', 'gold'], [260, '#9a4f2b', 'bronze'], [275, '#5f2a68', 'purple'], [290, '#312f8e', 'violet blue'], [300, '#1a4f94', 'deep blue']], SX = [.156, .281, .399, .522, .644, .766, .893];
const S = { heat: 6, hx: 6, dial: 'watch', name: '' };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lum = a => { const f = a.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
const near = () => HT[Math.round(S.heat)];
function setHeat() {
  const i = Math.min(5, Math.floor(S.heat)), f = S.heat - i, c = rgb(HT[i][1]).map((v, k) => mix(v, rgb(HT[i + 1][1])[k], f)), dark = lum(c) > .19, s = $('.heat').style;
  s.setProperty('--t', `rgb(${c.map(Math.round)})`); s.setProperty('--ti', dark ? '#12131a' : '#fff'); $('#tv').textContent = Math.round(mix(HT[i][0], HT[i + 1][0], f)); $('#tn').textContent = near()[2]; summary();
}
$('#temp').oninput = e => { S.heat = +e.target.value; setHeat(); };
const summary = () => { const d = $(`[data-d=${S.dial}]`).textContent.toLowerCase(), s = near()[2]; $('#sum').textContent = `${d[0].toUpperCase() + d.slice(1)} dial, ${s == 'bare steel' ? 'plain steel' : s} screws, ${S.name ? 'engraved “' + S.name + '”' : 'no engraving yet'}.`; };
setHeat();

// ---------- dials: a ring opens from the crown
let wipe = null; $$('.dials button').forEach(b => b.onclick = () => {
  if (b.dataset.d == S.dial) return; S.dial = b.dataset.d; $$('.dials button').forEach(x => x.setAttribute('aria-pressed', x == b)); summary(); if (!dial) return;
  if (wipe) { dial.base = dial.next; } dial.next = S.dial; [dial.wx, dial.wy] = onPhoto(dial, .5, .46); wipe = performance.now(); if (calm) { dial.base = S.dial; wipe = null; }
});
$('#name').oninput = e => { S.name = e.target.value.trim(); $('#cut').textContent = S.name || 'Your name'; summary(); };
$('#f').onsubmit = e => { e.preventDefault(); const i = $('#mail'), ok = /^\S+@\S+\.\S+$/.test(i.value); i.setAttribute('aria-invalid', !ok); $('#msg').textContent = ok ? 'This is where your place would be confirmed. Oddbeat is a concept, so nothing was sent.' : 'Enter an email like name@example.com.'; if (!ok) i.focus(); };

// ---------- sound
let ac, ticking = false, nextT = 0, odd = 0; const click = (f, g, q, len, t = ac?.currentTime) => { if (!ac) return; const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 7); n.buffer = b; const l = ac.createBiquadFilter(); l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; const a = ac.createGain(); a.gain.value = g; n.connect(l).connect(a).connect(ac.destination); n.start(t); };
const setTick = v => { ticking = v; const b = $('#tick'); b.textContent = v ? 'Stop' : 'Hear it'; b.setAttribute('aria-pressed', v); if (v) { ac = ac || new AudioContext(); ac.resume(); nextT = ac.currentTime + .05; } };
$('#tick').onclick = () => setTick(!ticking);

// ---------- the crown is the scrollbar
let vel = 0, busy = 0, glide = null; { const el = $('#crown'); let y = null, lt = 0;
  el.addEventListener('pointerdown', e => { y = e.clientY; vel = 0; lt = performance.now(); el.setPointerCapture(e.pointerId); e.preventDefault(); });
  el.addEventListener('pointermove', e => { if (y === null) return; const d = (y - e.clientY) * 5, n = performance.now(); y = e.clientY; scrollBy({ top: d, behavior: 'instant' }); vel = mix(vel, d / Math.max(8, n - lt) * 1000, .4); lt = n; busy = n + 900; });
  const up = () => { if (y !== null && performance.now() - lt > 80) vel = 0; y = null; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(v => addEventListener(v, e => { glide = null; if (!e.target.closest?.('#crown')) vel = 0; }, { passive: true, capture: true }));
const goTo = y => { if (calm) return scrollTo(0, y); const a = scrollY, t0 = performance.now(); glide = n => { const t = cl((n - t0) / 1300), e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; scrollTo({ top: mix(a, y, e), behavior: 'instant' }); if (t >= 1) glide = null; }; };
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const id = a.getAttribute('href'), el = $(id); e.preventDefault(); goTo(id == '#top' ? 0 : el.getBoundingClientRect().top + scrollY); el.tabIndex = -1; el.focus({ preventScroll: true }); el.style.outline = 'none'; history.replaceState(null, '', id); }));
function drawCrown(a) {
  const c = $('#crown canvas'), x = c.getContext('2d'), w = c.width, h = c.height, n = 36; x.clearRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h);[[0, '#1d1f24'], [.16, '#7b7a78'], [.34, '#efece6'], [.5, '#a9a6a1'], [.72, '#e2dfd9'], [.88, '#66655f'], [1, '#17181b']].forEach(q => g.addColorStop(...q)); x.fillStyle = g; x.beginPath(); x.roundRect(8, 0, w + 30, h, 16); x.fill(); x.save(); x.clip();
  for (let i = 0; i < n; i++) { const p = ((i / n + a) % 1 + 1) % 1 * TAU; if (p > Math.PI) continue; const y = h / 2 + Math.cos(p) * h / 2, t = Math.sin(p) * h * .032; x.fillStyle = '#0c0c0ecc'; x.fillRect(16, y - t / 2, w, t); x.fillStyle = '#ffffff99'; x.fillRect(16, y + t / 2, w, Math.max(1, t * .22)); } x.restore();
}
const layout = () => { all.forEach(l => l.size()); const c = $('#crown canvas'); c.width = c.clientWidth * 2; c.height = c.clientHeight * 2; }; let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(layout, 80); }); layout(); document.fonts.ready.then(layout);

let last = 0, sc = scrollY, clicks = 0; const pics = $$('.px img');
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || .016), t = now / 1000; last = now;
  if (glide) glide(now); else if (Math.abs(vel) > 12) { scrollBy({ top: vel * dt, behavior: 'instant' }); vel *= Math.exp(-dt * 3.2); busy = now + 500; }
  sc = calm ? scrollY : mix(sc, scrollY, 1 - Math.exp(-dt * 12)); const H = innerHeight, W = innerWidth, prog = cl(sc / (document.documentElement.scrollHeight - H)), wind = prog * TURNS;
  $('#hrs').textContent = Math.round(prog * 52) + ' h'; $('#crown').classList.toggle('busy', now < busy); drawCrown(wind); const cn = Math.floor(wind * 13); if (cn != clicks) { if (Math.abs(cn - clicks) < 8 && ac) click(2400, .3, 5, .018); clicks = cn; }
  if (ticking) { while (nextT < ac.currentTime + .12) { click(odd ? 5200 : 4300, .6, 7, .026, nextT); nextT += .2; odd ^= 1; } const b = $('.z').getBoundingClientRect(); if (b.bottom < 0 || b.top > H) setTick(false); }
  const w = $('#wind'), wt = cl((scrollY - w.offsetTop) / (w.offsetHeight - H)); if (scrollY + H > w.offsetTop && scrollY < w.offsetTop + w.offsetHeight) {
    const e = sm(cl(wt / .55)), ph = phone(), cx = mix(ph ? .5 : .73, .5, e) * W, cy = mix(ph ? .66 : .5, .5, e) * H, r = mix(ph ? W * .38 : Math.min(H * .34, W * .23), Math.hypot(W, H) * .52, e); $('#iris').style.clipPath = `circle(${r}px at ${cx}px ${cy}px)`;
    $('#iris img').style.translate = `${mix(ph ? 4 : 28, 0, e)}% ${mix(ph ? 16 : 0, 0, e)}%`; $('.wind .tx').style.opacity = cl(1 - wt * 4.5); $('.count').style.opacity = cl((wt - .42) * 7); $('#turns').textContent = Math.round(cl((wt - .42) / .5) * TURNS); }
  if (!calm) for (const i of pics) { const b = i.parentNode.getBoundingClientRect(); if (b.bottom > 0 && b.top < H) i.style.translate = `0 ${((b.top + b.height / 2) / H - .5) * -9}%`; }
  if (hero?.on) loupe(hero, t, dt, now); if (parts?.on) loupe(parts, t, dt, now);
  if (heat?.on) { S.hx = calm ? S.heat : mix(S.hx, S.heat, 1 - Math.exp(-dt * 12)); const i = Math.min(5, Math.floor(S.hx)); [heat.x, heat.y] = onPhoto(heat, mix(SX[i], SX[i + 1], S.hx - i), .395); if (phone()) { const w = heat.rect[2], u = mix(SX[i], SX[i + 1], S.hx - i); heat.rect[0] = cl(heat.w / 2 - w * u, heat.w - w, 0); heat.x = heat.rect[0] + w * u; } heat.R = phone() ? heat.w * .24 : heat.h * .2; heat.draw(); }
  if (dial?.on) { if (wipe) { const p = cl((now - wipe) / 850), far = Math.hypot(dial.w, dial.h); dial.wipe = 1 + (1 - (1 - p) ** 2.4) * dial.rect[3] * .315; if (p >= 1) { dial.base = dial.next; dial.wipe = 0; wipe = null; } } dial.draw(); }
}
requestAnimationFrame(frame); window.__ready = 1; window.__l = { hero, heat, parts, dial };
