{
const A = window.Astronomy;
const $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rad = x => x * Math.PI / 180, deg = x => x * 180 / Math.PI;
const nf = (x, d = 1) => x.toLocaleString('es-ES', {maximumFractionDigits: d, minimumFractionDigits: d});
const AU = 149597870.7, FONT = 'Inter,system-ui,sans-serif';

/* ---------- valores estándar ---------- */
const NS = [1.4,1.6,1.8,2,2.2,2.5,2.8,3.2,3.5,4,4.5,5,5.6,6.3,7.1,8,9,10,11,13,14,16,18,20,22];
const NFULL = [1.4,2,2.8,4,5.6,8,11,16,22];
const TS = [8000,6400,5000,4000,3200,2500,2000,1600,1250,1000,800,640,500,400,320,250,200,160,125,100,80,60,50,40,30,25,20,15,13,10,8,6,5,4].map(d => 1 / d)
  .concat([0.3,0.4,0.5,0.6,0.8,1,1.3,1.6,2,2.5,3.2,4,5,6,8,10,13,15,20,25,30]);
const ISOS = [100,125,160,200,250,320,400,500,640,800,1000,1250,1600,2000,2500,3200,4000,5000,6400,8000,10000,12800,25600];
const fmtS = t => {
  if (!isFinite(t)) return '–';
  if (t < 0.3) return '1/' + Math.round(1 / t);
  if (t < 60) return nf(t, t < 10 ? 1 : 0).replace(/,0$/, '') + ' s';
  if (t < 3600) { const m = Math.floor(t / 60), s = Math.round(t % 60); return m + ' min' + (s ? ' ' + s + ' s' : ''); }
  const h = Math.floor(t / 3600), m = Math.round((t % 3600) / 60); return h + ' h' + (m ? ' ' + m + ' min' : '');
};
const near = (arr, v) => arr.reduce((a, b) => Math.abs(Math.log(b / v)) < Math.abs(Math.log(a / v)) ? b : a);
const fmtD = m => !isFinite(m) || m < 0 ? '∞' : m < 1 ? Math.round(m * 100) + ' cm' : m < 10 ? nf(m, 2) + ' m' : m < 100 ? nf(m, 1) + ' m' : Math.round(m).toLocaleString('es-ES') + ' m';
const opts = (arr, f, sel) => arr.map(v => `<option value="${v}"${v == sel ? ' selected' : ''}>${f(v)}</option>`).join('');

/* ---------- equipo por defecto (tu kit) ---------- */
const DEF = [
  {id:'d-nx300m', kind:'cam', name:'Samsung NX300M', sw:23.5, sh:15.7, px:5472, coc:0.019},
  {id:'d-1650', kind:'lens', name:'Samsung 16–50 mm f/3.5–5.6 PZ', fmin:16, fmax:50, nw:3.5, nt:5.6, mfd:0.24},
  {id:'d-30', kind:'lens', name:'Samsung 30 mm f/2', fmin:30, fmax:30, nw:2, nt:2, mfd:0.25},
  {id:'d-50200', kind:'lens', name:'Samsung 50–200 mm f/4–5.6 III', fmin:50, fmax:200, nw:4, nt:5.6, mfd:0.98},
  {id:'d-rumbold', kind:'subj', name:'Torre de San Rumoldo (Malinas)', lat:51.02889, lon:4.47889, h:97, shape:'torre'},
  {id:'d-atomium', kind:'subj', name:'Atomium (Bruselas)', lat:50.89472, lon:4.34111, h:102, shape:'mastil'},
  {id:'d-koek', kind:'subj', name:'Basílica de Koekelberg', lat:50.86667, lon:4.31722, h:89, shape:'cupula'},
  {id:'d-bxl-ayto', kind:'subj', name:'Ayuntamiento de Bruselas (torre)', lat:50.84639, lon:4.35167, h:96, shape:'torre'},
  {id:'d-bxl-just', kind:'subj', name:'Palacio de Justicia de Bruselas', lat:50.83667, lon:4.35167, h:105, shape:'cupula'},
  {id:'d-amberes', kind:'subj', name:'Catedral de Amberes', lat:51.22056, lon:4.40056, h:123, shape:'torre'},
  {id:'d-vit-catnueva', kind:'subj', name:'Catedral Nueva (Vitoria-Gasteiz)', lat:42.8453, lon:-2.67694, h:35, shape:'generico'},
  {id:'d-gorbea', kind:'subj', name:'Cruz del Gorbea', lat:43.035, lon:-2.77988, h:17, elev:1482, shape:'cruz'},
  {id:'d-vilv', kind:'place', name:'Vilvoorde', lat:50.928, lon:4.428, tz:'Europe/Brussels'},
  {id:'d-vit', kind:'place', name:'Vitoria-Gasteiz', lat:42.8467, lon:-2.6716, tz:'Europe/Madrid'},
  {id:'d-lloret', kind:'place', name:'Lloret de Mar', lat:41.6995, lon:2.8456, tz:'Europe/Madrid'}
];
const SCHEMA = {
  cam: {t:'Cámaras', one:'cámara', f:[['name','Nombre','text'],['sw','Ancho del sensor (mm)','number'],['sh','Alto del sensor (mm)','number'],['px','Píxeles de ancho','number'],['coc','Círculo de confusión (mm)','number']],
        sum:c => `${nf(c.sw)} × ${nf(c.sh)} mm · factor ${nf(43.27 / Math.hypot(c.sw, c.sh), 2)} · CoC ${c.coc} mm`},
  lens: {t:'Objetivos', one:'objetivo', f:[['name','Nombre','text'],['fmin','Focal mínima (mm)','number'],['fmax','Focal máxima (mm)','number'],['nw','Apertura máx. en angular (f/)','number'],['nt','Apertura máx. en tele (f/)','number'],['mfd','Enfoque mínimo (m)','number']],
        sum:l => `${l.fmin === l.fmax ? l.fmin : l.fmin + '–' + l.fmax} mm · f/${l.nw}${l.nt !== l.nw ? '–' + l.nt : ''} · enfoque mín. ${fmtD(l.mfd)}`},
  subj: {t:'Puntos de interés', one:'punto', f:[['name','Nombre','text'],['lat','Latitud','number'],['lon','Longitud','number'],['h','Altura (m)','number'],['elev','Altitud de la base sobre el mar (m, opcional)','numopt'],['shape','Silueta','sel',[['torre','Torre'],['cupula','Cúpula'],['mastil','Estructura'],['generico','Bloque'],['cruz','Cruz'],['pico','Cima']]]],
        sum:s => `${s.h} m${s.elev != null ? ' · base a ' + s.elev + ' m' : ''} · ${nf(s.lat, 5)}, ${nf(s.lon, 5)}`},
  place: {t:'Lugares', one:'lugar', f:[['name','Nombre','text'],['lat','Latitud','number'],['lon','Longitud','number'],['tz','Zona horaria','sel',[['Europe/Madrid','España peninsular'],['Europe/Brussels','Bélgica'],['Atlantic/Canary','Canarias'],['Europe/London','Reino Unido / Portugal'],['Europe/Paris','Francia']]]],
        sum:p => `${nf(p.lat, 4)}, ${nf(p.lon, 4)}`}
};

/* ---------- almacenamiento: cuenta (db) o navegador ---------- */
const LS = 'planfoto.items', LP = 'planfoto.prefs';
let saved = {}, col = null;
try { saved = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { saved = {}; }
let prefs = {};
try { prefs = JSON.parse(localStorage.getItem(LP) || '{}') || {}; } catch (e) { prefs = {}; }
const savePrefs = () => { try { localStorage.setItem(LP, JSON.stringify(prefs)); } catch (e) {} };
const saveLocal = () => { try { localStorage.setItem(LS, JSON.stringify(saved)); } catch (e) {} };
function items(kind) {
  const m = new Map();
  for (const d of DEF) m.set(d.id, d);
  for (const [id, d] of Object.entries(saved)) { if (d.deleted) m.delete(id); else m.set(id, {...d, id}); }
  return [...m.values()].filter(d => d.kind === kind);
}
const byId = (kind, id) => items(kind).find(x => x.id === id) || items(kind)[0];
async function put(id, data) {
  saved[id] = data; saveLocal(); refresh();
  if (col) { try { await col.doc(id).set(data); } catch (e) { setSync('No se pudo guardar en tu cuenta; queda guardado en este navegador.'); } }
}
async function remove(id, kind) {
  if (id.startsWith('d-')) return put(id, {kind, deleted:true});
  delete saved[id]; saveLocal(); refresh();
  if (col) { try { await col.doc(id).delete(); } catch (e) {} }
}
const setSync = t => { $('sync').textContent = t; };
(async () => {
  try {
    const c = window.claude; if (!c || !c.use) return;
    const [db, user] = await Promise.all([c.use('db'), c.use('user')]);
    if (!db || !user) return;
    const uid = await user.id(); if (!uid) return;
    col = db.collection('data/users/' + uid);
    let first = true;
    const timer = setTimeout(() => setSync('No llego a tu cuenta ahora mismo: uso lo guardado en este navegador.'), 10000);
    col.onSnapshot(snap => {
      clearTimeout(timer);
      if (snap.metadata && snap.metadata.fromCache && !snap.docs.length) return;
      const o = {}; for (const d of snap.docs) o[d.id] = d.data();
      if (first && !snap.docs.length && !(snap.metadata && snap.metadata.fromCache)) {
        for (const [id, d] of Object.entries(saved)) col.doc(id).set(d).catch(() => {});
        first = false; setSync('Tu equipo se guarda en tu cuenta y lo verás en todos tus dispositivos.'); return;
      }
      first = false; saved = o; saveLocal();
      setSync('Tu equipo se guarda en tu cuenta y lo verás en todos tus dispositivos.');
      refresh();
    }, () => { clearTimeout(timer); col = null; setSync('No llego a tu cuenta: uso lo guardado en este navegador.'); });
  } catch (e) {}
})();

/* ---------- equipo activo ---------- */
const cam = () => byId('cam', prefs.cam);
const lens = () => byId('lens', prefs.lens);
const focal = () => +$('gF').value;
const ap = () => +$('gN').value;
const crop = c => 43.27 / Math.hypot(c.sw, c.sh);
function maxAp(l, f) { if (l.fmax <= l.fmin) return l.nw; const k = (f - l.fmin) / (l.fmax - l.fmin); return l.nw + (l.nt - l.nw) * k; }
function gearUI() {
  const cs = items('cam'), ls = items('lens');
  if (!cs.find(c => c.id === prefs.cam)) prefs.cam = cs[0] && cs[0].id;
  if (!ls.find(l => l.id === prefs.lens)) prefs.lens = (ls.find(l => l.id === 'd-50200') || ls[0] || {}).id;
  $('gCam').innerHTML = cs.map(c => `<option value="${esc(c.id)}"${c.id === prefs.cam ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
  $('gLens').innerHTML = ls.map(l => `<option value="${esc(l.id)}"${l.id === prefs.lens ? ' selected' : ''}>${esc(l.name)}</option>`).join('');
  const l = lens(); if (!l) return;
  const g = $('gF'); g.min = l.fmin; g.max = l.fmax; g.disabled = l.fmin === l.fmax;
  let f = prefs.f; if (!(f >= l.fmin && f <= l.fmax)) f = l.fmax; g.value = f;
  apUI();
}
function apUI() {
  const l = lens(), f = focal(), m = maxAp(l, f) - 0.05;
  const list = NS.filter(n => n >= m);
  let n = prefs.N; if (!list.includes(n)) n = list.includes(8) ? 8 : list[0];
  $('gN').innerHTML = opts(list, v => 'f/' + nf(v, v % 1 ? 1 : 0), n);
  $('gFv').textContent = f + ' mm (≈' + Math.round(f * crop(cam())) + ' mm eq.)';
  setTimeout(() => { try { gearChipUI(); } catch (e) {} }, 0);
}
$('gCam').addEventListener('change', () => { prefs.cam = $('gCam').value; savePrefs(); refresh(); });
$('gLens').addEventListener('change', () => { prefs.lens = $('gLens').value; prefs.f = null; savePrefs(); refresh(); });
$('gF').addEventListener('input', () => { prefs.f = focal(); savePrefs(); apUI(); draw(); });
$('gN').addEventListener('change', () => { prefs.N = ap(); savePrefs(); draw(); });

/* ---------- utilidades astronómicas ---------- */
function midnight(s, tz) {
  const g = new Date(s + 'T00:00:00Z');
  const off = Date.parse(g.toLocaleString('en-US', {timeZone: tz})) - Date.parse(g.toLocaleString('en-US', {timeZone: 'UTC'}));
  return new Date(g.getTime() - off);
}
function hor(body, d, o) {
  const e = A.Equator(body, d, o, true, true);
  const h = A.Horizon(d, o, e.ra, e.dec, 'normal');
  return {alt: h.altitude, az: h.azimuth, dist: e.dist * AU};
}
const tf = tz => d => d ? d.toLocaleTimeString('es-ES', {timeZone: tz, hour: '2-digit', minute: '2-digit'}) : '–';
const df = tz => d => d.toLocaleDateString('es-ES', {timeZone: tz, weekday: 'short', day: 'numeric', month: 'short'});
function dest(lat, lon, b, d) {
  const R = 6371000, br = rad(b), p1 = rad(lat), l1 = rad(lon), dr = d / R;
  const p2 = Math.asin(Math.sin(p1) * Math.cos(dr) + Math.cos(p1) * Math.sin(dr) * Math.cos(br));
  const l2 = l1 + Math.atan2(Math.sin(br) * Math.sin(dr) * Math.cos(p1), Math.cos(dr) - Math.sin(p1) * Math.sin(p2));
  return [deg(p2), deg(l2)];
}
const luz = a => a > 6 ? 'Día' : a > -4 ? 'Hora dorada' : a > -6 ? 'Hora azul' : a > -12 ? 'Crepúsculo náutico' : a > -18 ? 'Crepúsculo astronómico' : 'Noche';
const luzC = a => a > 6 ? '#7fb2e5' : a > -4 ? '#e39a4e' : a > -6 ? '#3553b0' : a > -12 ? '#1d2a5e' : a > -18 ? '#111a3c' : '#060a18';
function phaseName(a) { return a < 6 || a > 354 ? 'Luna nueva' : a < 84 ? 'Creciente' : a < 96 ? 'Cuarto creciente' : a < 174 ? 'Gibosa creciente' : a < 186 ? 'Luna llena' : a < 264 ? 'Gibosa menguante' : a < 276 ? 'Cuarto menguante' : 'Menguante'; }

/* ================= PLANIFICADOR ================= */
const TG = {moon: ['Luna', 'la luna', 'Moon'], sun: ['Sol', 'el sol', 'Sun'], ecl: ['Eclipse', 'el eclipse', null], mw: ['Vía Láctea', 'el núcleo de la Vía Láctea', null], met: ['Meteoros', 'el radiante', null]};
const tg = () => TG[prefs.tg] ? prefs.tg : 'moon';
const subj = () => prefs.subj === '' ? null : byId('subj', prefs.subj);
let PLN = [], plnKey = '';
function plnEvents() {
  const p = place(); if (!isFinite(p.lat)) return [];
  const k = p.lat.toFixed(2) + ',' + p.lon.toFixed(2);
  if (k !== plnKey) { const now = Date.now(); try { PLN = buildCal(p, new Date(now - 864e5), new Date(now + 3 * 365 * 864e5)); } catch (e) { console.error(e); PLN = []; } PLN.p = p; plnKey = k; }
  return PLN;
}
function curEv(cat) {
  const L = plnEvents().filter(e => e.cat === cat), key = prefs[cat === 'eclipse' ? 'ecl' : 'met'];
  return L.find(e => Math.abs(e.d.getTime() - key) < 2 * 864e5) || L.find(e => e.d > new Date() && !e.dim) || L[0] || null;
}
function lunaUI() {
  const ss = items('subj');
  if (prefs.subj !== '' && !ss.find(s => s.id === prefs.subj)) prefs.subj = ss[0] ? ss[0].id : '';
  const p = place(), km = s => isFinite(p.lat) ? hav(p.lat, p.lon, s.lat, s.lon) : 0;
  $('lSuj').innerHTML = `<option value=""${prefs.subj === '' ? ' selected' : ''}>Sin sujeto: solo desde ${esc(p.name)}</option><optgroup label="Por cercanía a ${esc(p.name)}">` + ss.map(s => [s, km(s)]).sort((a, b) => a[1] - b[1]).map(([s, k]) => `<option value="${esc(s.id)}"${s.id === prefs.subj ? ' selected' : ''}>${esc(s.name)} · ${s.h} m · ${k < 1 ? '<1' : Math.round(k)} km</option>`).join('') + '</optgroup><option value="__map">Marcar el sujeto en el mapa…</option>';
  tgUI();
}
function tgUI() {
  const t = tg();
  for (const b of $('tgts').children) b.classList.toggle('on', b.dataset.tg === t);
  const show = {rs: t === 'moon' || t === 'sun', ec: t === 'ecl', mt: t === 'met', mw: t === 'mw', tm: t === 'mw' || t === 'met', dk: t === 'moon' || t === 'sun' || t === 'ecl'};
  for (const [c, v] of Object.entries(show)) document.querySelectorAll('#fLuna .' + c).forEach(e => { e.hidden = !v; });
  $('lModo').innerHTML = `<option value="rise">Salida ${t === 'sun' ? 'del sol' : 'de la luna'}</option><option value="set">Puesta ${t === 'sun' ? 'del sol' : 'de la luna'}</option>`.replace(`value="${prefs.mode || 'rise'}"`, `value="${prefs.mode || 'rise'}" selected`);
  $('lEnc').options[0].textContent = (t === 'sun' ? 'Sol apoyado' : 'Luna apoyada') + ' en la punta';
  setTimeout(fxVis, 0);
  if (t === 'ecl' || t === 'met') {
    const T = tf(place().tz), D = d => d.toLocaleDateString('es-ES', {timeZone: place().tz, day: 'numeric', month: 'short', year: 'numeric'});
    const cat = t === 'ecl' ? 'eclipse' : 'meteoros', L = plnEvents().filter(e => e.cat === cat && e.d > new Date(Date.now() - 864e5)), e = curEv(cat);
    $(t === 'ecl' ? 'lEcl' : 'lMet').innerHTML = L.map(x => `<option value="${x.d.getTime()}"${e && x.d.getTime() === e.d.getTime() ? ' selected' : ''}>${D(x.d)} · ${x.title}${x.dim ? ' (mal visible aquí)' : ''}</option>`).join('');
    if (t === 'ecl' && e) { const pk = e.ph.findIndex(x => x[0] === 'Máximo'); const f = prefs.fase != null && e.ph[prefs.fase] ? prefs.fase : pk; $('lFase').innerHTML = e.ph.map((x, i) => `<option value="${i}"${i === f ? ' selected' : ''}>${x[0]} · ${T(x[1])}</option>`).join(''); }
  }
}
$('tgts').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; prefs.tg = b.dataset.tg; prefs.tmKey = ''; savePrefs(); tgUI(); drawLuna(); });
$('lSuj').addEventListener('change', () => {
  if ($('lSuj').value === '__map') { lunaUI(); mapSubjMode(); return; }
  prefs.subj = $('lSuj').value; savePrefs();
});
$('lModo').addEventListener('change', () => { prefs.mode = $('lModo').value; savePrefs(); });
$('lEcl').addEventListener('change', () => { prefs.ecl = +$('lEcl').value; prefs.fase = null; savePrefs(); tgUI(); });
$('lFase').addEventListener('change', () => { prefs.fase = +$('lFase').value; savePrefs(); });
$('lMet').addEventListener('change', () => { prefs.met = +$('lMet').value; prefs.tmKey = ''; savePrefs(); });
$('lFechaMw').addEventListener('change', () => { prefs.tmKey = ''; });
function track(loc, body, mode, date) {
  const o = new A.Observer(loc.lat, loc.lon, 30);
  const ev = A.SearchRiseSet(body, o, mode === 'rise' ? +1 : -1, midnight(date, loc.tz || zoneFor(loc)), 1);
  if (!ev) return null;
  const e = ev.date, pts = [], a = mode === 'rise' ? 0 : -300, b = mode === 'rise' ? 300 : 0;
  for (let m = a; m <= b; m++) { const d = new Date(e.getTime() + m * 60000); pts.push({d, ...hor(body, d, o)}); }
  return {o, e, pts};
}
function zoneFor(s) { return s.lon < -10 ? 'Atlantic/Canary' : s.lon < 2.6 && s.lat < 44 ? 'Europe/Madrid' : s.lat < 49.5 && s.lon < 8 ? 'Europe/Paris' : 'Europe/Brussels'; }
function at(tr, alt) {
  const p = tr.pts;
  for (let i = 1; i < p.length; i++) {
    const x = p[i - 1], y = p[i];
    if ((x.alt - alt) * (y.alt - alt) <= 0 && x.alt !== y.alt) {
      const f = (alt - x.alt) / (y.alt - x.alt);
      return {d: new Date(x.d.getTime() + f * (y.d - x.d)), alt, az: x.az + f * (y.az - x.az), dist: x.dist, daz: Math.abs(y.az - x.az), dir: y.az > x.az ? 'izquierda' : 'derecha'};
    }
  }
  return null;
}
const radOf = (body, dist) => body === 'Moon' ? deg(Math.asin(1737.4 / dist)) : body === 'Sun' ? deg(Math.asin(696000 / dist)) : 0;
function posAt(d, o) {
  const t = tg();
  if (t === 'moon' || t === 'sun') return {...hor(TG[t][2], d, o), body: TG[t][2]};
  if (t === 'ecl') { const e = curEv('eclipse'); return e ? {...hor(e.body, d, o), body: e.body} : null; }
  let ra = 17.761, dec = -29.008;
  if (t === 'met') { const e = curEv('meteoros'); if (!e) return null; ra = e.ra / 15; dec = e.dec; }
  const h = A.Horizon(d, o, ra, dec, 'normal'); return {alt: h.altitude, az: h.azimuth, dist: Infinity, body: null};
}
function drift(m, o) { const n = posAt(new Date(m.d.getTime() + 6e4), o); return n ? {daz: Math.abs(((n.az - m.az + 540) % 360) - 180), dir: ((n.az - m.az + 540) % 360) - 180 > 0 ? 'izquierda' : 'derecha'} : {daz: 0, dir: 'izquierda'}; }
function align(s, m) {
  const p = place();
  if (!s) return {...m, nosub: true, la: p.lat, lo: p.lon, dm: 0, sun: hor('Sun', m.d, new A.Observer(p.lat, p.lon, 30))};
  const disc = m.r > 0, top = disc && $('lEnc').value === 'apoyada' ? m.alt - m.r : m.alt;
  if (top <= 0.05) return {...m, bad: true};
  if (top > 30) return {...m, bad: 'alto'};
  const H = s.h + (+$('lDesn').value || 0);
  if (H <= 0) return {...m, bad: true};
  const tt = Math.tan(rad(top)), kc = 0.87 / (2 * 6371000);
  const dm = (-tt + Math.sqrt(tt * tt + 4 * kc * H)) / (2 * kc);
  const [la, lo] = dest(s.lat, s.lon, (m.az + 180) % 360, dm);
  const sun = hor('Sun', m.d, new A.Observer(la, lo, 30));
  return {...m, top, dm, la, lo, sun, ratio: disc ? 2 * m.r / top : 0};
}
function sky(a) {
  if (a > 6) return ['#6f9fd8', '#c9dcf0'];
  if (a > -4) return ['#5d7fb8', '#f2b98a'];
  if (a > -6) return ['#1d2f66', '#6d78b8'];
  if (a > -12) return ['#0c1636', '#2c3770'];
  return ['#050912', '#0f1630'];
}
function shape(t, x, y, w, h) {
  if (t === 'torre') return `<rect x="${x - w / 2}" y="${y - h * 0.78}" width="${w}" height="${h * 0.78}"/><polygon points="${x - w * 0.42},${y - h * 0.78} ${x + w * 0.42},${y - h * 0.78} ${x + w * 0.3},${y - h * 0.9} ${x - w * 0.3},${y - h * 0.9}"/><rect x="${x - w * 0.06}" y="${y - h}" width="${w * 0.12}" height="${h * 0.1}"/>`;
  if (t === 'cupula') return `<rect x="${x - w / 2}" y="${y - h * 0.5}" width="${w}" height="${h * 0.5}"/><rect x="${x - w * 0.5}" y="${y - h * 0.72}" width="${w * 0.12}" height="${h * 0.72}"/><rect x="${x + w * 0.38}" y="${y - h * 0.72}" width="${w * 0.12}" height="${h * 0.72}"/><path d="M${x - w * 0.22},${y - h * 0.55} A${w * 0.22},${h * 0.3} 0 0 1 ${x + w * 0.22},${y - h * 0.55}Z"/><rect x="${x - w * 0.02}" y="${y - h}" width="${w * 0.04}" height="${h * 0.17}"/>`;
  if (t === 'mastil') {
    const c = [[0, .12], [-.32, .32], [.32, .32], [0, .5], [-.32, .68], [.32, .68], [0, .88]], sw = Math.max(1, w * 0.04);
    return c.map(([dx, dy]) => `<circle cx="${x + dx * w}" cy="${y - h * dy}" r="${w * 0.12}"/>`).join('') +
      `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - h * 0.92}" stroke="#03060d" stroke-width="${sw}"/><line x1="${x - w * .32}" y1="${y - h * .32}" x2="${x + w * .32}" y2="${y - h * .68}" stroke="#03060d" stroke-width="${sw}"/><line x1="${x + w * .32}" y1="${y - h * .32}" x2="${x - w * .32}" y2="${y - h * .68}" stroke="#03060d" stroke-width="${sw}"/>`;
  }
  if (t === 'cruz') return `<rect x="${x - w * 0.09}" y="${y - h}" width="${w * 0.18}" height="${h}"/><rect x="${x - w / 2}" y="${y - h * 0.78}" width="${w}" height="${h * 0.14}"/>`;
  if (t === 'pico') return `<polygon points="${x - w * 3},${y} ${x},${y - h} ${x + w * 3},${y}"/>`;
  return `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}"/>`;
}
const WR = {torre: 0.22, cupula: 0.9, mastil: 0.7, generico: 0.3, cruz: 0.6, pico: 1};
function visor(s, r, t, frac, o) {
  const sv = $('visor'), W = 600, Hh = 400, c = cam();
  let f = focal(), auto = false;
  const vfov = ff => 2 * deg(Math.atan(c.sh / 2 / ff)), hfov = ff => 2 * deg(Math.atan(c.sw / 2 / ff));
  const dAz = r && r.caz != null ? ((r.az - r.caz + 540) % 360) - 180 : 0;
  if (r && !r.bad && r.alt > -1 && (r.alt + (r.r || 0) > vfov(f) * 0.78 || Math.abs(dAz) > hfov(f) / 2 - 0.2)) { const wide = Math.min(...items('lens').map(l => l.fmin)); if (wide < f && r.alt + (r.r || 0) <= vfov(wide) * 0.78 && Math.abs(dAz) <= hfov(wide) / 2 - 0.2) { f = wide; auto = true; } }
  const hf = 2 * deg(Math.atan(c.sw / 2 / f)), vf = vfov(f);
  if (!r || r.bad) { sv.innerHTML = `<rect width="600" height="400" fill="#1d1f33"/><text x="300" y="200" fill="#A9ADCF" font-size="18" text-anchor="middle" font-family="${FONT}">${r && r.bad === 'alto' ? 'Demasiado alto para alinearlo con el sujeto' : r && r.bad ? 'Demasiado bajo para este sujeto' : 'No está sobre el horizonte en ese momento'}</text>`; $('vcap').textContent = ''; return; }
  const k = W / hf, hy = Hh * 0.82, [c1, c2] = sky(r.sun.alt), cx = W / 2;
  const ty = hy - r.alt * k, tr = Math.max(r.r * k, 2.5), night = r.sun.alt < -12, tx = cx + dAz * k;
  let tgt = '', stars = '';
  if (night) { let sd = 7; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 140; i++) stars += `<circle cx="${(rnd() * W).toFixed(1)}" cy="${(rnd() * hy).toFixed(1)}" r="${(0.4 + rnd() * 1.1).toFixed(2)}" fill="#fff" opacity="${(0.3 + rnd() * 0.6).toFixed(2)}"/>`; }
  if (t === 'mw') {
    const d2 = A.Horizon(r.d, o, 18.47, -11.6, 'normal'), dAz = ((d2.azimuth - r.az + 540) % 360) - 180, ang = deg(Math.atan2(-(d2.altitude - r.alt), dAz));
    tgt = `<defs><radialGradient id="mwg"><stop offset="0" stop-color="#fff6e8" stop-opacity=".85"/><stop offset=".35" stop-color="#d9c2ff" stop-opacity=".45"/><stop offset="1" stop-color="#8952EB" stop-opacity="0"/></radialGradient></defs><ellipse cx="${tx}" cy="${ty}" rx="${30 * k}" ry="${7 * k}" fill="url(#mwg)" transform="rotate(${ang.toFixed(1)} ${tx} ${ty})"/><ellipse cx="${tx}" cy="${ty}" rx="${6 * k}" ry="${3.5 * k}" fill="url(#mwg)" transform="rotate(${ang.toFixed(1)} ${tx} ${ty})"/>`;
  } else if (t === 'met') {
    let l = '';
    for (const [a, d0, len] of [[20, 6, 5], [75, 10, 7], [140, 5, 4], [200, 12, 6], [255, 8, 5], [320, 9, 8]]) { const ar = rad(a); l += `<line x1="${tx + Math.cos(ar) * d0 * k}" y1="${ty + Math.sin(ar) * d0 * k}" x2="${tx + Math.cos(ar) * (d0 + len) * k}" y2="${ty + Math.sin(ar) * (d0 + len) * k}" stroke="#e8f6ff" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>`; }
    tgt = l + `<circle cx="${tx}" cy="${ty}" r="4" fill="#42CFFC"/>`;
  } else {
    const isSun = r.body === 'Sun', col = isSun ? (r.alt < 3 ? '#ffb36b' : '#fff2c4') : (r.alt < 3 ? '#ffd9a8' : '#f4efe0'), glow = r.sun.alt > -4 && !isSun ? 0.25 : 0.6;
    tgt = `<defs><radialGradient id="mg"><stop offset="0.55" stop-color="${isSun ? '#ffd27a' : '#fff3d6'}" stop-opacity="${glow}"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></radialGradient></defs><circle cx="${tx}" cy="${ty}" r="${tr * 2.2}" fill="url(#mg)"/><circle cx="${tx}" cy="${ty}" r="${tr}" fill="${col}"/>`;
    if (t === 'ecl' && frac > 0) {
      if (isSun) { const dx = 2 * tr * (1 - Math.sqrt(frac)); tgt += `<circle cx="${tx + dx * 0.7}" cy="${ty - dx * 0.7}" r="${tr * 1.02}" fill="#15161f"/>`; }
      else { const R2 = tr * 2.6, dx = tr + R2 - 2 * tr * Math.min(1, frac); tgt += `<clipPath id="mc"><circle cx="${tx}" cy="${ty}" r="${tr}"/></clipPath><circle cx="${tx + dx}" cy="${ty}" r="${R2}" fill="#8a2a18" opacity=".88" clip-path="url(#mc)"/>`; }
    }
  }
  if (t === 'mw' || t === 'met') {
    const mo = hor('Moon', r.d, o), dx = ((mo.az - r.az + 540) % 360) - 180, mx = tx + dx * k, my = hy - mo.alt * k, mr = Math.max(0.26 * k, 3);
    if (mo.alt > -1 && mx > -20 && mx < W + 20 && my > -20) tgt += `<circle cx="${mx}" cy="${my}" r="${mr * 4}" fill="#fff3d6" opacity=".25"/><circle cx="${mx}" cy="${my}" r="${mr}" fill="#f4efe0"/><text x="${mx}" y="${my - mr - 6}" fill="#fff" font-family="${FONT}" font-size="13" text-anchor="middle">Luna</text>`;
  }
  const L3 = build3d(r, k, hy, cx, hf);
  const sb = r.fixed ? hy - (r.bot || 0) * k : hy + 1, sh2 = r.fixed ? ((r.top || 0) - (r.bot || 0)) * k : r.top * k;
  const hill = s && r.fixed && r.bot > 0.05 && !L3 ? `<path d="M0 ${hy} Q ${cx} ${2 * sb - hy} ${W} ${hy}Z" fill="#03060d"/>` : '';
  const sil = s && !(L3 && L3.found) ? `${hill}<g fill="#03060d"${r.fixed ? ' stroke="#42CFFC" stroke-opacity=".7" stroke-width="1"' : ''}>${shape(s.shape, cx, sb, Math.max(2, deg(Math.atan(WR[s.shape || 'generico'] * s.h / r.dm)) * k), Math.max(1, sh2))}</g>` : '';
  const TX = (y, txt) => `<text x="14" y="${y}" fill="#ffb3c0" font-family="${FONT}" font-size="14">${txt}</text>`;
  let out = '';
  if (r.alt + (r.r || 0) < 0) out = TX(48, `${TG[t][0]} bajo el horizonte a esa hora`);
  else { if (ty < 0) out += TX(48, `${TG[t][0]} queda ${nf(r.alt - vf * 0.82)}° por encima del encuadre: usa una focal más corta`); if (Math.abs(dAz) > hf / 2) out += TX(ty < 0 ? 68 : 48, `${TG[t][0]} queda ${nf(Math.abs(dAz) - hf / 2)}° a la ${dAz > 0 ? 'derecha' : 'izquierda'} del encuadre`); }
  sv.innerHTML = `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
  <rect width="600" height="400" fill="url(#g)"/>${stars}${tgt}
  <rect y="${hy}" width="600" height="${Hh - hy}" fill="${s && r.fixed && r.top < 0.3 ? '#151b30' : '#03060d'}"/>${sil}
  <path d="M0 ${hy} q60 -6 120 -2 t140 -3 t160 -1 t180 -3 V${hy + 2} H0Z" fill="#03060d"/>${L3 ? L3.svg : ''}
  <text x="14" y="26" fill="#fff" font-family="${FONT}" font-size="15" font-weight="600">${L3 ? 'Vista simulada · ' : ''}${f} mm · ${nf(hf)}° × ${nf(vf)}°</text>${out}`;
  $('vcap').textContent = (s ? `${s.name} a ${nf(r.dm / 1000)} km` : 'Sin sujeto') + ` con ${c.name} a ${f} mm.` + (auto ? ` Vista con tu objetivo más angular: a ${focal()} mm no cabe.` : '') + (L3 ? ` Vista simulada con ${L3.n} edificios de OpenStreetMap y el relieve.` : ' Simulación aproximada: horizonte al 18 % inferior y silueta esquemática.');
}
function plano(s, r, lbl) {
  const sv = $('plano');
  if (!r || r.bad) { sv.innerHTML = ''; return; }
  const C = 200, R = 150, b = rad(r.az);
  const px = s ? C - Math.sin(b) * R * 0.75 : C, py = s ? C + Math.cos(b) * R * 0.75 : C;
  const sx = C + Math.sin(b) * R * 0.25, sy = C - Math.cos(b) * R * 0.25;
  const mx = C + Math.sin(b) * R * 0.85, my = C - Math.cos(b) * R * 0.85;
  const sb = rad(r.sun.az), ux = C + Math.sin(sb) * 170, uy = C - Math.cos(sb) * 170;
  const T = (x, y, c, t, a = 'start', dy = 4) => `<text x="${x}" y="${y}" dy="${dy}" fill="${c}" font-family="${FONT}" font-size="13" text-anchor="${a}">${t}</text>`;
  sv.innerHTML = `${T(200, 22, '#A9ADCF', 'N', 'middle')}<line x1="200" y1="30" x2="200" y2="46" stroke="#A9ADCF"/>
  <line x1="${px}" y1="${py}" x2="${mx}" y2="${my}" stroke="#A883F2" stroke-width="2" stroke-dasharray="6 5"/>
  <circle cx="${mx}" cy="${my}" r="12" fill="${r.body === 'Sun' ? '#ffd27a' : r.body ? '#f4efe0' : '#b48cff'}"/>
  <line x1="${C}" y1="${C}" x2="${ux}" y2="${uy}" stroke="#ffd27a" stroke-width="1.5" stroke-dasharray="2 4"/>
  ${T(ux, uy, '#ffd27a', 'Sol ' + Math.round(r.sun.az) + '°', 'middle', uy < C ? -4 : 14)}
  ${s ? `<rect x="${sx - 7}" y="${sy - 7}" width="14" height="14" fill="#e9eefb"/>${T(sx + 12, sy, '#e9eefb', esc(s.name.split(' (')[0]))}` : ''}
  <circle cx="${px}" cy="${py}" r="8" fill="#A883F2"/>${T(px + 12, py, '#A883F2', 'Tú' + (s ? ' · ' + nf(r.dm / 1000) + ' km' : ''))}
  ${T(mx, my + 26, '#f4efe0', lbl + ' ' + Math.round(r.az) + '°', 'middle')}`;
}
const ALTS = [1, 1.5, 2, 2.5, 3, 4, 5, 6];
let lastLuna = null;
function tmBase() {
  const t = tg(), p = place(), tz = p.tz;
  if (t === 'mw') { let ds = $('lFechaMw').value; if (!ds) { ds = new Date().toLocaleDateString('sv-SE', {timeZone: tz}); $('lFechaMw').value = ds; } return {noon: new Date(midnight(ds, tz).getTime() + 12 * 36e5), key: 'mw' + ds}; }
  const e = curEv('meteoros'); if (!e) return null;
  const ds = new Date(e.d.getTime() - 12 * 36e5).toLocaleDateString('sv-SE', {timeZone: tz});
  return {noon: new Date(midnight(ds, tz).getTime() + 12 * 36e5), key: 'met' + e.d.getTime(), best: e.d};
}
function curPlan() {
  const {s, res, t, tz, title} = lastLuna, T = tf(tz), p = place(), name = TG[t][0];
  const maps = 'https://www.google.com/maps/search/?api=1&query=' + res.la.toFixed(5) + ',' + res.lo.toFixed(5);
  const where = s ? `Dispara desde ${res.la.toFixed(5)}, ${res.lo.toFixed(5)} (${nf(res.dm / 1000)} km del sujeto). ${maps}` : `Desde ${p.name}.`;
  return {kind: 'plan', type: 'luna', title: s ? `${title} sobre ${s.name}` : `${title} desde ${p.name}`, t: res.d.toISOString(),
    start: new Date(res.d.getTime() - 45 * 6e4).toISOString(), end: new Date(res.d.getTime() + (t === 'mw' || t === 'met' ? 120 : 15) * 6e4).toISOString(),
    lat: +res.la.toFixed(5), lon: +res.lo.toFixed(5), tz,
    note: `Momento clave ${T(res.d)}: ${TG[t][1]} a ${nf(res.alt)}° de altura y azimut ${nf(res.az)}°. ${where} Luz: ${luz(res.sun.alt).toLowerCase()}. Llega 30 minutos antes.`,
    luna: {tg: t, subj: s ? s.id : '', sname: s ? s.name : p.name, slat: s ? s.lat : res.la, slon: s ? s.lon : res.lo, date: $('lFecha').value, mode: $('lModo').value, alt: +$('lAlt').value, enc: $('lEnc').value, desn: +$('lDesn').value || 0, az: +res.az.toFixed(2), dm: Math.round(res.dm || 0), sunaz: +res.sun.az.toFixed(1), malt: +res.alt.toFixed(2), mwdate: $('lFechaMw').value, hora: +$('lHora').value, evt: t === 'ecl' ? prefs.ecl : t === 'met' ? prefs.met : null, fase: t === 'ecl' ? +$('lFase').value : null, fx: res.fixed ? 1 : 0}};
}
const lunaPlan = curPlan;
$('lSave').addEventListener('click', async () => { if (!lastLuna) return; await put('u-' + Date.now().toString(36), curPlan()); $('msg').textContent = 'Plan guardado en Mis planes'; });
$('lKml').addEventListener('click', async () => {
  if (!lastLuna) return; const p = curPlan();
  const ok = await saveFile('plan-' + p.t.slice(0, 10) + '.kml', kml(p), 'application/vnd.google-earth.kml+xml');
  $('msg').textContent = ok ? 'Ábrelo con Google Earth' : 'No se pudo descargar el archivo';
});
function drawLuna() {
  const t = tg(), s = subj(), p = place(), FX = fxOn(), loc = FX ? {lat: FX.lat, lon: FX.lon, tz: zoneFor(FX), name: 'tu punto'} : s ? {...s, tz: s.tz || zoneFor(s)} : p;
  const AL = m => FX ? fixedRes(s, FX, m) : align(s, m);
  const tz = loc.tz, T = tf(tz), D = df(tz), o = new A.Observer(loc.lat, loc.lon, 30), [name, art] = TG[t];
  const set = (i, v) => { $(i).textContent = v; };
  let res = null, rows = [], head, title = name, frac = 0, extra = '', rowAttr = 'a', selVal = null, dr = null, noCross = false;
  if (FX && (t === 'moon' || t === 'sun')) {
    const date = $('lFecha').value, body = TG[t][2]; if (!date) return;
    const t0 = midnight(date, tz); let opts = [];
    if (s) opts = crossDay(body, o, bearing(FX.lat, FX.lon, s.lat, s.lon), t0).filter(x => x.alt > -1).map(x => ({...x, lb: `${T(x.d)} · pasa por el sujeto a ${nf(x.alt)}°`}));
    else for (const [dir, nm] of [[1, 'Salida'], [-1, 'Puesta']]) { const e = A.SearchRiseSet(body, o, dir, t0, 1); if (e && e.date < new Date(t0.getTime() + 864e5)) opts.push({d: e.date, ...hor(body, e.date, o), lb: `${nm} · ${T(e.date)}`}); }
    opts.sort((x, y) => x.d - y.d);
    const okey = t + date + '|' + opts.map(x => x.d.getTime()).join(',');
    let sel = $('lMomF').value;
    if (FXS.fT != null) { const nr = opts.map((x, i) => [i, Math.abs(x.d - FXS.fT)]).sort((x, y) => x[1] - y[1])[0]; if (nr && nr[1] < 60 * 6e4) sel = 'c' + nr[0]; else { sel = 'h'; $('lHoraF').value = hm(new Date(FXS.fT), tz); } FXS.fT = null; }
    else if (FXS.okey !== okey) sel = opts.length ? 'c0' : 'h';
    FXS.okey = okey;
    $('lMomF').innerHTML = opts.map((x, i) => `<option value="c${i}">${x.lb}</option>`).join('') + '<option value="h">Hora concreta…</option>';
    $('lMomF').value = sel; if ($('lMomF').value !== sel) $('lMomF').value = 'h';
    fxVis();
    let m;
    if ($('lMomF').value === 'h') { const [hh, mi] = ($('lHoraF').value || '21:00').split(':').map(Number), d = new Date(t0.getTime() + (hh * 60 + mi) * 6e4); m = {d, ...hor(body, d, o)}; }
    else m = opts[+$('lMomF').value.slice(1)];
    res = fixedRes(s, FX, {d: m.d, alt: m.alt, az: m.az, dist: m.dist, body, r: radOf(body, m.dist)}); dr = drift(res, o);
    title = (t === 'sun' ? 'Sol' : 'Luna') + ' desde tu punto'; rowAttr = 'x'; noCross = !!s && !opts.length;
    head = ['Fecha', 'Hora', 'Altura', 'Sobre la punta', 'Luz', 'Luna'];
    rows = s ? nextAligns(body, FX, s, tz, date) : [];
    if (t === 'sun') extra = ' Nunca mires el sol por el visor con teleobjetivo: encuadra con la pantalla y protege el sensor.';
  } else if (t === 'moon' || t === 'sun') {
    const date = $('lFecha').value, mode = $('lModo').value, alt = +$('lAlt').value, body = TG[t][2];
    $('lAltv').textContent = nf(alt) + '°'; if (!date) return;
    const tr = track(loc, body, mode, date);
    const mk = a => { const m = tr && at(tr, a); return m ? AL({...m, body, r: radOf(body, m.dist)}) : null; };
    res = mk(alt); if (res) dr = {daz: res.daz, dir: res.dir};
    rows = tr ? ALTS.map(a => [a, mk(a)]).filter(([, r]) => r && !r.bad) : []; selVal = alt;
    head = ['Altura', 'Hora', 'Luz', 'Distancia', name + '/sujeto', 'Ubicación'];
    title = (mode === 'rise' ? 'Salida' : 'Puesta') + (t === 'sun' ? ' del sol' : ' de la luna');
    if (t === 'sun') extra = ' Nunca mires el sol por el visor con teleobjetivo: encuadra con la pantalla y protege el sensor.';
  } else if (t === 'ecl') {
    const e = curEv('eclipse');
    if (e) {
      const i = +$('lFase').value || 0, ph = e.ph[i] || e.ph[0];
      const mk = x => { const m = posAt(x[1], o); return m ? AL({d: x[1], ...m, r: radOf(m.body, m.dist)}) : null; };
      res = mk(ph); frac = ph[2]; title = e.title; rowAttr = 'f'; selVal = i;
      if (res) dr = drift(res, o);
      rows = e.ph.map((x, j) => [j, mk(x), x[0]]).filter(([, r]) => r && !r.bad && r.alt > -1);
      head = ['Fase', 'Hora', 'Luz', 'Altura', 'Distancia', 'Ubicación'];
      extra = ' ' + e.det.replace(/<[^>]+>/g, '') + (e.body === 'Sun' ? ' Filtro solar en todo momento salvo durante la totalidad.' : /total/.test(e.title) ? ' La luna en totalidad es muy oscura: sube varios pasos la exposición.' : /parcial/.test(e.title) ? ' La parte en sombra es mucho más oscura que la iluminada: haz horquillado.' : ' En un eclipse penumbral el oscurecimiento es sutil: compáralo con una foto de la luna antes de empezar.');
    }
  } else {
    const B = tmBase();
    if (B) {
      if (prefs.tmKey !== B.key) {
        let best = B.best;
        if (!best) { const pts = mwScan(o, B.noon, 10), ok = pts.filter(q => q.ok); const pool = ok.length ? ok : pts.filter(q => q.s < -12 && q.a > 0); const b2 = pool.sort((a, c) => c.a - a.a)[0]; best = b2 ? b2.d : new Date(B.noon.getTime() + 12 * 36e5); }
        $('lHora').value = Math.round((best - B.noon) / 6e4 / 5) * 5; prefs.tmKey = B.key;
      }
      const d = new Date(B.noon.getTime() + +$('lHora').value * 6e4), m = posAt(d, o);
      $('lHorav').textContent = D(d) + ' · ' + T(d);
      if (m) { res = AL({d, ...m, r: 0}); dr = drift(res, o); }
      rowAttr = 'm'; selVal = +$('lHora').value;
      for (let mm = 0; mm < 1440; mm += 30) {
        const dd = new Date(B.noon.getTime() + mm * 6e4), q = posAt(dd, o), sa = hor('Sun', dd, o).alt;
        if (q && q.alt > 3 && sa < -12) { const r2 = AL({d: dd, ...q, r: 0}); if (r2 && !r2.bad) { const mh = hor('Moon', dd, o); r2.moon = mh.alt > 0 ? Math.round(mh.alt) + '°' : 'bajo'; rows.push([mm, r2]); } }
      }
      head = ['Hora', 'Luz', 'Altura', 'Azimut', 'Luna', 'Distancia', 'Ubicación'];
      const c = cam(), npf = (35 * ap() + 30 * c.sw / c.px * 1000) / focal(), il = A.Illumination('Moon', d).phase_fraction, mup = hor('Moon', d, o).alt > 0;
      if (t === 'met') { const e = curEv('meteoros'); title = e.title; extra = ` ${e.det.replace(/<[^>]+>/g, '')} Apunta a unos 40–60° del radiante y a media altura: ahí las estelas salen más largas. Dispara en continuo con el intervalómetro; con ${focal()} mm a f/${ap()} no pases de ${fmtS(npf)} (regla NPF).`; }
      else {
        const mr = A.SearchRiseSet('Moon', o, 1, B.noon, 1), ms = A.SearchRiseSet('Moon', o, -1, B.noon, 1), okp = mwScan(o, B.noon, 10).filter(q => q.ok);
        const mh = hor('Moon', d, o), sep = res ? Math.round(deg(Math.acos(Math.max(-1, Math.min(1, dot(worldVec(mh.az, mh.alt), worldVec(res.az, res.alt))))))) : null;
        const inN = x => x && x.date > B.noon && x.date < new Date(B.noon.getTime() + 864e5);
        extra = ' ' + (okp.length ? `Ventana ideal, con el núcleo alto y sin luna: de ${T(okp[0].d)} a ${T(okp[okp.length - 1].d)}.` : 'Esta noche no hay ventana con el núcleo alto y sin luna.')
          + ` La luna, al ${Math.round(il * 100)} %,` + (inN(mr) ? ` sale a las ${T(mr.date)}` : '') + (inN(mr) && inN(ms) ? ' y' : '') + (inN(ms) ? ` se pone a las ${T(ms.date)}` : '') + (!inN(mr) && !inN(ms) ? (mup ? ' está toda la noche sobre el horizonte' : ' no sale esta noche') : '') + '.'
          + (mup && sep != null ? ` A esta hora está a ${sep}° del núcleo${il > 0.3 && sep < 60 ? ', demasiado cerca: aclara el cielo' : ''}.` : '');
        extra += ` Con ${focal()} mm a f/${ap()}, exposición máxima sin trazas de ${fmtS(npf)} (regla NPF); prueba ISO 1600–3200. Para el núcleo entero usa el 16 mm.`;
      }
    }
  }
  visor(s, res, t, frac, o); plano(s, res, name);
  lastLuna = res && !res.bad ? {s, res, t, tz, title} : null;
  for (const id of ['lSave', 'lKml']) $(id).disabled = !lastLuna;
  if (lastLuna) { $('lGcal').href = gcal(curPlan()); $('lSv').href = svUrl(res.la, res.lo, res.az, res.alt); }
  setTimeout(autoTerr, 0); setTimeout(auto3d, 0);
  if (V3D.data && (!lastLuna || (V3D.data.key !== lastLuna.res.d.getTime() && !lastLuna.res.fixed))) { V3D.data = null; }
  $('lAuto').hidden = !ONLINE || !s || $('lAutoT').checked; $('lAutoL').hidden = !ONLINE; $('lElev').hidden = ONLINE || !lastLuna || !s;
  if (lastLuna && s) $('lElev').href = elevUrl([[s.lat, s.lon], [res.la, res.lo]]);
  $('rAzL').textContent = 'Azimut de ' + art;
  $('rDistL').textContent = s ? 'Distancia al sujeto' : 'Altura sobre el horizonte';
  $('rRatioL').textContent = s && res && res.r ? name + ' respecto al sujeto' : 'Luna';
  if (res && !res.bad) {
    set('rHora', T(res.d)); set('rAz', nf(res.az) + '°'); set('rDist', s ? nf(res.dm / 1000) + ' km' : nf(res.alt) + '°');
    const il = Math.round(A.Illumination('Moon', res.d).phase_fraction * 100), mup = hor('Moon', res.d, o).alt > 0;
    set('rRatio', s && res.r ? Math.round(res.ratio * 100) + ' %' : `${il} % ${mup ? 'arriba' : 'bajo el horizonte'}`);
    set('rLuz', luz(res.sun.alt)); set('rSol', 'Sol a ' + nf(res.sun.alt) + '°');
    set('rPos', s ? res.la.toFixed(5) + ', ' + res.lo.toFixed(5) : p.name);
    $('rMap').href = 'https://www.google.com/maps/search/?api=1&query=' + res.la.toFixed(5) + ',' + res.lo.toFixed(5);
    const mv = s && dr ? res.dm * Math.tan(rad(dr.daz)) : 0;
    const hint = s && s.elev != null && !(+$('lDesn').value) ? ` Ojo: la base del sujeto está a ${s.elev} m sobre el mar; pon en Desnivel cuánto más bajo está tu punto${ONLINE ? ' o pulsa Calcular con el terreno' : ''}.` : '';
    const bart = res.body === 'Sun' ? 'el sol' : res.body === 'Moon' ? 'la luna' : art;
    const dAz = res.caz != null ? ((res.az - res.caz + 540) % 360) - 180 : 0, Bt = bart[0].toUpperCase() + bart.slice(1);
    const rel = res.alt + (res.r || 0) < 0 ? `${Bt} está bajo el horizonte a esa hora.` : Math.abs(dAz) <= (res.r || 0) + 0.3 ? `${Bt} pasa justo por el rumbo del sujeto, ${res.off > (res.r || 0) + 0.2 ? nf(res.off) + '° por encima de la punta' : res.off < -(res.r || 0) ? 'por detrás de él (tapado)' : (bart.startsWith('la') ? 'apoyada' : 'apoyado') + ' en la punta'}.` : `${Bt} queda ${nf(Math.abs(dAz))}° a la ${dAz > 0 ? 'derecha' : 'izquierda'} del sujeto y ${nf(Math.abs(res.alt - (res.top || 0)))}° ${res.alt > (res.top || 0) ? 'por encima' : 'por debajo'} de su punta.`;
    const geoF = s ? `Desde tu punto, ${esc(s.name.split(' (')[0])} está a ${nf(res.dm / 1000)} km, rumbo ${Math.round(res.caz)}°; su punta a ${nf(res.top)}° de altura (ocupa ${nf(res.top - res.bot)}°). ${res.top < 0 ? 'Estás más alto que el sujeto y lo ves por debajo del horizonte: la luna o el sol nunca se apoyarán en él desde aquí; busca un punto más bajo o más alejado. ' : ''}${rel}${noCross ? ` Ese día ${bart} no pasa por el rumbo del sujeto con el cielo a la vista: abajo tienes las próximas alineaciones.` : ''}` : `${name}: ${nf(res.alt)}° de altura, azimut ${nf(res.az)}°.`;
    const geo = res.fixed ? geoF : s ? `El sujeto mide ${nf(res.top)}° de alto en el encuadre${res.r ? ` y ${bart} ${nf(2 * res.r, 2)}°` : ''}. Margen: a esa distancia ${bart} se desplaza unos ${Math.round(mv)} m por minuto; si llegas tarde, muévete esa distancia por minuto hacia la ${dr ? dr.dir : 'izquierda'}.` : `${name}: ${nf(res.alt)}° de altura, azimut ${nf(res.az)}°.`;
    set('rNota', `${D(res.d)}. ${geo}` + extra + hint);
  } else {
    for (const i of ['rHora', 'rAz', 'rDist', 'rRatio', 'rLuz', 'rPos']) set(i, '–');
    set('rNota', res && res.bad === 'alto' ? `A esa hora ${art} está a ${nf(res.alt)}°: para alinearlo con el sujeto tendrías que ponerte casi a sus pies. Elige un momento en que esté más bajo (tabla de abajo) o fotografíalo sin sujeto.` + extra : res && res.bad ? `Con este sujeto ${art} queda demasiado bajo: sube la altura, elige otro momento o cambia el encaje.` : t === 'mw' ? 'A esa hora el núcleo no está sobre el horizonte.' : 'En ese momento no está sobre el horizonte.' + extra);
  }
  $('tbh').innerHTML = '<tr>' + head.map(h => `<th>${h}</th>`).join('') + '</tr>';
  $('tbT').textContent = rowAttr === 'x' ? 'Próximas alineaciones desde tu punto' : t === 'moon' || t === 'sun' ? 'Todas las opciones de ese día' : t === 'ecl' ? 'Fases del eclipse' : 'A lo largo de la noche';
  $('tbC').textContent = rowAttr === 'x' ? `Días en que ${art} pasa por la punta del sujeto visto desde tu punto (próximos 12 meses). Toca una fila para verla.` : 'Toca una fila para verla en el visor. Con la luna o el sol bajos te alejas más y se ven más grandes respecto al sujeto, pero más obstáculos pueden taparlos.';
  const Dx = d => d.toLocaleDateString('es-ES', {timeZone: tz, weekday: 'short', day: 'numeric', month: 'short'});
  if (rowAttr === 'x') rows = rows ? rows.map(r => [r.d.getTime(), r]) : null;
  $('tb').innerHTML = (rows || []).map(([v, r, lb]) => {
    if (rowAttr === 'x') return `<tr data-x="${v}" class="${res && Math.abs(res.d - v) < 6e4 ? 'sel' : ''}"><td>${Dx(r.d)}</td><td>${T(r.d)}</td><td>${nf(r.alt)}°</td><td>${r.off >= 0 ? '+' : ''}${nf(r.off)}°</td><td>${luz(r.sa)}</td><td>${r.il != null ? Math.round(r.il * 100) + ' %' : '–'}</td></tr>`;
    const c = r.la.toFixed(5) + ',' + r.lo.toFixed(5), loc2 = s ? `<a href="https://www.google.com/maps/search/?api=1&query=${c}" target="_blank" rel="noopener">${c}</a>` : '–', dist = s ? nf(r.dm / 1000) + ' km' : '–', sel = v === selVal ? 'sel' : '';
    if (rowAttr === 'a') return `<tr data-a="${v}" class="${sel}"><td>${nf(v)}°</td><td>${T(r.d)}</td><td>${luz(r.sun.alt)}</td><td>${dist}</td><td>${r.r && s ? Math.round(r.ratio * 100) + ' %' : '–'}</td><td>${loc2}</td></tr>`;
    if (rowAttr === 'f') return `<tr data-f="${v}" class="${sel}"><td>${lb}</td><td>${T(r.d)}</td><td>${luz(r.sun.alt)}</td><td>${nf(r.alt)}°</td><td>${dist}</td><td>${loc2}</td></tr>`;
    return `<tr data-m="${v}" class="${Math.abs(v - selVal) < 15 ? 'sel' : ''}"><td>${T(r.d)}</td><td>${luz(r.sun.alt)}</td><td>${nf(r.alt)}°</td><td>${Math.round(r.az)}°</td><td>${r.moon}</td><td>${dist}</td><td>${loc2}</td></tr>`;
  }).join('') || `<tr><td colspan="7">${rowAttr === 'x' ? (!s ? 'Elige un sujeto para buscar alineaciones.' : NX.done ? `Ninguna en los próximos 12 meses: ${art} nunca pasa por la punta del sujeto desde aquí. Prueba otro punto.` : 'Buscando las próximas alineaciones…') : `Sin opciones con ${art} sobre el horizonte.`}</td></tr>`;
  for (const c of document.querySelectorAll('#tb td')) delete c.dataset.l;
  lab();
}
$('fLuna').addEventListener('input', drawLuna);
$('fLuna').addEventListener('change', drawLuna);
$('tb').addEventListener('click', e => {
  if (e.target.closest('a')) return; const tr = e.target.closest('tr'); if (!tr) return;
  if (tr.dataset.x) { const d = new Date(+tr.dataset.x), tz = lastLuna ? lastLuna.tz : place().tz; $('lFecha').value = d.toLocaleDateString('sv-SE', {timeZone: tz}); FXS.fT = d.getTime(); }
  else if (tr.dataset.a) $('lAlt').value = tr.dataset.a; else if (tr.dataset.f) { $('lFase').value = tr.dataset.f; prefs.fase = +tr.dataset.f; } else if (tr.dataset.m) $('lHora').value = tr.dataset.m; else return;
  drawLuna(); $('visor').scrollIntoView({behavior: 'smooth', block: 'start'});
});
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('rPos').textContent); $('msg').textContent = 'Copiadas'; }
  catch (e) { $('msg').textContent = 'No se pudo copiar: selecciónalas a mano'; }
});
function goPlan(opt) {
  prefs.tg = opt.tg; if (opt.ecl != null) { prefs.ecl = opt.ecl; prefs.fase = opt.fase ?? null; } if (opt.met != null) prefs.met = opt.met;
  if (opt.date) $('lFecha').value = opt.date; if (opt.mode) { prefs.mode = opt.mode; }
  if (opt.mwdate) $('lFechaMw').value = opt.mwdate;
  prefs.tmKey = opt.hora != null ? null : ''; savePrefs(); lunaUI();
  if (opt.hora != null) { $('lHora').value = opt.hora; const B = tmBase(); if (B) prefs.tmKey = B.key; }
  location.hash === '#luna' ? drawLuna() : (location.hash = 'luna');
}

/* ================= SOL Y LUNA ================= */
function efemUI() {
  const ps = items('place');
  if (prefs.place !== 'custom' && !(prefs.place === 'gps' && prefs.gps) && !ps.find(p => p.id === prefs.place)) prefs.place = ps[0] && ps[0].id;
  const html = (prefs.gps ? `<option value="gps"${prefs.place === 'gps' ? ' selected' : ''}>Mi posición (GPS)</option>` : '') + ps.map(p => `<option value="${esc(p.id)}"${p.id === prefs.place ? ' selected' : ''}>${esc(p.name)}</option>`).join('') + `<option value="custom"${prefs.place === 'custom' ? ' selected' : ''}>Coordenadas de Cielo…</option>`;
  for (const id of ['eLug', 'cLug', 'hgLug', 'raLug', 'poLug']) $(id).innerHTML = html;
}
for (const id of ['eLug', 'cLug', 'hgLug', 'raLug', 'poLug']) $(id).addEventListener('change', () => { prefs.place = $(id).value; savePrefs(); efemUI(); lunaUI(); RA.key = ''; draw(); });
function place() {
  if (prefs.place === 'gps' && prefs.gps) { const p = {id: 'gps', name: 'Mi posición', lat: prefs.gps.lat, lon: prefs.gps.lon}; p.tz = zoneFor(p); return p; }
  if (prefs.place === 'custom') { const p = {name: 'Coordenadas', lat: +$('eLat').value, lon: +$('eLon').value}; p.tz = zoneFor(p); return p; }
  const p = byId('place', prefs.place); return {...p, tz: p.tz || zoneFor(p)};
}
function drawEfem() {
  $('fEf').classList.toggle('custon', prefs.place === 'custom');
  const p = place(), date = $('eFecha').value;
  if (!date || !isFinite(p.lat) || !isFinite(p.lon)) return;
  const o = new A.Observer(p.lat, p.lon, 30), t0 = midnight(date, p.tz), T = tf(p.tz);
  const day = 864e5;
  const alt = (dir, a) => { const r = A.SearchAltitude('Sun', o, dir, t0, 1, a); return r && r.date < new Date(t0.getTime() + day) ? r.date : null; };
  const rs = (b, dir) => { const r = A.SearchRiseSet(b, o, dir, t0, 1); return r && r.date < new Date(t0.getTime() + day) ? r.date : null; };
  const sr = rs('Sun', 1), ss = rs('Sun', -1);
  const noon = A.SearchHourAngle('Sun', o, 0, t0).time.date;
  const az = (b, d) => d ? ' · ' + Math.round(hor(b, d, o).az) + '°' : '';
  const span = (a, b) => a && b ? `${T(a)}–${T(b)}` : '–';
  const S = [
    ['Noche astronómica termina', T(alt(1, -18))],
    ['Hora azul', span(alt(1, -6), alt(1, -4))],
    ['Hora dorada', span(alt(1, -4), alt(1, 6))],
    ['Salida del sol', T(sr) + az('Sun', sr)],
    ['Mediodía solar', T(noon) + ' · ' + nf(hor('Sun', noon, o).alt) + '° de altura'],
    ['Puesta del sol', T(ss) + az('Sun', ss)],
    ['Hora dorada', span(alt(-1, 6), alt(-1, -4))],
    ['Hora azul', span(alt(-1, -4), alt(-1, -6))],
    ['Noche astronómica empieza', T(alt(-1, -18))],
    ['Duración del día', sr && ss ? (() => { const m = Math.round((ss - sr) / 6e4); return Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; })() : '–']
  ];
  $('evSol').innerHTML = S.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  const mr = rs('Moon', 1), ms = rs('Moon', -1), mid = new Date(t0.getTime() + day / 2);
  const il = A.Illumination('Moon', mid), ph = A.MoonPhase(mid), dk = A.GeoMoon(mid).Length() * AU;
  const L = [
    ['Salida', mr ? T(mr) + az('Moon', mr) : 'No sale este día'],
    ['Puesta', ms ? T(ms) + az('Moon', ms) : 'No se pone este día'],
    ['Fase', phaseName(ph)],
    ['Iluminación', Math.round(il.phase_fraction * 100) + ' %'],
    ['Distancia', Math.round(dk).toLocaleString('es-ES') + ' km'],
    ['Diámetro aparente', nf(2 * deg(Math.asin(1737.4 / dk)) * 60) + '′']
  ];
  $('evLuna').innerHTML = L.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  // línea de tiempo
  const W = fitW('tline', 150), pad = 24, w = W - 2 * pad, step = W < 600 ? 6 : 3; let bands = '', moon = '';
  for (let m = 0; m < 1440; m += 10) {
    const d = new Date(t0.getTime() + m * 6e4), x = pad + w * m / 1440;
    bands += `<rect x="${x}" y="40" width="${w / 144 + 0.6}" height="60" fill="${luzC(hor('Sun', d, o).alt)}"/>`;
    if (hor('Moon', d, o).alt > 0) moon += `<rect x="${x}" y="108" width="${w / 144 + 0.6}" height="8" fill="#f4efe0"/>`;
  }
  let ticks = '';
  for (let h = 0; h <= 24; h += step) { const x = pad + w * h / 24; ticks += `<line x1="${x}" y1="36" x2="${x}" y2="120" stroke="#9aa8cc" stroke-opacity=".25"/><text x="${x}" y="140" fill="#9aa8cc" font-family="${FONT}" font-size="14" text-anchor="middle">${String(h).padStart(2, '0')}h</text>`; }
  const mk = (d, lbl) => { if (!d) return ''; const x = pad + w * (d - t0) / day; return `<line x1="${x}" y1="34" x2="${x}" y2="100" stroke="#fff" stroke-width="1.5"/><text x="${x}" y="26" fill="#fff" font-family="${FONT}" font-size="13" text-anchor="middle">${lbl} ${T(d)}</text>`; };
  $('tline').innerHTML = bands + moon + ticks + mk(sr, 'Sale') + mk(ss, 'Pone');
  // fases
  let q = A.SearchMoonQuarter(t0), rows = '';
  const QN = ['Luna nueva', 'Cuarto creciente', 'Luna llena', 'Cuarto menguante'];
  for (let i = 0; i < 6; i++) {
    const d = q.time.date, dist = A.GeoMoon(q.time).Length() * AU;
    const sup = (q.quarter === 0 || q.quarter === 2) && dist < 361800;
    rows += `<tr><td>${QN[q.quarter]}</td><td>${df(p.tz)(d)} · ${T(d)}</td><td>${Math.round(dist).toLocaleString('es-ES')} km</td><td>${sup ? '<b style="color:var(--acc)">Superluna</b>' : ''}</td></tr>`;
    q = A.NextMoonQuarter(q);
  }
  $('fases').innerHTML = rows;
  drawVL(p, o, t0, T);
  lab();
}
function mwScan(o, start, step) {
  const pts = [];
  for (let m = 0; m <= 1440; m += step) {
    const d = new Date(start.getTime() + m * 6e4);
    const g = A.Horizon(d, o, 17.761, -29.008, 'normal'), s = hor('Sun', d, o).alt;
    let ok = s < -18 && g.altitude > 10;
    if (ok) { const mo = hor('Moon', d, o).alt; ok = mo < 0 || A.Illumination('Moon', d).phase_fraction < 0.25; }
    pts.push({d, a: g.altitude, az: g.azimuth, s, ok});
  }
  return pts;
}
function drawVL(p, o, t0, T) {
  const start = new Date(t0.getTime() + 12 * 36e5), W = fitW('vl', 220), pad = 24, w = W - 2 * pad, H = 220, top = 20, bot = 180;
  const pts = mwScan(o, start, 10);
  const y = a => bot - (Math.max(-10, Math.min(60, a)) + 10) / 70 * (bot - top);
  const x = i => pad + w * i / (pts.length - 1);
  let sh = '';
  pts.forEach((p2, i) => { sh += `<rect x="${x(i)}" y="${top}" width="${w / 144 + 0.6}" height="${bot - top}" fill="${p2.ok ? '#A883F2' : luzC(p2.s)}" fill-opacity="${p2.ok ? 0.35 : 1}"/>`; });
  const line = pts.map((p2, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p2.a).toFixed(1)}`).join('');
  let tk = '';
  for (let h = 0; h <= 24; h += W < 600 ? 6 : 3) { const xx = pad + w * h / 24; tk += `<text x="${xx}" y="205" fill="#9aa8cc" font-family="${FONT}" font-size="14" text-anchor="middle">${String((h + 12) % 24).padStart(2, '0')}h</text>`; }
  $('vl').innerHTML = sh + `<line x1="${pad}" y1="${y(0)}" x2="${W - pad}" y2="${y(0)}" stroke="#9aa8cc" stroke-dasharray="4 4"/><text x="${pad + 4}" y="${y(0) - 6}" fill="#9aa8cc" font-family="${FONT}" font-size="13">Horizonte</text><path d="${line}" fill="none" stroke="#f4efe0" stroke-width="2.5"/>` + tk;
  const ok = pts.filter(p2 => p2.ok);
  if (ok.length) {
    const best = ok.reduce((a, b) => b.a > a.a ? b : a);
    $('vlTxt').textContent = `Núcleo visible en cielo oscuro de ${T(ok[0].d)} a ${T(ok[ok.length - 1].d)}. Mejor momento hacia las ${T(best.d)}, a ${Math.round(best.a)}° de altura y azimut ${Math.round(best.az)}°.`;
  } else {
    const dark = pts.filter(p2 => p2.s < -18), up = dark.filter(p2 => p2.a > 10);
    $('vlTxt').textContent = !dark.length ? 'Esta noche no llega a oscurecer del todo.' : !up.length ? 'Esta noche el núcleo de la Vía Láctea no está sobre el horizonte en cielo oscuro. En latitudes como la tuya, la temporada va de febrero (de madrugada) a octubre (al anochecer).' : 'El núcleo está alto de noche, pero la luna ilumina demasiado el cielo.';
  }
}
$('fEf').addEventListener('input', drawEfem);
$('fEf').addEventListener('change', drawEfem);

/* ================= PROFUNDIDAD DE CAMPO ================= */
const sFromSlider = v => 0.1 * Math.pow(10, v / 1000 * 4); // 0,1 m a 1000 m
const sliderFromS = s => Math.round(Math.log10(s / 0.1) / 4 * 1000);
function dof(f, N, c, sM) {
  const s = sM * 1000, H = f * f / (N * c) + f;
  const n = s * (H - f) / (H + s - 2 * f);
  const fa = s < H ? s * (H - f) / (H - s) : Infinity;
  return {H: H / 1000, n: n / 1000, f: fa / 1000};
}
function drawPdc(src) {
  const c = cam(), f = focal(), N = ap();
  let s = +$('pSn').value;
  if (src === 'slider') { s = +sFromSlider(+$('pS').value).toPrecision(3); $('pSn').value = s; }
  else if (s > 0) $('pS').value = sliderFromS(s);
  const l = lens(); if (s < l.mfd) s = l.mfd;
  $('pSv').textContent = fmtD(s);
  const r = dof(f, N, c.coc, s);
  $('pNear').textContent = fmtD(r.n); $('pFar').textContent = fmtD(r.f);
  $('pTot').textContent = isFinite(r.f) ? fmtD(r.f - r.n) : '∞';
  $('pH').textContent = fmtD(r.H); $('pH2').textContent = fmtD(r.H / 2);
  $('pCap').textContent = `${c.name} con ${f} mm a f/${N}, enfocando a ${fmtD(s)}. Círculo de confusión de ${c.coc} mm.` + (s <= l.mfd + 1e-9 && +$('pSn').value < l.mfd ? ` Este objetivo no enfoca a menos de ${fmtD(l.mfd)}.` : '');
  // barra
  const W = fitW('pBar', 120), pad = 30, w = W - 2 * pad, lg = d => pad + w * Math.max(0, Math.min(1, Math.log10(Math.max(d, 0.1) / 0.1) / 4));
  const x1 = lg(r.n), x2 = isFinite(r.f) ? lg(r.f) : W - pad, xs = lg(s);
  let tk = '';
  for (const d of W < 600 ? [0.1, 1, 10, 100, 1000] : [0.1, 0.3, 1, 3, 10, 30, 100, 300, 1000]) tk += `<line x1="${lg(d)}" y1="56" x2="${lg(d)}" y2="80" stroke="#9aa8cc" stroke-opacity=".4"/><text x="${lg(d)}" y="104" fill="#9aa8cc" font-family="${FONT}" font-size="14" text-anchor="middle">${d < 1 ? d * 100 + ' cm' : d + ' m'}</text>`;
  $('pBar').innerHTML = `<rect x="${pad}" y="60" width="${w}" height="16" fill="#0c1428"/><rect x="${x1}" y="60" width="${Math.max(2, x2 - x1)}" height="16" fill="#A883F2"/>${tk}<line x1="${xs}" y1="44" x2="${xs}" y2="84" stroke="#fff" stroke-width="2"/><text x="${xs}" y="36" fill="#fff" font-family="${FONT}" font-size="14" text-anchor="middle">Enfoque ${fmtD(s)}</text>${!isFinite(r.f) ? `<text x="${W - pad}" y="36" fill="#A883F2" font-family="${FONT}" font-size="14" text-anchor="end">hasta ∞</text>` : ''}`;
  // tabla por diafragma
  const m = maxAp(l, f) - 0.05;
  $('pTab').innerHTML = NFULL.filter(n => n >= m).map(n => { const q = dof(f, n, c.coc, s); return `<tr class="${n === N ? 'sel' : ''}"><td>f/${n}</td><td>${fmtD(q.n)}</td><td>${fmtD(q.f)}</td><td>${isFinite(q.f) ? fmtD(q.f - q.n) : '∞'}</td><td>${fmtD(q.H)}</td></tr>`; }).join('');
  // hiperfocales
  const fl = l.fmin === l.fmax ? [l.fmin] : [...new Set([l.fmin, ...[18, 24, 30, 35, 50, 70, 85, 100, 135, 150, 200, 300].filter(x => x > l.fmin && x < l.fmax), l.fmax])];
  const ns = NFULL.filter(n => n >= l.nw - 0.05);
  $('hTab').innerHTML = `<thead><tr><th>Focal</th>${ns.map(n => `<th>f/${n}</th>`).join('')}</tr></thead><tbody>` + fl.map(ff => `<tr class="${ff === f ? 'sel' : ''}"><td>${ff} mm</td>${ns.map(n => n < maxAp(l, ff) - 0.05 ? '<td>–</td>' : `<td>${fmtD(dof(ff, n, c.coc, 1).H)}</td>`).join('')}</tr>`).join('') + '</tbody>';
  lab();
}
$('pS').addEventListener('input', () => drawPdc('slider'));
$('pSn').addEventListener('input', () => drawPdc('num'));

/* ================= EXPOSICIÓN ================= */
function expoUI() {
  $('x1N').innerHTML = opts(NS, v => 'f/' + v, 8); $('x2N').innerHTML = opts(NS, v => 'f/' + v, 4);
  $('x1T').innerHTML = opts(TS, fmtS, 1 / 125); $('x2T').innerHTML = opts(TS, fmtS, 1 / 500);
  $('x1I').innerHTML = opts(ISOS, v => v, 100); $('x2I').innerHTML = opts(ISOS, v => v, 100);
  $('ndT').innerHTML = opts(TS, fmtS, 1 / 60);
  $('ndS').innerHTML = opts([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 20], v => `${v} pasos · ND${Math.round(2 ** v)}`, 10);
  $('ndList').innerHTML = [[3, 'ND8'], [6, 'ND64'], [10, 'ND1000'], [15, 'ND32000']].map(([v, n]) => `<button type="button" data-s="${v}">${n}</button>`).join('');
  $('luI').innerHTML = opts(ISOS, v => v, 100);
}
function drawExpo() {
  const N1 = +$('x1N').value, t1 = +$('x1T').value, I1 = +$('x1I').value, mode = $('xCalc').value;
  let N2 = +$('x2N').value, t2 = +$('x2T').value, I2 = +$('x2I').value;
  for (const [k, id] of [['N', 'lx2N'], ['t', 'lx2T'], ['I', 'lx2I']]) $(id).hidden = k === mode;
  let txt;
  if (mode === 't') { t2 = t1 * (N2 / N1) ** 2 * (I1 / I2); txt = fmtS(t2) + (t2 > 30 ? ' (modo Bulb)' : t2 < 1 / 6000 ? ' (más rápida que el obturador)' : ''); }
  else if (mode === 'N') { N2 = N1 * Math.sqrt((t2 / t1) * (I2 / I1)); txt = 'f/' + nf(N2) + ' → usa f/' + near(NS, N2); }
  else { I2 = I1 * (N2 / N1) ** 2 * (t1 / t2); txt = 'ISO ' + Math.round(I2) + ' → usa ' + near(ISOS, I2); }
  $('xRes').textContent = txt;
  const ev = Math.log2(N1 * N1 / t1) - Math.log2(I1 / 100);
  $('xEv').textContent = `Luz de la escena: EV ${nf(ev)} a ISO 100.` + (mode === 'I' && I2 > 1600 ? ' En la NX300M el ruido crece mucho por encima de ISO 1600.' : '');
  // ND
  const tb = +$('ndT').value, st = +$('ndS').value, tn = tb * 2 ** st;
  $('ndRes').textContent = fmtS(tn);
  $('ndCap').textContent = tn > 30 ? 'Por encima de 30 s: modo Bulb con el intervalómetro.' : 'Puedes ponerla directamente en la cámara: ' + fmtS(near(TS, tn)) + '.';
  for (const b of $('ndList').children) b.classList.toggle('on', +b.dataset.s === st);
  // Luna
  const I = +$('luI').value, off = +$('luF').value + +$('luA').value, N = ap();
  const t11 = 2 ** off / I, tN = t11 * (N / 11) ** 2;
  $('luRes').textContent = `f/11 · ${fmtS(near(TS, t11))} · ISO ${I}`;
  $('luCap').textContent = `Con tu diafragma actual (f/${N}): ${fmtS(near(TS, tN))}. Es un punto de partida: revisa el histograma y protege las altas luces.` + (tN > 1 / 60 && focal() > 100 ? ' A esta focal, más lenta de 1/60 la luna puede salir movida; sube el ISO.' : '');
  // Estrellas
  const c = cam(), f = focal(), p = c.sw / c.px * 1000;
  $('stNpf').textContent = fmtS((35 * N + 30 * p) / f);
  $('st500').textContent = fmtS(500 / (f * crop(c)));
  $('stCap').textContent = `${c.name} (píxel de ${nf(p, 2)} µm), ${f} mm a f/${N}. Para estrellas puntuales usa el angular más luminoso que tengas.`;
}
$('ndList').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('ndS').value = b.dataset.s; drawExpo(); });
for (const id of ['fEq', 'fNd', 'fLu']) { $(id).addEventListener('change', drawExpo); $(id).addEventListener('input', drawExpo); }

/* ================= CAMPO DE VISIÓN ================= */
function drawCampo() {
  const c = cam(), f = focal();
  const fov = x => 2 * deg(Math.atan(x / 2 / f));
  const hf = fov(c.sw), vf = fov(c.sh), dg = fov(Math.hypot(c.sw, c.sh));
  $('cH').textContent = nf(hf) + '°'; $('cV').textContent = nf(vf) + '°'; $('cD').textContent = nf(dg) + '°';
  $('cEq').textContent = Math.round(f * crop(c)) + ' mm';
  const d = +$('cDist').value, sz = +$('cSz').value;
  if (d > 0) {
    const fw = d * c.sw / f, fh = d * c.sh / f;
    $('cFr').textContent = fmtD(fw) + ' × ' + fmtD(fh);
    $('cPct').textContent = sz > 0 ? Math.round(sz / fh * 100) + ' %' : '–';
  }
  const mpx = 0.52 / hf * c.px;
  $('cMoon').textContent = Math.round(mpx) + ' px (' + Math.round(0.52 / vf * 100) + ' % del alto)';
  // comparación de encuadres
  const ls = items('lens'), fs = [...new Set(ls.flatMap(l => l.fmin === l.fmax ? [l.fmin] : [l.fmin, l.fmax]).concat([f]))].sort((a, b) => a - b);
  const fminAll = fs[0], W = 600, H = 400;
  const base = 2 * Math.atan(c.sw / 2 / fminAll);
  let g = `<defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2f66"/><stop offset="0.7" stop-color="#6d78b8"/><stop offset="0.7" stop-color="#0a1122"/><stop offset="1" stop-color="#03060d"/></linearGradient></defs><rect width="600" height="400" fill="url(#cg)"/>`;
  for (const ff of fs) {
    const k = Math.tan(Math.atan(c.sw / 2 / ff)) / Math.tan(base / 2), w = W * k, h = H * k, on = ff === f;
    g += `<rect x="${(W - w) / 2}" y="${(H - h) / 2}" width="${w}" height="${h}" fill="none" stroke="${on ? '#A883F2' : '#e9eefb'}" stroke-width="${on ? 3 : 1.2}" stroke-opacity="${on ? 1 : 0.6}"/>`;
    g += `<text x="${(W - w) / 2 + (w > 90 ? 6 : 0)}" y="${w > 90 ? (H - h) / 2 + 16 : (H + h) / 2 + 16}" fill="${on ? '#A883F2' : '#e9eefb'}" font-family="${FONT}" font-size="13">${ff} mm</text>`;
  }
  const mr = Math.max(1.2, 0.26 / deg(base) * W);
  g += `<circle cx="${W * 0.82}" cy="${H * 0.18}" r="${mr}" fill="#f4efe0"/><text x="${W * 0.82 + mr + 6}" y="${H * 0.18 + 4}" fill="#f4efe0" font-family="${FONT}" font-size="12">Luna</text>`;
  $('cPic').innerHTML = g;
}
$('fCa').addEventListener('input', drawCampo);

/* ================= EQUIPO ================= */
let editing = null;
const EQK = {equipo: ['cam', 'lens'], lugares: ['place'], sujetos: ['subj']};
function drawEquipo() {
  const pp = place(), kinds = EQK[cur] || ['cam', 'lens'];
  const ov = `<div class="eq ov"><h3>Buscar puntos de interés</h3>` + (ONLINE
    ? `<p class="cap">Busca en OpenStreetMap los lugares más destacados: catedrales, iglesias, castillos, torres, faros y cimas (15 km; cimas hasta 30 km). Si OpenStreetMap no tiene la altura, la busco en Wikipedia; si tampoco está, la estimo (≈) y puedes corregirla después.</p><label>Buscar cerca de<select id="ovFrom"><option value="gps"${prefs.ovFrom === 'gps' ? ' selected' : ''}>Mi posición GPS</option><option value="map"${prefs.ovFrom === 'map' ? ' selected' : ''}>El punto del Mapa</option>${items('place').map(q => `<option value="${esc(q.id)}"${prefs.ovFrom === q.id || (!prefs.ovFrom && q.id === prefs.place) ? ' selected' : ''}>${esc(q.name)}</option>`).join('')}</select></label><button type="button" class="btn" id="ovGo">Buscar</button><p class="cap">${esc(ovMsg)}</p>`
      + (ovRes.length ? `<div class="seg" id="ovF">${[['all', 'Todo'], ['edif', 'Edificios'], ['torre', 'Torres'], ['cima', 'Cimas']].map(([v, l]) => `<button type="button" data-ovf="${v}" class="${(prefs.ovF || 'all') === v ? 'on' : ''}">${l} ${v === 'all' ? ovRes.length : ovRes.filter(o => o.cat === v).length}</button>`).join('')}</div>` : '')
      + `<ul>${ovRes.map((o, i) => [o, i]).filter(([o]) => !prefs.ovF || prefs.ovF === 'all' || o.cat === prefs.ovF).map(([o, i]) => `<li><span>${esc(o.name)}<small>${o.lab} · ${o.shape === 'pico' ? Math.round(o.elev) + ' m' : `<button type="button" class="hbtn" data-ovh="${i}" aria-label="Corregir la altura">${(o.est ? '≈' : '') + Math.round(o.h)} m de alto${o.src ? ` (${o.src === 'tú' ? 'puesta por ti' : o.src}${o.how === 'texto' ? ', del texto' : ''})` : ''} ✎</button>`} · a ${nf(o.km)} km</small></span><div><button type="button" class="tb sm" data-ovp="${i}" data-ic="plan" data-l="Plan"></button><button type="button" class="tb sm" data-ovm="${i}" data-ic="map" data-l="Mapa"></button><button type="button" class="tb sm" data-ov="${i}" data-ic="save" data-l="Guardar"></button>${o.cat !== 'cima' ? `<a class="tb sm" href="https://www.google.com/search?q=${encodeURIComponent('qué altura tiene ' + o.name + (o.city ? ' ' + o.city : ''))}" target="_blank" rel="noopener" data-ic="search" data-l="Google"></a>` : ''}${o.url ? `<a class="tb sm ico" href="${esc(o.url)}" target="_blank" rel="noopener" data-ic="link" aria-label="Abrir en Wikipedia" title="Wikipedia"></a>` : ''}</div></li>`).join('')}</ul>`
    : `<p class="cap">La búsqueda automática en OpenStreetMap y la altitud del terreno necesitan conexión directa a internet, que dentro de Claude no hay. Funcionan con PEP abierto como web propia. Mientras, añade sujetos pegando sus coordenadas, o pídeme en el chat los de una zona y te los cargo.</p>`) + '</div>';
  const sorted = k => k !== 'subj' ? items(k) : items(k).map(s => ({...s, _km: hav(pp.lat, pp.lon, s.lat, s.lon)})).sort((a, b) => a._km - b._km);
  $('eqLists').innerHTML = Object.entries(SCHEMA).filter(([k]) => kinds.includes(k)).map(([k, S]) => `<div class="eq"><h3>${S.t}<button type="button" class="sm alt" data-add="${k}">Añadir ${S.one}</button></h3><ul>${sorted(k).map(it => `<li><span>${esc(it.name)}<small>${esc(S.sum(it))}${it._km != null ? ' · a ' + nf(it._km, 0) + ' km de ' + esc(pp.name) : ''}</small></span><div>${k === 'subj' ? `<button type="button" class="tb sm" data-pl="${esc(it.id)}" data-ic="plan" data-l="Planificar"></button><button type="button" class="tb sm" data-mp="${esc(it.id)}" data-ic="map" data-l="Mapa"></button>` : k === 'place' ? `<button type="button" class="tb sm" data-up="${esc(it.id)}" data-ic="${it.id === prefs.place ? 'check' : 'home'}" data-l="${it.id === prefs.place ? 'En uso' : 'Usar'}"></button>` : ''}<button type="button" class="tb sm" data-ed="${esc(it.id)}" data-k="${k}" data-ic="edit" aria-label="Editar"></button><button type="button" class="tb sm" data-del="${esc(it.id)}" data-k="${k}" data-ic="trash" aria-label="Borrar"></button></div></li>`).join('') || '<li><small>Nada aún</small></li>'}</ul></div>`).join('') + (cur === 'sujetos' ? ov : '');
}
function openEd(kind, it) {
  editing = {kind, id: it ? it.id : 'u-' + Date.now().toString(36)};
  const S = SCHEMA[kind];
  $('edT').textContent = (it ? 'Editar ' : 'Añadir ') + S.one;
  $('edF').innerHTML = S.f.map(([k, l, t, o]) => t === 'sel'
    ? `<label>${l}<select id="e-${k}">${o.map(([v, n]) => `<option value="${v}"${it && it[k] === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`
    : `<label>${l}<input id="e-${k}" type="${t === 'numopt' ? 'number' : t}" ${t === 'number' ? 'step="any" required' : t === 'numopt' ? 'step="any"' : 'required'} value="${it && it[k] != null ? esc(it[k]) : ''}"></label>`).join('');
  if (kind === 'subj' || kind === 'place') {
    $('edF').insertAdjacentHTML('afterbegin', `<label style="grid-column:1/-1">Pega unas coordenadas o un enlace largo de Google Maps<input id="e-paste" type="text" placeholder="50.92800, 4.42800"></label>`);
    $('e-paste').addEventListener('input', () => { const c = parseCoords($('e-paste').value); if (c) { $('e-lat').value = c[0]; $('e-lon').value = c[1]; } });
  }
  $('fEd').hidden = false; $('fEd').scrollIntoView({behavior: 'smooth', block: 'start'});
}
$('eqLists').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.add) openEd(b.dataset.add);
  else if (b.dataset.ed) openEd(b.dataset.k, items(b.dataset.k).find(x => x.id === b.dataset.ed));
  else if (b.id === 'ovGo') { prefs.ovFrom = $('ovFrom').value; savePrefs(); overpass(); }
  else if (b.dataset.ovf) { prefs.ovF = b.dataset.ovf; savePrefs(); drawEquipo(); }
  else if (b.dataset.ovh) { const o = ovRes[+b.dataset.ovh]; if (!o) return; const v = prompt(`Altura real de «${o.name}» en metros (por ejemplo, la que te dé Google):`, Math.round(o.h)); const n = num(v); if (isFinite(n) && n > 0 && n < 1000) { o.h = n; o.est = false; o.src = 'tú'; o.how = null; drawEquipo(); } }
  else if (b.dataset.ovm) { addOv(+b.dataset.ovm).then(id => { if (!id) return; prefs.subj = id; savePrefs(); lunaUI(); location.hash = 'mapa'; setTimeout(() => { const q = items('subj').find(x => x.id === id); if (q && MP.map) { MP.map.setView([q.lat, q.lon], 15); mapDraw(); } }, 150); }); }
  else if (b.dataset.ov) addOv(+b.dataset.ov);
  else if (b.dataset.ovp) { addOv(+b.dataset.ovp).then(id => { if (id) planSubj(id); }); }
  else if (b.dataset.pl) planSubj(b.dataset.pl);
  else if (b.dataset.mp) { prefs.subj = b.dataset.mp; savePrefs(); lunaUI(); location.hash = 'mapa'; setTimeout(() => { const q = items('subj').find(x => x.id === b.dataset.mp); if (q && MP.map) { MP.map.setView([q.lat, q.lon], 15); mapDraw(); } }, 150); }
  else if (b.dataset.up) { prefs.place = b.dataset.up; savePrefs(); efemUI(); lunaUI(); drawEquipo(); }
  else if (b.dataset.del) {
    if (b.dataset.sure) remove(b.dataset.del, b.dataset.k);
    else { b.dataset.sure = 1; b.textContent = '¿Seguro?'; }
  }
});
$('fEd').addEventListener('submit', e => {
  e.preventDefault(); if (!editing) return;
  const S = SCHEMA[editing.kind], o = {kind: editing.kind};
  for (const [k, , t] of S.f) { const v = $('e-' + k).value; if (t === 'numopt') { if (v !== '') o[k] = +v; } else o[k] = t === 'number' ? +v : v; }
  if (editing.kind === 'lens') { if (o.fmax < o.fmin) [o.fmin, o.fmax] = [o.fmax, o.fmin]; if (!o.nt) o.nt = o.nw; }
  if (editing.kind === 'cam' && !o.coc) o.coc = +(Math.hypot(o.sw, o.sh) / 1500).toFixed(3);
  put(editing.id, o); editing = null; $('fEd').hidden = true; $('edF').innerHTML = '';
});
$('edC').addEventListener('click', () => { editing = null; $('fEd').hidden = true; $('edF').innerHTML = ''; });

/* ================= archivos, calendario y Google Earth ================= */
let DL = null;
try { window.claude && window.claude.use && window.claude.use('downloads').then(d => { DL = d; }).catch(() => {}); } catch (e) {}
async function saveFile(name, text, mime) {
  if (DL) { try { await DL.save({filename: name, data: text}); return true; } catch (e) { return false; } }
  try {
    const u = URL.createObjectURL(new Blob([text], {type: mime}));
    const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 5000); return true;
  } catch (e) { return false; }
}
const zs = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
function gcal(p) {
  const q = new URLSearchParams({action: 'TEMPLATE', text: p.title, dates: zs(p.start) + '/' + zs(p.end), details: p.note || '', location: p.lat != null ? p.lat + ', ' + p.lon : ''});
  return 'https://calendar.google.com/calendar/render?' + q.toString();
}
const icsEsc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
function ics(p) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Planificador fotografico//ES', 'BEGIN:VEVENT',
    'UID:' + (p.id || Date.now()) + '@planificador', 'DTSTAMP:' + zs(Date.now()), 'DTSTART:' + zs(p.start), 'DTEND:' + zs(p.end),
    'SUMMARY:' + icsEsc(p.title), 'DESCRIPTION:' + icsEsc(p.note || '')];
  if (p.lat != null) L.push('LOCATION:' + icsEsc(p.lat + ', ' + p.lon), 'GEO:' + p.lat + ';' + p.lon);
  for (const m of [60, 15]) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT' + m + 'M', 'DESCRIPTION:' + icsEsc(p.title), 'END:VALARM');
  L.push('END:VEVENT', 'END:VCALENDAR');
  return L.join('\r\n');
}
const xesc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
function kml(p) {
  const l = p.luna, far = dest(p.lat, p.lon, l.az, l.dm + 25000), sun = dest(p.lat, p.lon, l.sunaz, 3000);
  const pt = (n, la, lo, st) => `<Placemark><name>${xesc(n)}</name><styleUrl>#${st}</styleUrl><Point><coordinates>${lo},${la},0</coordinates></Point></Placemark>`;
  const ln = (n, a, b, st) => `<Placemark><name>${xesc(n)}</name><styleUrl>#${st}</styleUrl><LineString><tessellate>1</tessellate><coordinates>${a[1]},${a[0]},0 ${b[1]},${b[0]},0</coordinates></LineString></Placemark>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${xesc(p.title)}</name>
<description>${xesc(p.note)}</description>
<Camera><longitude>${p.lon}</longitude><latitude>${p.lat}</latitude><altitude>1.7</altitude><heading>${l.az}</heading><tilt>${(90 + l.malt).toFixed(1)}</tilt><roll>0</roll><altitudeMode>relativeToGround</altitudeMode></Camera>
<Style id="yo"><IconStyle><color>ff5c8aff</color><scale>1.2</scale></IconStyle></Style>
<Style id="suj"><IconStyle><color>ffffffff</color></IconStyle></Style>
<Style id="luna"><LineStyle><color>ff5c8aff</color><width>3</width></LineStyle></Style>
<Style id="sol"><LineStyle><color>ff7ad2ff</color><width>2</width></LineStyle></Style>
${pt('Punto de disparo', p.lat, p.lon, 'yo')}${pt(l.sname, l.slat, l.slon, 'suj')}
${ln('Dirección de la luna (' + l.az + '°)', [p.lat, p.lon], far, 'luna')}${ln('Dirección del sol (' + l.sunaz + '°)', [p.lat, p.lon], sun, 'sol')}
</Document></kml>`;
}

/* ================= CALENDARIO ================= */
const MOONN = ['Luna del Lobo', 'Luna de Nieve', 'Luna de Gusano', 'Luna Rosa', 'Luna de las Flores', 'Luna de Fresa', 'Luna del Ciervo', 'Luna del Esturión', 'Luna de la Cosecha', 'Luna del Cazador', 'Luna del Castor', 'Luna Fría'];
// IMO 2027: nombre, longitud solar del máximo (J2000), AR y Dec del radiante (°), THZ
const SHOWERS = [['Cuadrántidas', 283.15, 230, 49, '80+'], ['Líridas', 32.32, 271, 34, '18'], ['Eta Acuáridas', 45.5, 338, -1, '50'], ['Delta Acuáridas del Sur', 128, 340, -16, '25'], ['Perseidas', 140.0, 48, 58, '110+'], ['Dracónidas', 195.4, 263, 56, '5'], ['Oriónidas', 208, 95, 16, '20'], ['Leónidas', 235.27, 152, 22, '15+'], ['Gemínidas', 262.2, 112, 33, '150'], ['Úrsidas', 270.7, 217, 76, '10']];
const CATS = [['super', 'Superlunas'], ['llena', 'Lunas llenas'], ['nueva', 'Lunas nuevas'], ['eclipse', 'Eclipses'], ['meteoros', 'Meteoros'], ['vialactea', 'Vía Láctea'], ['estacion', 'Estaciones']];
let CAL = [], calKey = '';
function calUI() {
  const y = +new Date().toLocaleDateString('en-US', {timeZone: 'Europe/Madrid', year: 'numeric'});
  $('cRange').innerHTML = `<option value="next">Próximos 12 meses</option>` + [y, y + 1, y + 2, y + 3].map(v => `<option value="${v}">${v}</option>`).join('');
  if (!prefs.calOff) prefs.calOff = ['nueva'];
  $('cChips').innerHTML = CATS.map(([k, n]) => `<button type="button" data-c="${k}">${n}</button>`).join('');
}
$('cChips').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const c = b.dataset.c, off = prefs.calOff;
  prefs.calOff = off.includes(c) ? off.filter(x => x !== c) : off.concat(c); savePrefs(); renderCal();
});
$('fCal').addEventListener('change', drawCal);
function buildCal(p, a, b) {
  const ev = [], o = new A.Observer(p.lat, p.lon, 30), T = tf(p.tz), D = df(p.tz), nm = esc(p.name);
  const news = [];
  let q = A.SearchMoonQuarter(a);
  while (q.time.date < b) {
    const d = q.time.date;
    if (q.quarter === 2) {
      const dist = A.GeoMoon(q.time).Length() * AU, sup = dist < 361800;
      const m = +d.toLocaleDateString('en-US', {timeZone: p.tz, month: 'numeric'}) - 1;
      ev.push({cat: sup ? 'super' : 'llena', d, title: MOONN[m] + (sup ? ' · Superluna' : ''), det: `Llena a las ${T(d)}. A ${Math.round(dist).toLocaleString('es-ES')} km, diámetro ${nf(2 * deg(Math.asin(1737.4 / dist)) * 60)}′.`, luna: true});
    } else if (q.quarter === 0) { ev.push({cat: 'nueva', d, title: 'Luna nueva', det: `A las ${T(d)}. Las noches cercanas son las más oscuras del mes.`}); news.push(d); }
    q = A.NextMoonQuarter(q);
  }
  const KN = {penumbral: 'penumbral', partial: 'parcial', total: 'total', annular: 'anular'};
  let le = A.SearchLunarEclipse(a);
  while (le.peak.date < b) {
    const h = hor('Moon', le.peak.date, o).alt, vis = h > 0;
    const pk = le.peak.date, mn = x => new Date(pk.getTime() + x * 6e4), ph = [['Empieza la penumbra', mn(-le.sd_penum), 0]];
    if (le.sd_partial) ph.push(['Empieza la fase parcial', mn(-le.sd_partial), 0.05]);
    if (le.sd_total) ph.push(['Empieza la totalidad', mn(-le.sd_total), 1]);
    ph.push(['Máximo', pk, le.sd_total ? 1 : le.sd_partial ? Math.max(0.1, le.obscuration || 0.3) : 0]);
    if (le.sd_total) ph.push(['Termina la totalidad', mn(le.sd_total), 1]);
    if (le.sd_partial) ph.push(['Termina la fase parcial', mn(le.sd_partial), 0.05]);
    ph.push(['Termina la penumbra', mn(le.sd_penum), 0]);
    ev.push({cat: 'eclipse', body: 'Moon', ph, d: le.peak.date, dim: !vis, title: `Eclipse ${KN[le.kind]} de Luna`,
      det: vis ? `Máximo a las ${T(le.peak.date)} con la luna a ${Math.round(h)}° desde ${nm}.` + (le.sd_total > 0 ? ` Totalidad de ${Math.round(2 * le.sd_total)} minutos.` : le.sd_partial > 0 ? ` Fase parcial de ${Math.round(2 * le.sd_partial)} minutos.` : '') : `No visible desde ${nm}: la luna está bajo el horizonte en el máximo.`,
      start: new Date(le.peak.date.getTime() - (le.sd_partial || le.sd_penum) * 6e4), end: new Date(le.peak.date.getTime() + (le.sd_partial || le.sd_penum) * 6e4)});
    le = A.NextLunarEclipse(le.peak);
  }
  let se = A.SearchLocalSolarEclipse(a, o);
  while (se.peak.time.date < b) {
    const alt = se.peak.altitude, ob = Math.round(se.obscuration * 100);
    const ph = [['Primer contacto', se.partial_begin.time.date, 0]];
    if (se.total_begin) ph.push([se.kind === 'annular' ? 'Empieza el anillo' : 'Empieza la totalidad', se.total_begin.time.date, 1]);
    ph.push(['Máximo', se.peak.time.date, se.obscuration]);
    if (se.total_end) ph.push([se.kind === 'annular' ? 'Termina el anillo' : 'Termina la totalidad', se.total_end.time.date, 1]);
    ph.push(['Último contacto', se.partial_end.time.date, 0]);
    ev.push({cat: 'eclipse', body: 'Sun', ph, d: se.peak.time.date, dim: alt <= 0, title: se.kind === 'partial' ? 'Eclipse parcial de Sol' : `Eclipse ${KN[se.kind]} de Sol`,
      det: `Desde ${nm}: ${ob} % del sol cubierto, máximo a las ${T(se.peak.time.date)} con el sol a ${Math.round(alt)}° (de ${T(se.partial_begin.time.date)} a ${T(se.partial_end.time.date)}). Imprescindible filtro solar.`,
      start: se.partial_begin.time.date, end: se.partial_end.time.date});
    se = A.NextLocalSolarEclipse(se.peak.time, o);
  }
  const y0 = a.getUTCFullYear(), y1 = b.getUTCFullYear();
  for (let y = y0 - 1; y <= y1; y++) for (const [n, lam, ra, dec, zhr] of SHOWERS) {
    const t = A.SearchSunLongitude((lam + 0.01397 * (y - 2000)) % 360, new Date(Date.UTC(y, 0, 1)), 366);
    if (!t || t.date < a || t.date >= b) continue;
    let best = null;
    for (let m = -720; m <= 720; m += 15) {
      const d = new Date(t.date.getTime() + m * 6e4);
      if (hor('Sun', d, o).alt > -12) continue;
      const r = A.Horizon(d, o, ra / 15, dec, 'normal');
      if (!best || r.altitude > best.a) best = {d, a: r.altitude};
    }
    const bd = best ? best.d : t.date, il = A.Illumination('Moon', bd).phase_fraction, up = hor('Moon', bd, o).alt > 0;
    const cond = !up || il < 0.3 ? 'buenas condiciones' : il > 0.7 ? 'la luna brilla mucho' : 'la luna molesta parte de la noche';
    ev.push({cat: 'meteoros', ra, dec, peak: t.date, d: bd, dim: best && best.a < 15, title: n, det: `Máximo hacia el ${D(t.date)} a las ${T(t.date)} (±1 día). ` + (best ? `Mejor momento sobre las ${T(best.d)}, con el radiante a ${Math.round(best.a)}°. ` : '') + `Hasta ${zhr} meteoros por hora en cielo perfecto. Luna al ${Math.round(il * 100)} % ${up ? 'sobre el horizonte' : 'bajo el horizonte'}: ${cond}.`});
  }
  for (const nd of news) {
    const ds = nd.toLocaleDateString('sv-SE', {timeZone: p.tz});
    for (const off of [-1, 0]) {
      const start = new Date(midnight(ds, p.tz).getTime() + (12 + 24 * off) * 36e5);
      const pts = mwScan(o, start, 20).filter(x => x.ok);
      if (pts.length < 3) continue;
      const bst = pts.reduce((x, y) => y.a > x.a ? y : x);
      ev.push({cat: 'vialactea', d: bst.d, title: 'Noche de Vía Láctea', det: `Núcleo en cielo oscuro de ${T(pts[0].d)} a ${T(pts[pts.length - 1].d)}. Mejor hacia las ${T(bst.d)}, a ${Math.round(bst.a)}° de altura y azimut ${Math.round(bst.az)}°.`});
      break;
    }
  }
  for (let y = y0; y <= y1; y++) {
    const S = A.Seasons(y);
    for (const [k, n] of [['mar_equinox', 'Equinoccio de primavera'], ['jun_solstice', 'Solsticio de verano'], ['sep_equinox', 'Equinoccio de otoño'], ['dec_solstice', 'Solsticio de invierno']]) {
      const d = S[k].date; if (d >= a && d < b) ev.push({cat: 'estacion', d, title: n, det: `A las ${T(d)}.` + (k.includes('equinox') ? ' El sol sale y se pone justo por el este y el oeste.' : '')});
    }
  }
  return ev.filter(e => e.d >= a && e.d < b).sort((x, y) => x.d - y.d);
}
function drawCal() {
  const p = place(), r = $('cRange').value, now = new Date();
  if (!isFinite(p.lat) || !isFinite(p.lon)) return;
  const key = [p.lat, p.lon, r].join();
  if (key !== calKey) {
    let a, b;
    if (r === 'next') { a = now; b = new Date(now.getTime() + 365 * 864e5); }
    else { a = midnight(r + '-01-01', p.tz); b = midnight((+r + 1) + '-01-01', p.tz); }
    $('calCap').textContent = 'Calculando…';
    try { CAL = buildCal(p, a, b); calKey = key; } catch (e) { console.error(e); CAL = []; }
    CAL.p = p;
  }
  renderCal();
}
function renderCal() {
  const off = prefs.calOff || [], p = CAL.p || place(), T = tf(p.tz);
  for (const b of $('cChips').children) b.classList.toggle('on', !off.includes(b.dataset.c));
  const vis = CAL.map((e, i) => ({...e, i})).filter(e => !off.includes(e.cat));
  $('calCap').textContent = `${vis.length} eventos desde ${p.name}. Horas locales. Los atenuados no se ven bien desde aquí. Meteoros según el calendario de la IMO.`;
  let html = '', mo = '';
  for (const e of vis) {
    const m = e.d.toLocaleDateString('es-ES', {timeZone: p.tz, month: 'long', year: 'numeric'});
    if (m !== mo) { html += `<h3 class="cm">${m[0].toUpperCase() + m.slice(1)}</h3>`; mo = m; }
    const ds = e.d.toLocaleDateString('sv-SE', {timeZone: p.tz});
    const pl = calPlan(e, p);
    html += `<article class="ce c-${e.cat}${e.dim ? ' dim' : ''}"><div class="cd"><b>${e.d.toLocaleDateString('es-ES', {timeZone: p.tz, day: 'numeric'})}</b><small>${e.d.toLocaleDateString('es-ES', {timeZone: p.tz, weekday: 'short'})} · ${T(e.d)}</small></div><div><h4>${e.title}</h4><p>${e.det}</p><div class="acts">`
      + `<button type="button" class="tb sm" data-plan="${e.i}" data-ic="plan" data-l="Planificar"></button>`
      + `<button type="button" class="tb sm" data-efem="${ds}" data-ic="sky" data-l="Día"></button><a class="tb sm" href="${esc(gcal(pl))}" target="_blank" rel="noopener" data-ic="cal" data-l="Calendar"></a><button type="button" class="tb sm" data-save="${e.i}" data-ic="save" data-l="Guardar"></button></div></div></article>`;
  }
  $('calList').innerHTML = html || '<p class="cap">Nada que mostrar con estos filtros.</p>';
}
function calPlan(e, p) {
  const s = e.start || e.d, en = e.end || new Date(e.d.getTime() + 3600e3);
  return {kind: 'plan', type: 'evento', title: e.title, t: e.d.toISOString(), start: new Date(s).toISOString(), end: new Date(en).toISOString(), lat: +(+p.lat).toFixed(4), lon: +(+p.lon).toFixed(4), tz: p.tz, note: `${e.det.replace(/<[^>]+>/g, '')} Lugar: ${p.name}.`};
}
$('calList').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.efem) { $('eFecha').value = b.dataset.efem; location.hash = 'efemerides'; }
  else if (b.dataset.plan) {
    const ev = CAL[+b.dataset.plan], tz = CAL.p.tz, ds = d => d.toLocaleDateString('sv-SE', {timeZone: tz});
    const local = +ev.d.toLocaleString('en-US', {timeZone: tz, hour: 'numeric', hour12: false});
    if (ev.cat === 'llena' || ev.cat === 'super') goPlan({tg: 'moon', date: ds(new Date(ev.d.getTime() - (local < 12 ? 864e5 : 0))), mode: 'rise'});
    else if (ev.cat === 'nueva' || ev.cat === 'vialactea') goPlan({tg: 'mw', mwdate: ds(new Date(ev.d.getTime() - 12 * 36e5))});
    else if (ev.cat === 'eclipse') goPlan({tg: 'ecl', ecl: ev.d.getTime(), fase: null});
    else if (ev.cat === 'meteoros') goPlan({tg: 'met', met: ev.d.getTime()});
    else goPlan({tg: 'sun', date: ds(ev.d), mode: 'set'});
  } else if (b.dataset.save) {
    await put('u-' + Date.now().toString(36), calPlan(CAL[+b.dataset.save], CAL.p)); b.textContent = 'Guardado';
  }
});

/* ================= TIMELAPSE ================= */
const EVM = [[20, 14.5], [10, 13.5], [6, 13], [3, 12], [0, 11], [-2, 10], [-4, 8.5], [-6, 7], [-8, 5], [-10, 3], [-12, 1], [-15, -1], [-18, -3]];
function evAt(sa, floor) {
  let ev = sa >= 20 ? 14.5 : -3;
  for (let i = 1; i < EVM.length; i++) { const [a1, e1] = EVM[i - 1], [a2, e2] = EVM[i]; if (sa <= a1 && sa >= a2) { ev = e2 + (e1 - e2) * (sa - a2) / (a1 - a2); break; } }
  return Math.max(ev, floor);
}
function drawTl() {
  const dur = +$('tlDur').value, clip = +$('tlClip').value, fps = +$('tlFps').value, mb = +$('tlFmt').value, sh = +$('tlShut').value || 0;
  if (dur > 0 && clip > 0) {
    const n = Math.ceil(clip * fps), iv = dur * 60 / n;
    $('tlInt').textContent = fmtS(iv).replace('1/', '1/');
    $('tlN').textContent = n.toLocaleString('es-ES') + ' fotos';
    $('tlNc').textContent = `Ocupan unos ${nf(n * mb / 1024)} GB en la tarjeta`;
    const warn = sh > 0 && iv < sh + 1 ? ` Ojo: con ${fmtS(sh)} de exposición el intervalo deja menos de 1 s para grabar; alarga el evento o acorta el vídeo.` : '';
    $('tlCap').textContent = `Programa el intervalómetro cada ${nf(iv)} s.` + warn + (n > 300 ? ' Más de 300 fotos agota la batería de la NX300M: usa tu batería simulada (dummy) con alimentación externa.' : '');
  }
  // holy grail
  const p = place(), date = $('hgFecha').value, mode = $('hgModo').value, iv = +$('hgInt').value, isoMax = +$('hgIso').value, floor = +$('hgFloor').value, N = ap();
  if (!date || !isFinite(p.lat)) return;
  const o = new A.Observer(p.lat, p.lon, 30), T = tf(p.tz);
  const e = A.SearchRiseSet('Sun', o, mode === 'set' ? -1 : 1, midnight(date, p.tz), 1);
  if (!e) { $('hgTab').innerHTML = ''; return; }
  const tmax = Math.min(30, Math.max(0.5, iv - 1.5));
  const a = mode === 'set' ? -40 : -120, b = mode === 'set' ? 120 : 40;
  let prev = '', rows = '', under = 0;
  for (let m = a; m <= b; m += 5) {
    const d = new Date(e.date.getTime() + m * 6e4), sa = hor('Sun', d, o).alt, ev = evAt(sa, floor);
    const need = N * N / 2 ** ev;
    let iso = ISOS.find(i => i <= isoMax && need * 100 / i <= tmax) || isoMax;
    let t = need * 100 / iso; const lack = t > tmax ? Math.log2(t / tmax) : 0; if (lack) { t = tmax; under = Math.max(under, lack); }
    const ts = near(TS, t), k = ts + '|' + iso, ch = k !== prev && prev !== '';
    rows += `<tr class="${ch ? 'sel' : ''}"><td>${T(d)}</td><td>${nf(sa)}°</td><td>${nf(ev)}</td><td>${fmtS(ts)}</td><td>${iso}</td><td>${ch ? 'Cambia' : ''}${lack > 0.3 ? ' · falta luz ' + nf(lack) + ' pasos' : ''}</td></tr>`;
    prev = k;
  }
  $('hgTab').innerHTML = rows;
  $('hgCap').textContent = `Diafragma fijo f/${N}, intervalo de ${iv} s (exposición máxima ${fmtS(tmax)}). ${mode === 'set' ? 'Puesta' : 'Salida'} del sol a las ${T(e.date)} en ${p.name}. La luz es una estimación para paisaje abierto: haz una prueba al empezar y suaviza el parpadeo con LRTimelapse.` + (under > 0.3 ? ' Al final falta luz: abre el diafragma, sube el ISO máximo o alarga el intervalo.' : '');
  lab();
}
for (const id of ['fTl', 'fHg']) { $(id).addEventListener('input', drawTl); $(id).addEventListener('change', drawTl); }

/* ================= PLANES ================= */
function drawPlanes() {
  const now = Date.now(), ps = items('plan').sort((x, y) => new Date(x.t) - new Date(y.t));
  const tb = (ic, l, attr) => `<button type="button" class="tb sm" ${attr} data-ic="${ic}" data-l="${l}"></button>`, ta = (ic, l, href) => `<a class="tb sm" href="${esc(href)}" target="_blank" rel="noopener" data-ic="${ic}" data-l="${l}"></a>`;
  $('plList').innerHTML = ps.map(p => {
    const tz = p.tz || 'Europe/Madrid', d = new Date(p.t), past = d.getTime() < now - 36e5, id = esc(p.id);
    return `<article class="pl${past ? ' past' : ''}"><h4>${esc(p.title)}</h4><p><b>${df(tz)(d)} · ${tf(tz)(d)}</b>${past ? ' · pasado' : ''}<br>${esc(p.note || '')}</p><div class="acts">`
      + tb('open', 'Abrir', `data-open="${id}"`) + tb('link', 'Enlace', `data-lnk="${id}"`) + ta('cal', 'Calendar', gcal(p)) + tb('dl', '.ics', `data-ics="${id}"`)
      + (p.luna && p.luna.az != null ? tb('earth', 'Earth', `data-kml="${id}"`) : '')
      + (p.lat != null ? ta('pin', 'Maps', `https://www.google.com/maps/search/?api=1&query=${+p.lat},${+p.lon}`) : '')
      + tb('trash', 'Borrar', `data-pdel="${id}"`) + `</div></article>`;
  }).join('') || '<p class="cap">Aún no tienes planes. Guárdalos con el botón Guardar del mapa, desde el Plan o desde el Calendario.</p>';
}
$('plList').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const id = b.dataset.open || b.dataset.kml || b.dataset.ics || b.dataset.pdel || b.dataset.lnk, p = items('plan').find(x => x.id === id); if (!p) return;
  if (b.dataset.lnk) { $('plMsg').textContent = await shareLink(planLink(p), p.title); return; }
  if (b.dataset.open && p.type !== 'luna') { openPlan(p); return; }
  if (b.dataset.open) {
    const l = p.luna; prefs.subj = l.subj === '' ? '' : items('subj').find(s => s.id === l.subj) ? l.subj : prefs.subj;
    $('lAlt').value = l.alt; $('lEnc').value = l.enc; $('lDesn').value = l.desn;
    goPlan({tg: l.tg || 'moon', date: l.date, mode: l.mode, mwdate: l.mwdate, hora: l.tg === 'mw' || l.tg === 'met' ? l.hora : null, ecl: l.tg === 'ecl' ? l.evt : null, fase: l.fase, met: l.tg === 'met' ? l.evt : null});
  } else if (b.dataset.kml) { const ok = await saveFile('plan-' + p.t.slice(0, 10) + '.kml', kml(p), 'application/vnd.google-earth.kml+xml'); $('plMsg').textContent = ok ? 'Ábrelo con Google Earth.' : 'No se pudo descargar.'; }
  else if (b.dataset.ics) { const ok = await saveFile('plan-' + p.t.slice(0, 10) + '.ics', ics(p), 'text/calendar'); $('plMsg').textContent = ok ? 'Ábrelo para añadirlo a tu calendario con avisos 1 hora y 15 minutos antes.' : 'No se pudo descargar.'; }
  else if (b.dataset.pdel) { if (b.dataset.sure) remove(id, 'plan'); else { b.dataset.sure = 1; b.textContent = '¿Seguro?'; } }
});

/* ================= v4: red, altitudes y puntos de interés ================= */
const VER = '6.1';
let ONLINE = false;
async function fetchT(url, opt = {}, ms = 8000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { return await fetch(url, {...opt, signal: c.signal}); } finally { clearTimeout(t); }
}
(async () => {
  try { await Promise.any([fetchT('https://api.open-meteo.com/v1/elevation?latitude=42.85&longitude=-2.67', {}, 6000).then(r => { if (!r.ok) throw 0; }), fetchT('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/0/0/0.png', {mode: 'cors'}, 6000).then(r => { if (!r.ok) throw 0; })]); ONLINE = true; refresh(); } catch (e) {}
})();
const elevUrl = pts => 'https://api.open-meteo.com/v1/elevation?latitude=' + pts.map(p => (+p[0]).toFixed(5)).join(',') + '&longitude=' + pts.map(p => (+p[1]).toFixed(5)).join(',');
/* ---------- relieve: teselas de elevación Terrarium (AWS Open Data, sin clave ni límite) ---------- */
const DEM = {tiles: new Map(), pend: new Map(), ok: null, src: 'teselas de elevación (AWS Terrain Tiles)',
  urls: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', 'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png']};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tX = (lon, z) => (lon + 180) / 360 * 2 ** z;
const tY = (lat, z) => { const r = rad(lat); return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z; };
async function demTile(z, x, y) {
  const k = z + '/' + x + '/' + y;
  if (DEM.tiles.has(k)) return DEM.tiles.get(k);
  if (DEM.pend.has(k)) return DEM.pend.get(k);
  const pr = (async () => {
    let err;
    for (let a = 0; a < 4; a++) {
      const u = DEM.urls[a % DEM.urls.length].replace('{z}', z).replace('{x}', x).replace('{y}', y);
      try {
        const r = await fetchT(u, {mode: 'cors'}, 15000); if (!r.ok) throw new Error('tesela ' + r.status);
        const bmp = await createImageBitmap(await r.blob(), {colorSpaceConversion: 'none', premultiplyAlpha: 'none'});
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
        const cx = cv.getContext('2d', {willReadFrequently: true}); cx.drawImage(bmp, 0, 0, 256, 256);
        const d = cx.getImageData(0, 0, 256, 256).data, a32 = new Float32Array(65536);
        for (let i = 0; i < 65536; i++) a32[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768;
        DEM.tiles.set(k, a32); DEM.ok = true; return a32;
      } catch (e) { err = e; await sleep(300 * (a + 1)); }
    }
    throw err;
  })();
  DEM.pend.set(k, pr);
  try { return await pr; } finally { DEM.pend.delete(k); }
}
function demPx(lat, lon, z) { return [tX(lon, z) * 256, tY(lat, z) * 256]; }
function demGet(z, px, py) { const x = Math.floor(px / 256), y = Math.floor(py / 256), t = DEM.tiles.get(z + '/' + x + '/' + y); if (!t) return NaN; const ix = Math.min(255, Math.max(0, Math.floor(px - x * 256))), iy = Math.min(255, Math.max(0, Math.floor(py - y * 256))); return t[iy * 256 + ix]; }
function demAt(lat, lon, z = 13) {
  const [px, py] = demPx(lat, lon, z), x0 = Math.floor(px - 0.5), y0 = Math.floor(py - 0.5), fx = px - 0.5 - x0, fy = py - 0.5 - y0;
  const a = demGet(z, x0, y0), b = demGet(z, x0 + 1, y0), c = demGet(z, x0, y0 + 1), d = demGet(z, x0 + 1, y0 + 1);
  const v = (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
  return isFinite(v) ? v : [a, b, c, d].find(isFinite) ?? NaN;
}
async function demLoad(pts, z) {
  const need = new Set();
  for (const [la, lo] of pts) { const [px, py] = demPx(la, lo, z); for (const dx of [-1, 1]) for (const dy of [-1, 1]) need.add(`${Math.floor((px + dx) / 256)}/${Math.floor((py + dy) / 256)}`); }
  const list = [...need].filter(k => !DEM.tiles.has(z + '/' + k)), q = list.slice();
  const work = async () => { while (q.length) { const [x, y] = q.shift().split('/').map(Number); await demTile(z, x, y); } };
  await Promise.all(Array.from({length: Math.min(6, q.length)}, work));
}
async function demSample(pts, z = 13) { await demLoad(pts, z); return pts.map(([la, lo]) => demAt(la, lo, z)); }
// respaldo: Open-Meteo (Copernicus 90 m) en lotes de 100, con reintentos si limita las peticiones
async function elevsOM(pts) {
  const out = [];
  for (let i = 0; i < pts.length; i += 100) {
    const part = pts.slice(i, i + 100); let ok = false, err;
    for (let a = 0; a < 4 && !ok; a++) {
      try { const r = await fetchT(elevUrl(part), {}, 10000); if (r.status === 429 || r.status >= 500) throw new Error('elev ' + r.status); if (!r.ok) throw new Error('elev ' + r.status); out.push(...(await r.json()).elevation); ok = true; }
      catch (e) { err = e; await sleep(1200 * 2 ** a); }
    }
    if (!ok) throw err;
  }
  return out;
}
async function elevs(pts, z = 13) {
  try { const v = await demSample(pts, z); if (v.every(isFinite)) return v; throw new Error('dem'); }
  catch (e) { return elevsOM(pts); }
}

function hav(a, b, c, d) { const R = 6371, x = rad(c - a), y = rad(d - b); const q = Math.sin(x / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(q)); }
function bearing(a, b, c, d) { const p1 = rad(a), p2 = rad(c), dl = rad(d - b); return (deg(Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl))) + 360) % 360; }
function parseCoords(t) {
  let m = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(t) || /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(t) || /(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/.exec(t);
  return m ? [+m[1], +m[2]] : null;
}
$('lAuto').addEventListener('click', async () => {
  const s = byId('subj', prefs.subj); if (!s) return;
  $('msg').textContent = 'Consultando el terreno…';
  try {
    for (let i = 0; i < 3; i++) {
      drawLuna(); if (!lastLuna) break;
      const r = lastLuna.res, [es, ep] = await elevs([[s.lat, s.lon], [r.la, r.lo]]);
      const base = s.elev != null && s.elev !== '' ? +s.elev : es, nd = Math.round(base - ep);
      if (+$('lDesn').value === nd) break; $('lDesn').value = nd;
    }
    drawLuna(); $('msg').textContent = 'Desnivel calculado con el modelo de terreno (Copernicus, 90 m)';
  } catch (e) { $('msg').textContent = 'No se pudo consultar el terreno'; }
});
let ovRes = [], ovMsg = '';
async function ovCenter() {
  const v = prefs.ovFrom || 'place';
  if (v === 'gps') { const g = await gpsPos(); return {name: 'tu posición', lat: g.lat, lon: g.lon}; }
  if (v === 'map' && MP.me) { const ll = MP.me.getLatLng(); return {name: 'el punto del mapa', lat: ll.lat, lon: ll.lng}; }
  if (v !== 'place' && v !== 'map') { const q = items('place').find(x => x.id === v); if (q) return q; }
  return place();
}
const OVT = [
  [t => /^(cathedral|basilica)$/.test(t.building || '') || /catedral|cathedral|bas[ií]lica/i.test(t.name || ''), 'edif', 'Catedral', 60, 9, 'torre'],
  [t => (t.historic === 'castle' || t.building === 'castle') && /palace|manor|stately/.test(t.castle_type || ''), 'edif', 'Palacio', 18, 5, 'generico'],
  [t => t.historic === 'castle' || t.building === 'castle', 'edif', 'Castillo', 20, 7, 'generico'],
  [t => t.man_made === 'lighthouse', 'torre', 'Faro', 25, 7, 'torre'],
  [t => t.man_made === 'communications_tower' || t.man_made === 'mast' || (t.man_made === 'tower' && /communication/.test(t['tower:type'] || '')), 'torre', 'Torre de comunicaciones', 60, 4, 'mastil'],
  [t => t.man_made === 'tower' || t.historic === 'tower' || t.building === 'tower', 'torre', 'Torre', 25, 5, 'torre'],
  [t => t.man_made === 'chimney', 'torre', 'Chimenea', 50, 3, 'torre'],
  [t => t.man_made === 'water_tower', 'torre', 'Depósito de agua', 25, 3, 'generico'],
  [t => t.man_made === 'windmill', 'torre', 'Molino', 12, 4, 'torre'],
  [t => t.man_made === 'obelisk', 'torre', 'Obelisco', 15, 4, 'torre'],
  [t => t.building === 'chapel' || /ermita|capilla|chapel/i.test(t.name || ''), 'edif', 'Ermita', 10, 2, 'torre'],
  [t => t.amenity === 'place_of_worship' || /^(church|mosque|temple|synagogue)$/.test(t.building || '') || t.historic === 'church', 'edif', 'Iglesia', 28, 5, 'torre'],
  [t => t.historic === 'city_gate' || t.historic === 'fort' || t.historic === 'monument', 'edif', 'Monumento', 12, 4, 'generico'],
  [t => t.tourism === 'attraction', 'edif', 'Lugar de interés', 15, 4, 'generico'],
  [t => true, 'edif', 'Edificio alto', 0, 3, 'generico']
];
const num = v => parseFloat(String(v || '').replace(',', '.'));
/* alturas desde Wikipedia / Wikidata (propiedad P2048, «altura») */
const WDH = new Map();
const WU = {Q11573: 1, Q3710: 0.3048, Q828224: 1000, Q174728: 0.01};
async function wikiQids(wps) {
  const out = new Map(), by = {};
  for (const w of wps) { const m = /^([a-z-]{2,12}):(.+)$/.exec(w || ''); if (m) (by[m[1]] = by[m[1]] || []).push(m[2]); }
  for (const [lang, ts] of Object.entries(by)) for (let i = 0; i < ts.length; i += 40) {
    const part = ts.slice(i, i + 40);
    try {
      const r = await fetchT(`https://${lang}.wikipedia.org/w/api.php?action=query&prop=pageprops&ppprop=wikibase_item&redirects=1&format=json&origin=*&titles=` + encodeURIComponent(part.join('|')), {}, 10000);
      const q = (await r.json()).query || {}, fw = {};
      for (const x of q.normalized || []) fw[x.from] = x.to;
      for (const x of q.redirects || []) fw[x.from] = x.to;
      const qid = {}; for (const pg of Object.values(q.pages || {})) if (pg.pageprops && pg.pageprops.wikibase_item) qid[pg.title] = pg.pageprops.wikibase_item;
      for (const t of part) { let k = t; for (let n = 0; n < 3 && fw[k]; n++) k = fw[k]; if (qid[k]) out.set(lang + ':' + t, qid[k]); }
    } catch (e) {}
  }
  return out;
}
async function wikiHeights(qids) {
  const need = [...new Set(qids)].filter(q => /^Q\d+$/.test(q) && !WDH.has(q));
  for (let i = 0; i < need.length; i += 50) {
    try {
      const r = await fetchT('https://www.wikidata.org/w/api.php?action=wbgetentities&props=claims&format=json&origin=*&ids=' + need.slice(i, i + 50).join('|'), {}, 12000);
      const ents = (await r.json()).entities || {};
      for (const [id, en] of Object.entries(ents)) {
        const cl = ((en.claims || {}).P2048 || []).filter(c => c.rank !== 'deprecated' && c.mainsnak && c.mainsnak.datavalue);
        const vals = cl.map(c => { const v = c.mainsnak.datavalue.value, u = String(v.unit || '').split('/').pop(); return {h: parseFloat(v.amount) * (WU[u] || (u === '1' ? 1 : NaN)), pref: c.rank === 'preferred'}; }).filter(x => isFinite(x.h) && x.h > 0 && x.h < 1000);
        const pr = vals.filter(x => x.pref), pick = (pr.length ? pr : vals).reduce((a, b) => (!a || b.h > a.h ? b : a), null);
        WDH.set(id, pick ? Math.round(pick.h * 10) / 10 : null);
      }
    } catch (e) {}
  }
  return WDH;
}
async function wikiHeightOf(t) {
  let q = t.wikidata;
  if (!q && t.wikipedia) q = (await wikiQids([t.wikipedia])).get(t.wikipedia);
  if (!q) return null;
  await wikiHeights([q]); return WDH.get(q) || null;
}
/* altura desde Wikipedia: Wikidata (P2048), ficha del artículo o texto («una altura de unos sesenta metros») */
const NUMW = {veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100};
const deacc = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const GENW = new Set('de del la las el los y san santa santo nuestra senora iglesia eliza ermita baseliza catedral katedrala parroquia parroquial torre dorrea castillo gaztelua palacio jauregia convento santuario basilica capilla edificio monumento the of church cathedral tower castle chapel'.split(' '));
const words = s => deacc(s).replace(/\(.*?\)/g, ' ').split(/[^a-z0-9]+/).filter(w => w.length > 2 && !GENW.has(w));
function wtHeight(wt, lang) {
  if (!wt) return null;
  let best = null;
  const unit = (n, u) => /pie|ft|feet|foot/i.test(u || '') ? n * 0.3048 : n;
  for (const m of wt.matchAll(/\|\s*(altura[\w_ ]*|height[\w_]*|architectural|tip|roof|spire[\w_]*)\s*=\s*([^\n|}]*)/gi)) {
    const v = m[2], n = parseFloat((/(\d+(?:[.,]\d+)?)/.exec(v) || [])[1]?.replace(',', '.')); if (!isFinite(n) || /km|msnm|sobre el nivel|altitud/i.test(v)) continue;
    const h = unit(n, v); if (h >= 5 && h <= 900 && (!best || h > best)) best = h;
  }
  if (best) return {h: best, how: 'ficha'};
  const txt = wt.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, '').replace(/\{\{[^{}]*\}\}/g, '').replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1');
  const KEY = /torre|campanario|chapitel|aguja|alcanza|mide|se eleva|de altura|de alto|tower|spire|steeple|tall|height/i, BAD = /nivel del mar|altitud|msnm|kil[oó]metro|km|cuadrad|m²|m2|longitud|anch|largo|di[aá]metro|superficie|profund|above sea|long\b|wide|terraza|coro|nave|b[oó]veda|cripta|clave|interior|retablo|puerta|ventana|roset[oó]n|s[oó]tano|mirador|balc[oó]n|planta|piso|nave|nave/i;
  let tw = null, any = null;
  for (const sen of txt.split(/(?<=[.;])\s+|\n/)) {
    if (!KEY.test(sen) || BAD.test(sen)) continue;
    const vals = [];
    for (const m of sen.matchAll(/(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:m\b|metros|metres|meters|pies|feet|ft\b)/gi)) vals.push(unit(parseFloat(m[1].replace(',', '.')), m[0]));
    for (const m of deacc(sen).matchAll(/\b(veinte|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien|ciento)\b[a-z ]{0,14}\s+metros/g)) vals.push(NUMW[m[1]]);
    const ok = vals.filter(v => v >= 8 && v <= 250); if (!ok.length) continue;
    const mx = Math.max(...ok);
    if (/torre|campanario|chapitel|aguja|tower|spire|steeple/i.test(sen)) tw = Math.max(tw || 0, mx); else any = Math.max(any || 0, mx);
  }
  const h = tw || any; return h ? {h, how: 'texto'} : null;
}
async function wapi(lang, params, ms = 12000) {
  const r = await fetchT(`https://${lang}.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*&` + params, {}, ms);
  return r.json();
}
async function wikiFill(list, center) {
  const todo = list.filter(o => o.cat !== 'cima' && o.est).slice(0, 35); if (!todo.length) return 0;
  // 1) Wikidata: altura (P2048) y artículos en es/en
  const wp = todo.filter(o => !o.wd && o.wp).map(o => o.wp);
  if (wp.length) { const m = await wikiQids(wp); for (const o of todo) if (!o.wd && o.wp && m.has(o.wp)) o.wd = m.get(o.wp); }
  const qs = [...new Set(todo.filter(o => o.wd).map(o => o.wd))], ents = {};
  for (let i = 0; i < qs.length; i += 50) { try { const r = await fetchT('https://www.wikidata.org/w/api.php?action=wbgetentities&props=claims|sitelinks&sitefilter=eswiki|enwiki&format=json&origin=*&ids=' + qs.slice(i, i + 50).join('|'), {}, 12000); Object.assign(ents, (await r.json()).entities || {}); } catch (e) {} }
  for (const o of todo) {
    const en = o.wd && ents[o.wd]; if (!en) continue;
    const vals = ((en.claims || {}).P2048 || []).filter(c => c.rank !== 'deprecated' && c.mainsnak && c.mainsnak.datavalue).map(c => { const v = c.mainsnak.datavalue.value, u = String(v.unit || '').split('/').pop(); return parseFloat(v.amount) * (WU[u] || NaN); }).filter(h => isFinite(h) && h > 0 && h < 1000);
    if (vals.length) { o.h = Math.round(Math.max(...vals)); o.est = false; o.src = 'Wikidata'; }
    const sl = en.sitelinks || {}; if (sl.eswiki) o.art = ['es', sl.eswiki.title]; else if (sl.enwiki) o.art = ['en', sl.enwiki.title];
  }
  for (const o of todo) if (!o.art && o.wp) { const m = /^(es|en):(.+)$/.exec(o.wp); if (m) o.art = [m[1], m[2]]; }
  // 2) artículos geolocalizados cerca (para lo que no está enlazado en OpenStreetMap)
  if (todo.some(o => !o.art && o.est)) {
    try {
      const g = await wapi('es', `action=query&list=geosearch&gscoord=${center.lat}|${center.lon}&gsradius=10000&gslimit=500`);
      const pages = (g.query && g.query.geosearch) || [];
      for (const o of todo) {
        if (o.art || !o.est) continue;
        const ow = words(o.name); let best = null;
        for (const p of pages) {
          const dkm = hav(o.lat, o.lon, p.lat, p.lon); if (dkm > 0.25) continue;
          const pw = words(p.title), sh = ow.filter(w => pw.some(x => x === w || (w.length > 4 && x.length > 4 && (x.startsWith(w.slice(0, 4)) && w.startsWith(x.slice(0, 4)))))).length;
          const typ = /iglesia|catedral|ermita|torre|castillo|palacio|bas[ií]lica|parroquia|convento|santuario|faro|monumento/i.test(p.title);
          const sc = sh * 2 + (typ ? 1 : 0) - dkm * 4;
          if ((sh >= 1 || (dkm < 0.08 && typ)) && (!best || sc > best.sc)) best = {sc, t: p.title};
        }
        if (best) o.art = ['es', best.t];
      }
    } catch (e) {}
  }
  // 3) ficha o texto del artículo
  for (const lang of ['es', 'en']) {
    const need = todo.filter(o => o.est && o.art && o.art[0] === lang), titles = [...new Set(need.map(o => o.art[1]))];
    for (let i = 0; i < titles.length; i += 15) {
      try {
        const r = await wapi(lang, 'action=query&prop=revisions&rvprop=content&rvslots=main&redirects=1&titles=' + encodeURIComponent(titles.slice(i, i + 15).join('|')), 20000);
        const q = r.query || {}, fw = {}, wt = {};
        for (const x of [...(q.normalized || []), ...(q.redirects || [])]) fw[x.from] = x.to;
        for (const p of q.pages || []) { const rv = p.revisions && p.revisions[0]; wt[p.title] = rv && (rv.slots ? rv.slots.main.content : rv.content); }
        for (const o of need) { let k = o.art[1]; for (let n = 0; n < 3 && fw[k]; n++) k = fw[k]; const hh = wtHeight(wt[k], lang); if (hh) { o.h = Math.round(hh.h); o.est = false; o.src = 'Wikipedia'; o.how = hh.how; } }
      } catch (e) {}
    }
  }
  for (const o of todo) if (o.art) o.url = `https://${o.art[0]}.wikipedia.org/wiki/` + encodeURIComponent(o.art[1].replace(/ /g, '_'));
  return todo.filter(o => o.src).length;
}
async function ovEnrich(list, base, center) {
  const n = await wikiFill(list, center);
  if (ovRes === list) { ovMsg = base + (n ? ` · ${n} alturas sacadas de Wikipedia` : ' · Wikipedia no tiene la altura de estos lugares'); drawEquipo(); }
}
async function overpass() {
  let p; try { p = await ovCenter(); } catch (e) { ovMsg = GPS_NO; drawEquipo(); return; }
  const R = 15000;
  ovMsg = 'Buscando los lugares más destacados en OpenStreetMap…'; ovRes = []; drawEquipo();
  const bb = r0 => { const dl = r0 / 110540, dn = r0 / (111320 * Math.cos(rad(p.lat))); return `${(p.lat - dl).toFixed(4)},${(p.lon - dn).toFixed(4)},${(p.lat + dl).toFixed(4)},${(p.lon + dn).toFixed(4)}`; };
  const q = `[out:json][timeout:60][bbox:${bb(R)}];(`
    + `nwr["building"~"^(cathedral|church|chapel|basilica|mosque|temple|synagogue|castle|tower)$"]["name"];`
    + `nwr["amenity"="place_of_worship"]["name"];`
    + `nwr["man_made"~"^(tower|lighthouse|water_tower|windmill|chimney|obelisk|mast|communications_tower)$"]["name"];`
    + `nwr["man_made"~"^(tower|chimney|mast|communications_tower)$"]["height"](if:number(t["height"])>=40);`
    + `nwr["historic"~"^(castle|tower|church|city_gate|fort)$"]["name"];`
    + `nwr["historic"="monument"]["name"]["wikidata"];`
    + `nwr["tourism"="attraction"]["name"]["wikidata"];`
    + `nwr["building"]["height"](if:number(t["height"])>=40);`
    + `nwr["building"]["building:levels"](if:number(t["building:levels"])>=14);`
    + `)->.a;node["natural"="peak"]["name"]["ele"](${bb(R * 2)})->.b;.a out center 300;.b out 80;`;
  try {
    if (/tu posición|el punto del mapa/.test(p.name)) { try { const g = await (await fetchT(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=10&accept-language=es&lat=${p.lat}&lon=${p.lon}`, {}, 6000)).json(), a = g.address || {}; p.city = a.city || a.town || a.village || a.municipality || a.county || ''; } catch (e) {} }
    else p.city = String(p.name || '').split(/[,(]/)[0].trim();
    const r = await overpassFetch(q, 45000), jj = await r.json(), all = [];
    for (const e of jj.elements || []) {
      const t = e.tags || {}, lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon; if (!isFinite(lat)) continue;
      const km = hav(p.lat, p.lon, lat, lon), wiki = (t.wikidata ? 4 : 0) + (t.wikipedia ? 2 : 0);
      if (t.natural === 'peak') { const el = num(t.ele); if (!isFinite(el)) continue; all.push({name: t['name:es'] || t.name, lat, lon, h: 0, elev: el, shape: 'pico', km, cat: 'cima', lab: 'Cima', wd: t.wikidata, wp: t.wikipedia, sc: 2 + el / 400 + wiki * 0.6 - km / 6}); continue; }
      const ty = OVT.find(x => x[0](t)); let h = num(t.height), est = false;
      if (!isFinite(h) || h <= 0) { const lv = num(t['building:levels']); h = isFinite(lv) && lv > 0 ? Math.round(lv * 3.2 + 3) : ty[3]; est = true; }
      if (!h) continue;
      const name = t['name:es'] || t.name || (ty[2] + ' de ' + Math.round(h) + ' m');
      all.push({name, lat, lon, h, est, elev: null, shape: ty[5], km, cat: ty[1], lab: ty[2], wd: t.wikidata, wp: t.wikipedia, city: t['addr:city'] || p.city, sc: ty[4] + wiki + Math.min(h, 150) / 15 + (est ? 0 : 0.5) + (t.name ? 0 : -2) - km / 4});
    }
    all.sort((x, y) => y.sc - x.sc);
    const out = []; let peaks = 0;
    for (const o of all) {
      if (out.some(x => (x.name.toLowerCase() === o.name.toLowerCase() && hav(x.lat, x.lon, o.lat, o.lon) < 0.3) || (x.cat === o.cat && x.lab === o.lab && hav(x.lat, x.lon, o.lat, o.lon) < 0.12))) continue;
      if (o.cat === 'cima' && ++peaks > 12) continue;
      out.push(o); if (out.length >= 50) break;
    }
    ovRes = out;
    ovMsg = ovRes.length ? `${ovRes.length} lugares destacados cerca de ${p.name}, ordenados por importancia` : 'No he encontrado lugares destacados en la zona.';
    if (ovRes.length) { const base = ovMsg; ovMsg += ' · consultando alturas en Wikipedia…'; setTimeout(() => ovEnrich(ovRes, base, p).catch(() => { ovMsg = base; drawEquipo(); }), 0); }
  } catch (e) { ovMsg = 'Los servidores de OpenStreetMap están saturados ahora mismo (he probado varios). Vuelve a intentarlo en unos minutos.'; }
  drawEquipo();
}
async function addOv(i) {
  const o = ovRes[i]; if (!o) return; let elev = o.elev;
  if (elev == null && ONLINE) { try { elev = Math.round((await elevs([[o.lat, o.lon]]))[0]); } catch (e) {} }
  const d = {kind: 'subj', name: o.name, lat: +o.lat.toFixed(5), lon: +o.lon.toFixed(5), h: o.shape === 'pico' ? 2 : Math.round(o.h), shape: o.shape};
  if (elev != null) d.elev = elev;
  const id = 'u-' + Date.now().toString(36); await put(id, d); ovRes.splice(i, 1); drawEquipo(); return id;
}

/* ================= VISOR RA ================= */
const RA = {center: null, cam: false, stream: null, ori: null, key: '', paths: null, drag: null};
function raPlace() { return place(); }
function raBuild() {
  const p = raPlace(), date = $('raFecha').value;
  if (!date || !isFinite(p.lat)) return null;
  const key = [p.lat, p.lon, date, items('subj').length].join();
  if (RA.key === key && RA.paths) return RA.paths;
  const o = new A.Observer(p.lat, p.lon, 30), t0 = midnight(date, p.tz), sun = [], moon = [], mw = [];
  for (let m = 0; m <= 1440; m += 10) {
    const d = new Date(t0.getTime() + m * 6e4), s = hor('Sun', d, o), mo = hor('Moon', d, o);
    const g = A.Horizon(d, o, 17.761, -29.008, 'normal');
    sun.push({m, ...s}); moon.push({m, ...mo}); mw.push({m, alt: g.altitude, az: g.azimuth, dark: s.alt < -12});
  }
  const subs = items('subj').map(s => {
    const km = hav(p.lat, p.lon, s.lat, s.lon); if (km > 60 || km < 0.05) return null;
    return {name: s.name, az: bearing(p.lat, p.lon, s.lat, s.lon), alt: deg(Math.atan((s.h + ((s.elev ?? 0) - (p.elev ?? (s.elev ?? 0)))) / (km * 1000))) - deg(km * 1000 * 0.87 / (2 * 6371000)), km};
  }).filter(Boolean);
  RA.key = key; RA.paths = {p, o, t0, sun, moon, mw, subs};
  return RA.paths;
}
function worldVec(az, alt) { const a = rad(az), h = rad(alt); return [Math.sin(a) * Math.cos(h), Math.cos(a) * Math.cos(h), Math.sin(h)]; }
function oriBasis(o) {
  const a = rad(o.a), b = rad(o.b), g = rad(o.g), cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(b), sB = Math.sin(b), cG = Math.cos(g), sG = Math.sin(g);
  const m11 = cA * cG - sA * sB * sG, m12 = -cB * sA, m13 = cG * sA * sB + cA * sG;
  const m21 = cG * sA + cA * sB * sG, m22 = cA * cB, m23 = sA * sG - cA * cG * sB;
  const m31 = -cB * sG, m32 = sB, m33 = cB * cG;
  const f = [-m13, -m23, -m33], r = [m11, m21, m31], u = [m12, m22, m32];
  const th = rad((screen.orientation && screen.orientation.angle) || window.orientation || 0), c = Math.cos(th), s = Math.sin(th);
  return {f, right: [c * r[0] - s * u[0], c * r[1] - s * u[1], c * r[2] - s * u[2]], up: [s * r[0] + c * u[0], s * r[1] + c * u[1], s * r[2] + c * u[2]]};
}
const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
function raDraw() {
  const cv = $('raCv'), P = raBuild(); if (!P || cur !== 'ra') return;
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const tm = +$('raT').value, T = tf(P.p.tz), now = new Date(P.t0.getTime() + tm * 6e4);
  const sNow = hor('Sun', now, P.o), mNow = hor('Moon', now, P.o);
  $('raTv').textContent = T(now) + ' · ' + luz(sNow.alt).toLowerCase();
  let proj, fovTxt = '';
  if (RA.cam && RA.ori) {
    const B = oriBasis(RA.ori), F = (H / 2) / Math.tan(rad(+$('raF').value) / 2), off = +$('raO').value;
    proj = (az, alt) => { const w = worldVec(az + off, alt), z = dot(w, B.f); if (z <= 0.05) return null; return [W / 2 + dot(w, B.right) / z * F, H / 2 - dot(w, B.up) / z * F]; };
    const hd = (deg(Math.atan2(B.f[0], B.f[1])) - off + 360) % 360;
    fovTxt = `Rumbo ${Math.round(hd)}° · inclinación ${Math.round(deg(Math.asin(B.f[2])))}°`;
    x.clearRect(0, 0, W, H);
  } else {
    if (RA.center == null) RA.center = mNow.alt > -5 ? mNow.az : sNow.az;
    const fov = +$('raZ').value, k = W / fov, hy = H * 0.68, c = RA.center;
    proj = (az, alt) => { const dx = ((az - c + 540) % 360) - 180; if (Math.abs(dx) > fov / 2 + 8) return null; return [W / 2 + dx * k, hy - alt * k]; };
    const [c1, c2] = sky(sNow.alt), g = x.createLinearGradient(0, 0, 0, hy);
    g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, W, hy);
    x.fillStyle = '#0c0d18'; x.fillRect(0, hy, W, H - hy);
    $('raZv').textContent = fov + '°';
  }
  x.font = '13px Inter,system-ui,sans-serif'; x.textAlign = 'center'; x.lineWidth = 1;
  // horizonte y rejilla
  const line = (pts, col, w, dash) => { x.strokeStyle = col; x.lineWidth = w; x.setLineDash(dash || []); x.beginPath(); let pen = false; for (const q of pts) { if (!q) { pen = false; continue; } if (!pen) { x.moveTo(q[0], q[1]); pen = true; } else x.lineTo(q[0], q[1]); } x.stroke(); x.setLineDash([]); };
  for (const alt of [0, 10, 20, 30, 45, 60]) { const pts = []; for (let az = 0; az <= 360; az += 2) pts.push(proj(az, alt)); line(pts, alt ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.55)', alt ? 1 : 1.5); }
  const CARD = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  for (let az = 0; az < 360; az += 15) { const q = proj(az, 0); if (!q) continue; x.fillStyle = az % 45 ? 'rgba(255,255,255,.45)' : '#fff'; x.fillText(az % 45 ? String(az) : CARD[az / 45], q[0], q[1] + (az % 45 ? 16 : 20)); }
  // trayectorias
  const path = (arr, col, lbl, cond) => {
    line(arr.map(p => p.alt > -6 && (!cond || cond(p)) ? proj(p.az, p.alt) : null), col, 2, lbl ? null : [6, 6]);
    if (lbl) for (const p of arr) if (p.m % 60 === 0 && p.alt > -2) { const q = proj(p.az, p.alt); if (!q) continue; x.fillStyle = col; x.beginPath(); x.arc(q[0], q[1], 3, 0, 7); x.fill(); x.fillText(String(p.m / 60).padStart(2, '0'), q[0], q[1] - 8); }
  };
  path(P.sun, '#ffd27a', true); path(P.moon, '#f4efe0', true); path(P.mw, '#b48cff', false, p => p.dark);
  // sujetos
  const placed = [];
  for (const s of P.subs.map(s => ({...s, a: proj(s.az, 0), b: proj(s.az, Math.max(s.alt, 0.3))})).filter(s => s.a && s.b).sort((u, v) => u.km - v.km)) {
    x.strokeStyle = '#42CFFC'; x.lineWidth = 3; x.beginPath(); x.moveTo(s.a[0], s.a[1]); x.lineTo(s.b[0], s.b[1]); x.stroke();
    const t = `${s.name.split(' (')[0]} · ${nf(s.km)} km`, w = x.measureText(t).width + 8; let y = s.b[1] - 10;
    while (placed.some(q => Math.abs(q.x - s.b[0]) < (q.w + w) / 2 && Math.abs(q.y - y) < 16)) y -= 17;
    placed.push({x: s.b[0], y, w});
    if (y < s.b[1] - 12) { x.strokeStyle = 'rgba(66,207,252,.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(s.b[0], s.b[1]); x.lineTo(s.b[0], y + 4); x.stroke(); }
    x.fillStyle = 'rgba(29,31,51,.75)'; x.fillRect(s.b[0] - w / 2, y - 13, w, 17); x.fillStyle = '#42CFFC'; x.fillText(t, s.b[0], y);
  }
  // cuerpos a la hora elegida
  const body = (h, col, r, lbl) => { const q = proj(h.az, h.alt); if (!q || h.alt < -3) return; x.fillStyle = col; x.beginPath(); x.arc(q[0], q[1], r, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '600 14px Inter,system-ui,sans-serif'; x.fillText(lbl, q[0], q[1] + r + 18); x.font = '13px Inter,system-ui,sans-serif'; };
  const il = Math.round(A.Illumination('Moon', now).phase_fraction * 100);
  body(sNow, '#ffd27a', 10, `Sol ${Math.round(sNow.az)}° · ${nf(sNow.alt)}°`);
  body(mNow, '#f4efe0', 10, `Luna ${il} % · ${Math.round(mNow.az)}° · ${nf(mNow.alt)}°`);
  if (fovTxt) { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(8, 8, 250, 26); x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText(fovTxt, 16, 26); x.textAlign = 'center'; }
  $('raFv').textContent = $('raF').value + '°'; $('raOv').textContent = (+$('raO').value > 0 ? '+' : '') + $('raO').value + '°';
}
function raLoop() { if (!RA.cam || cur !== 'ra') return; raDraw(); requestAnimationFrame(raLoop); }
function onOri(e) { if (e.alpha == null) return; if (e.type === 'deviceorientation' && RA.ori && RA.ori.abs) return; let a = e.alpha; if (e.webkitCompassHeading != null) a = (360 - e.webkitCompassHeading + 360) % 360; RA.ori = {a, b: e.beta, g: e.gamma, abs: e.type === 'deviceorientationabsolute' || e.webkitCompassHeading != null}; }
async function raCamOn() {
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') { if (await DeviceOrientationEvent.requestPermission() !== 'granted') throw new Error('perm'); }
    const s = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: 'environment'}}, audio: false});
    RA.stream = s; const v = $('raVid'); v.srcObject = s; v.hidden = false; await v.play();
    addEventListener('deviceorientationabsolute', onOri); addEventListener('deviceorientation', onOri);
    RA.cam = true; document.querySelector('.rawrap').classList.add('cam');
    for (const el of document.querySelectorAll('.camonly')) el.hidden = false; $('raZl').hidden = true;
    setTb('raCam', 'sky', 'Panorama');
    $('raMsg').textContent = 'Apunta con el móvil. Si la luna o el sol no coinciden con su marca, ajusta el campo de visión y la corrección de brújula. Aléjate de objetos metálicos.';
    setTimeout(() => { if (!RA.ori) $('raMsg').textContent = 'La cámara funciona, pero el navegador no da la brújula del móvil: la superposición no se puede orientar.'; }, 2500);
    raLoop();
  } catch (e) {
    raCamOff();
    $('raMsg').textContent = 'Aquí no se permite usar la cámara ni la brújula (dentro de Claude están bloqueadas). Funcionan con PEP abierto como web propia en el navegador del móvil. Mientras, usa el panorama.';
  }
}
function raCamOff() {
  if (RA.stream) for (const t of RA.stream.getTracks()) t.stop();
  RA.stream = null; RA.cam = false; RA.ori = null; $('raVid').hidden = true; document.querySelector('.rawrap').classList.remove('cam');
  removeEventListener('deviceorientationabsolute', onOri); removeEventListener('deviceorientation', onOri);
  for (const el of document.querySelectorAll('.camonly')) el.hidden = true; $('raZl').hidden = false; setTb('raCam', 'camera', 'Cámara');
}
$('raCam').addEventListener('click', () => { if (RA.cam) { raCamOff(); raDraw(); } else raCamOn(); });
for (const id of ['fRa', 'fRa0']) { $(id).addEventListener('input', () => { if (id === 'fRa0') { $('eFecha').value = $('raFecha').value; RA.key = ''; } raDraw(); }); }
document.querySelectorAll('[data-ctr]').forEach(b => b.addEventListener('click', () => {
  const P = raBuild(); if (!P) return; const now = new Date(P.t0.getTime() + +$('raT').value * 6e4);
  if (b.dataset.ctr === 'mw') { const best = P.mw.filter(p => p.dark && p.alt > 0).sort((a, c) => c.alt - a.alt)[0]; if (best) { RA.center = best.az; $('raT').value = Math.min(1435, best.m); } else { $('raMsg').textContent = 'Esta noche el núcleo de la Vía Láctea no sube sobre el horizonte con cielo oscuro.'; } }
  else RA.center = hor(b.dataset.ctr === 'sun' ? 'Sun' : 'Moon', now, P.o).az;
  raDraw();
}));
$('raCv').addEventListener('pointerdown', e => { if (RA.cam) return; RA.drag = {x: e.clientX, c: RA.center}; $('raCv').setPointerCapture(e.pointerId); });
$('raCv').addEventListener('pointermove', e => { if (!RA.drag) return; const k = $('raCv').clientWidth / +$('raZ').value; RA.center = (RA.drag.c - (e.clientX - RA.drag.x) / k + 360) % 360; raDraw(); });
$('raCv').addEventListener('pointerup', () => { RA.drag = null; });
function drawRa() {
  if (!$('raFecha').value) $('raFecha').value = $('eFecha').value;
  const P = raBuild();
  if (P && RA.firstT == null) {
    const today = new Date().toLocaleDateString('sv-SE', {timeZone: P.p.tz});
    if ($('raFecha').value === today) { const n = new Date(); $('raT').value = Math.round((n - P.t0) / 6e4 / 5) * 5; }
    RA.firstT = 1;
  }
  raDraw();
}
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  try {
    const hadCtrl = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', {updateViaCache: 'none'}).then(r => { r.update().catch(() => {}); }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadCtrl && !window.__pepReloaded) { window.__pepReloaded = true; location.reload(); } });
  } catch (e) {}
}

/* ================= MAPA PRINCIPAL (v5) ================= */
const MP = {map: null, me: null, lay: null, errs: 0, ok: 0, play: null, bases: null, ref: null, tk: {}};
function L5() { prefs.L = Object.assign({sun: true, moon: true, mw: true, met: true, ecl: true, tw: true, sh: false, shH: 100, tool: 'none', base: 'Mapa'}, prefs.L || {}); return prefs.L; }
function mapTz() { const p = MP.me ? MP.me.getLatLng() : null; return p ? zoneFor({lat: p.lat, lon: p.lng}) : place().tz; }
function mapInit() {
  if (MP.map || !window.L) return !!MP.map;
  const p = place(), st = fxOn() || {lat: p.lat, lon: p.lon}; MP.moved = !!fxOn();
  MP.map = L.map('map', {zoomControl: false}).setView([st.lat, st.lon], 13);
  MP.bases = {
    'Mapa': L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '© OpenStreetMap'}),
    'Satélite': L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {maxZoom: 19, attribution: 'Esri, Maxar'}),
    'Relieve': L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {maxZoom: 17, attribution: '© OpenTopoMap'})};
  MP.ref = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {maxZoom: 19});
  for (const b of Object.values(MP.bases)) { b.on('tileerror', () => { MP.errs++; tileNote(); }); b.on('tileload', () => { MP.ok++; tileNote(); }); }
  setBase(L5().base, true);
  MP.lay = L.layerGroup().addTo(MP.map);
  MP.me = L.marker([st.lat, st.lon], {draggable: true, zIndexOffset: 1000, icon: L.divIcon({className: 'pin me', iconSize: [26, 26], iconAnchor: [13, 13]}), title: 'Tu punto de disparo (arrástralo)'}).addTo(MP.map);
  MP.me.on('drag', () => { MP.moved = true; mapDraw(); });
  MP.me.on('dragend', () => { setShot(MP.me.getLatLng()); mapDraw(); });
  MP.map.on('click', e => { if (MP.mode === 'sub') setMapSubj(e.latlng); else { MP.moved = true; MP.me.setLatLng(e.latlng); setShot(e.latlng); mapDraw(); } });
  MP.map.on('zoomend', mapDraw);
  MP.map.on('moveend', () => { if (!MP.moving) mapDraw(); });
  return true;
}
function setBase(n, quiet) {
  if (!MP.map) return;
  for (const b of Object.values(MP.bases)) MP.map.removeLayer(b);
  MP.map.removeLayer(MP.ref);
  (n === 'Híbrido' ? MP.bases['Satélite'] : MP.bases[n] || MP.bases['Mapa']).addTo(MP.map);
  if (n === 'Híbrido') MP.ref.addTo(MP.map);
  L5().base = n; if (!quiet) savePrefs();
  for (const b of $('lyBase').children) b.classList.toggle('on', b.dataset.b === n);
}
function tileNote() {
  const st = MP.ok ? 'ok' : MP.errs > 2 ? 'ko' : ''; if (st === MP.tst) return; MP.tst = st;
  if (st === 'ko') toast('Aquí no se carga el mapa de fondo (dentro de Claude están bloqueados los mapas externos). En la app instalada lo verás.', 8000);
}
let toastT = null;
function toast(t, ms = 4000) { $('mNote').textContent = t; clearTimeout(toastT); if (ms) toastT = setTimeout(() => { $('mNote').textContent = ''; }, ms); }
function mapTime() {
  const tz = mapTz(), ds = $('mFecha').value || new Date().toLocaleDateString('sv-SE', {timeZone: tz});
  const t0 = midnight(ds, tz); return {t0, d: new Date(t0.getTime() + +$('mT').value * 6e4), tz, ds};
}
function dayTracks(ll, t0) {
  const k = ll.lat.toFixed(3) + ',' + ll.lng.toFixed(3) + '|' + t0.getTime();
  if (MP.tk.k === k) return MP.tk;
  const o = new A.Observer(ll.lat, ll.lng, 30), sun = [], moon = [], mw = [];
  for (let m = 0; m <= 1440; m += 10) {
    const d = new Date(t0.getTime() + m * 6e4), g = A.Horizon(d, o, 17.761, -29.008, 'normal');
    sun.push({m, ...hor('Sun', d, o)}); moon.push({m, ...hor('Moon', d, o)}); mw.push({m, alt: g.altitude, az: g.azimuth});
  }
  const sa = (dir, a) => { const r = A.SearchAltitude('Sun', o, dir, t0, 1, a); return r && r.date < new Date(t0.getTime() + 864e5) ? r.date : null; };
  const rs = (b, dir) => { const r = A.SearchRiseSet(b, o, dir, t0, 1); return r && r.date < new Date(t0.getTime() + 864e5) ? r.date : null; };
  const tw = {sr: rs('Sun', 1), ss: rs('Sun', -1), mr: rs('Moon', 1), ms: rs('Moon', -1)};
  for (const a of [-18, -12, -6, -4, 6]) { tw['r' + a] = sa(1, a); tw['s' + a] = sa(-1, a); }
  MP.tk = {k, o, sun, moon, mw, tw};
  return MP.tk;
}
function mapDraw() {
  if (!MP.map || cur !== 'mapa') return;
  const Ls = L5(), ll = MP.me.getLatLng(), {t0, d, tz} = mapTime(), T = tf(tz), TK = dayTracks(ll, t0), o = TK.o;
  const sz = MP.map.getSize(), pc = MP.map.latLngToContainerPoint(ll), Rpx = Math.max(60, Math.min(sz.x, sz.y) * 0.4);
  const bb = MP.map.getBounds(), R = Math.max(300, MP.map.distance(bb.getNorthWest(), bb.getSouthEast()) * 0.55);
  const end = (az, k = 1) => dest(ll.lat, ll.lng, az, R * k);
  MP.lay.clearLayers();
  const line = (az, col, w, dash, k, tip) => L.polyline([[ll.lat, ll.lng], end(az, k)], {color: col, weight: w, dashArray: dash, opacity: .95, interactive: !!tip}).bindTooltip(tip || '', {sticky: true}).addTo(MP.lay);
  const polar = (az, alt) => { const r = Rpx * (1 - Math.max(-6, alt) / 90); return MP.map.containerPointToLatLng([pc.x + Math.sin(rad(az)) * r, pc.y - Math.cos(rad(az)) * r]); };
  const sun = hor('Sun', d, o), moon = hor('Moon', d, o), g = A.Horizon(d, o, 17.761, -29.008, 'normal'), il = A.Illumination('Moon', d).phase_fraction;
  if (Ls.sun || Ls.moon || Ls.mw) for (const a of [0, 30, 60]) { const pts = []; for (let z = 0; z <= 360; z += 5) pts.push(polar(z, a)); L.polyline(pts, {color: '#fff', weight: a ? 1 : 1.5, opacity: a ? .22 : .45, interactive: false}).addTo(MP.lay); }
  const arc = (pts, col, dash, ok = p => p.alt > 0, labels = true) => {
    let seg = [];
    const flush = () => { if (seg.length > 1) L.polyline(seg, {color: col, weight: 3, opacity: .95, dashArray: dash, interactive: false}).addTo(MP.lay); seg = []; };
    for (const p of pts) { if (ok(p)) seg.push(polar(p.az, p.alt)); else flush(); }
    flush();
    if (labels) for (const p of pts) if (p.m % 60 === 0 && p.m < 1440 && ok(p)) {
      const q = polar(p.az, p.alt);
      L.circleMarker(q, {radius: 3.5, color: col, weight: 1, fillColor: col, fillOpacity: 1, interactive: false}).addTo(MP.lay);
      L.marker(q, {interactive: false, icon: L.divIcon({className: 'hl', html: String(p.m / 60), iconSize: [22, 14], iconAnchor: [-4, 16]})}).addTo(MP.lay);
    }
  };
  const tw = TK.tw;
  if (Ls.sun) {
    for (const [t, col, nm] of [[tw.sr, '#ffd27a', 'Salida del sol'], [tw.ss, '#ff9f43', 'Puesta del sol']]) if (t) { const h = hor('Sun', t, o); line(h.az, col, 3, null, 1, `${nm}: ${T(t)} · ${Math.round(h.az)}°`); }
    arc(TK.sun, '#ffd27a');
    if (sun.alt > -6) line(sun.az, '#ffd27a', 7, null, 0.85, `Sol a las ${T(d)}: ${nf(sun.alt)}°`);
  }
  if (Ls.moon) {
    for (const [t, col, nm] of [[tw.mr, '#9fd8ff', 'Salida de la luna'], [tw.ms, '#6f8fbf', 'Puesta de la luna']]) if (t) { const h = hor('Moon', t, o); line(h.az, col, 3, null, 1, `${nm}: ${T(t)} · ${Math.round(h.az)}°`); }
    arc(TK.moon, '#e9eefb');
    if (moon.alt > 0) line(moon.az, '#f4efe0', 6, null, 0.85, `Luna a las ${T(d)}: ${nf(moon.alt)}° · ${Math.round(il * 100)} %`);
  }
  if (Ls.mw) {
    arc(TK.mw, '#b48cff', '6 6', p => p.alt > 0 && TK.sun[p.m / 10].alt < -12, false);
    if (g.altitude > 0 && sun.alt < -12) line(g.azimuth, '#b48cff', 5, '8 6', 0.75, `Núcleo de la Vía Láctea: ${nf(g.altitude)}°`);
  }
  let evTxt = '';
  if (Ls.met || Ls.ecl) {
    const evs = plnEvents(), day = 864e5;
    if (Ls.met) { const e = evs.find(x => x.cat === 'meteoros' && Math.abs(x.peak - d) < 2.5 * day); if (e) { const h = A.Horizon(d, o, e.ra / 15, e.dec, 'normal'); if (h.altitude > 0) line(h.azimuth, '#7fd4ff', 4, '3 6', 0.7, `${e.title}: radiante a ${Math.round(h.altitude)}°`); evTxt += `${e.title} (máximo ${df(tz)(e.peak)}). `; } }
    if (Ls.ecl) { const ds = d.toLocaleDateString('sv-SE', {timeZone: tz}); const e = evs.find(x => x.cat === 'eclipse' && x.d.toLocaleDateString('sv-SE', {timeZone: tz}) === ds); if (e) { const h = hor(e.body, e.d, o); line(h.az, '#FC3C4B', 5, '10 5', 0.9, `${e.title}: máximo a las ${T(e.d)}, ${Math.round(h.alt)}° de altura`); evTxt += `${e.title} a las ${T(e.d)}. `; } }
  }
  if (Ls.sh && sun.alt > 0.3) { const len = Math.min(20000, Ls.shH / Math.tan(rad(sun.alt))); L.polyline([[ll.lat, ll.lng], dest(ll.lat, ll.lng, (sun.az + 180) % 360, len)], {color: '#0b0c14', weight: 6, opacity: .8, interactive: true}).bindTooltip(`Sombra de ${Ls.shH} m: ${fmtD(len)}`, {sticky: true}).addTo(MP.lay); }
  const s = subj();
  // herramienta: campo de visión / profundidad de campo
  if (Ls.tool !== 'none') {
    const c = cam(), f = focal(), hf = 2 * deg(Math.atan(c.sw / 2 / f));
    const aim = s ? bearing(ll.lat, ll.lng, s.lat, s.lon) : moon.alt > 0 ? moon.az : sun.az;
    const D = s ? hav(ll.lat, ll.lng, s.lat, s.lon) * 1000 : R * 0.8, Lm = s ? D * 1.25 : R * 0.9;
    const fan = (r1, r2) => { const pts = []; for (let k2 = 0; k2 <= 16; k2++) pts.push(dest(ll.lat, ll.lng, aim - hf / 2 + hf * k2 / 16, r2)); for (let k2 = 16; k2 >= 0; k2--) pts.push(r1 > 0 ? dest(ll.lat, ll.lng, aim - hf / 2 + hf * k2 / 16, r1) : [ll.lat, ll.lng]); return pts; };
    L.polygon(fan(0, Lm), {color: '#A883F2', weight: 1.5, fillColor: '#8952EB', fillOpacity: .14, interactive: true}).bindTooltip(`Campo de visión: ${nf(hf)}° con ${f} mm`, {sticky: true}).addTo(MP.lay);
    if (Ls.tool === 'pdc') {
      const fd = s ? D : dof(f, ap(), c.coc, 1).H * 1000, q = dof(f, ap(), c.coc, fd / 1000), n2 = q.n * 1000, f2 = isFinite(q.f) ? Math.min(q.f * 1000, Lm) : Lm;
      L.polygon(fan(n2, f2), {color: '#42CFFC', weight: 1, fillColor: '#42CFFC', fillOpacity: .3, interactive: true}).bindTooltip(`Nítido de ${fmtD(q.n)} a ${fmtD(q.f)} (enfoque a ${fmtD(fd / 1000)}, f/${ap()})`, {sticky: true}).addTo(MP.lay);
      L.polyline(fan(fd, fd).slice(0, 17), {color: '#fff', weight: 2, dashArray: '4 4', interactive: false}).addTo(MP.lay);
    }
  }
  // puntos de interés y lugares
  for (const q of items('subj')) {
    const isS = s && q.id === s.id, mine = q.id === 'u-mapsubj';
    const m = L.marker([q.lat, q.lon], {draggable: mine, icon: L.divIcon({className: 'pin sub' + (isS ? ' on' : '') + (mine ? ' mapsub' : ''), iconSize: isS ? [20, 20] : [12, 12], iconAnchor: isS ? [10, 10] : [6, 6]}), title: q.name}).addTo(MP.lay);
    if (mine) m.on('dragend', ev => setMapSubj(ev.target.getLatLng(), true));
    m.bindTooltip(esc(q.name), {direction: 'top', permanent: isS});
    m.on('click', () => { prefs.subj = q.id; savePrefs(); if (mine) MP.subEdit = true; lunaUI(); mapDraw(); mapModeUI(); });
  }
  for (const q of items('place')) L.circleMarker([q.lat, q.lon], {radius: 4, color: '#A9ADCF', weight: 1, fillOpacity: .6}).bindTooltip(esc(q.name)).addTo(MP.lay);
  // paneles
  const set = (i, v) => { $(i).textContent = v; }, rng = (a, b) => a && b ? `${T(a)}–${T(b)}` : '–';
  $('mTv').textContent = T(d);
  $('mDay').textContent = d.toLocaleDateString('es-ES', {timeZone: tz, weekday: 'short', day: 'numeric', month: 'short'});
  $('pTw').innerHTML = [['Dorada', rng(tw['r-4'], tw.r6), rng(tw.s6, tw['s-4'])], ['Azul', rng(tw['r-6'], tw['r-4']), rng(tw['s-4'], tw['s-6'])], ['Civil', rng(tw['r-6'], tw.sr), rng(tw.ss, tw['s-6'])], ['Náutico', rng(tw['r-12'], tw['r-6']), rng(tw['s-6'], tw['s-12'])], ['Astro', rng(tw['r-18'], tw['r-12']), rng(tw['s-12'], tw['s-18'])]].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('');
  $('pNow').textContent = '· ahora ' + luz(sun.alt).toLowerCase();
  const azS = t => t ? ` (${Math.round(hor('Sun', t, o).az)}°)` : '', azM = t => t ? ` (${Math.round(hor('Moon', t, o).az)}°)` : '';
  set('mSun', `Azimut ${Math.round(sun.az)}° · altura ${nf(sun.alt)}°`);
  set('pSunRS', `Sale ${tw.sr ? T(tw.sr) + azS(tw.sr) : '–'} · se pone ${tw.ss ? T(tw.ss) + azS(tw.ss) : '–'}`);
  set('mShadow', sun.alt > 0.5 ? fmtD(1 / Math.tan(rad(sun.alt))) : '–');
  set('mMoon', (moon.alt > -1 ? `Azimut ${Math.round(moon.az)}° · altura ${nf(moon.alt)}°` : 'Bajo el horizonte') + ` · ${Math.round(il * 100)} %`);
  set('pMoonRS', `${phaseName(A.MoonPhase(d))} · sale ${tw.mr ? T(tw.mr) + azM(tw.mr) : '–'} · se pone ${tw.ms ? T(tw.ms) + azM(tw.ms) : '–'}` + (evTxt ? ' · ' + evTxt : ''));
  const mx = TK.mw.filter(p => TK.sun[p.m / 10].alt < -18).reduce((a, p) => p.alt > a.alt ? p : a, {alt: -90});
  set('mCore', g.altitude > 0 ? `Azimut ${Math.round(g.azimuth)}° · altura ${nf(g.altitude)}°` + (sun.alt < -18 ? '' : ' (cielo claro)') : 'Centro galáctico bajo el horizonte');
  set('pMw', mx.alt > 0 ? `Máxima altura de noche: ${Math.round(mx.alt)}° hacia las ${T(new Date(t0.getTime() + mx.m * 6e4))}` : 'Esta noche no sube con cielo oscuro');
  mapAlt(ll, s);
  if (s) {
    const km = hav(ll.lat, ll.lng, s.lat, s.lon), bz = bearing(ll.lat, ll.lng, s.lat, s.lon);
    const H = s.h + (+$('lDesn').value || 0), ang = deg(Math.atan(H / (km * 1000))) - deg(km * 1000 * 0.87 / (2 * 6371000));
    const lr = A3.res && Math.abs(A3.res.lat - ll.lat) < 1e-4 && Math.abs(A3.res.lon - ll.lng) < 1e-4 && A3.res.sid === s.id && A3.res.sl === s.lat + ',' + s.lon ? A3.res : null;
    L.polyline([[ll.lat, ll.lng], [s.lat, s.lon]], {color: lr ? (lr.blk ? '#FC3C4B' : '#2DECC1') : '#42CFFC', weight: lr ? 4 : 3, dashArray: lr && !lr.blk ? null : '2 6', interactive: !!lr}).bindTooltip(lr ? (lr.blk ? 'Tapado: ' + lr.txt : 'Vía libre hasta el sujeto') : '', {sticky: true}).addTo(MP.lay);
    set('mSub', `${nf(km)} km · ${Math.round(bz)}° · ${nf(ang)}° de alto` + (lr ? (lr.blk ? ' · tapado' : ' · vía libre') : ''));
    const dmn = Math.abs(((moon.az - bz + 540) % 360) - 180), dsn = Math.abs(((sun.az - bz + 540) % 360) - 180);
    $('mSubL').textContent = s.name.split(' (')[0] + (moon.alt > 0 && dmn < 3 ? ' · ¡luna casi alineada!' : sun.alt > -1 && dsn < 3 ? ' · ¡sol casi alineado!' : '');
  } else { set('mSub', 'Ninguno elegido'); $('mSubL').textContent = 'Toca un punto o usa el modo sujeto'; }
  drawChart(TK, d, t0, tz);
  mapThumb();
}
function drawChart(TK, d, t0, tz) {
  const el = $('mChart'), H = 86, W = fitW('mChart', H), x = m => m / 1440 * W, y = a => H / 2 - 4 - a / 90 * (H / 2 - 8), Ls = L5();
  let s = '';
  if (Ls.tw) for (let i = 0; i < TK.sun.length - 1; i++) s += `<rect x="${x(TK.sun[i].m).toFixed(1)}" y="0" width="${(x(10) + .6).toFixed(1)}" height="${H - 14}" fill="${luzC(TK.sun[i].alt)}"/>`;
  else s += `<rect width="${W}" height="${H - 14}" fill="#1d2147"/>`;
  s += `<line x1="0" y1="${y(0)}" x2="${W}" y2="${y(0)}" stroke="#fff" stroke-opacity=".5"/>`;
  const path = (arr, col, dash, ok = () => true) => { let p = '', pen = false; for (const q of arr) { if (!ok(q)) { pen = false; continue; } p += (pen ? 'L' : 'M') + x(q.m).toFixed(1) + ',' + y(q.alt).toFixed(1); pen = true; } return `<path d="${p}" fill="none" stroke="${col}" stroke-width="2.2"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`; };
  if (Ls.mw) s += path(TK.mw, '#b48cff', '4 4', q => TK.sun[q.m / 10].alt < -12);
  if (Ls.moon) s += path(TK.moon, '#e9eefb');
  if (Ls.sun) s += path(TK.sun, '#ffd27a');
  for (let hh = 0; hh <= 24; hh += 3) s += `<text x="${Math.min(W - 10, Math.max(8, x(hh * 60)))}" y="${H - 2}" fill="#A9ADCF" font-size="11" font-family="${FONT}" text-anchor="middle">${hh}</text>`;
  const m = +$('mT').value, cx = x(m);
  const at = arr => { const i = Math.min(arr.length - 2, Math.floor(m / 10)), f = (m - arr[i].m) / 10; return arr[i].alt * (1 - f) + arr[i + 1].alt * f; };
  s += `<line x1="${cx}" y1="0" x2="${cx}" y2="${H - 14}" stroke="#fff" stroke-width="2"/>`;
  if (Ls.sun) s += `<circle cx="${cx}" cy="${y(at(TK.sun))}" r="5" fill="#ffd27a" stroke="#14152a"/>`;
  if (Ls.moon) s += `<circle cx="${cx}" cy="${y(at(TK.moon))}" r="5" fill="#e9eefb" stroke="#14152a"/>`;
  el.innerHTML = s;
}
function drawMapa() {
  setTimeout(mapModeUI, 0);
  if (!$('mFecha').value) { const tz = place().tz; $('mFecha').value = new Date().toLocaleDateString('sv-SE', {timeZone: tz}); const n = new Date(); $('mT').value = Math.round((n - midnight($('mFecha').value, tz)) / 6e4); }
  if (!mapInit()) { toast('No se pudo cargar el mapa.'); return; }
  setTimeout(() => { MP.map.invalidateSize(); mapDraw(); }, 60);
}
$('fMap').addEventListener('input', mapDraw);
$('fMap').addEventListener('change', mapDraw);
(() => {
  const ch = $('mChart'); let drag = false, raf = 0;
  const setX = e => { const r = ch.getBoundingClientRect(); $('mT').value = Math.max(0, Math.min(1439, Math.round((e.clientX - r.left) / r.width * 1440))); if (!raf) raf = requestAnimationFrame(() => { raf = 0; mapDraw(); }); };
  ch.addEventListener('pointerdown', e => { drag = true; ch.setPointerCapture(e.pointerId); setX(e); });
  ch.addEventListener('pointermove', e => { if (drag) setX(e); });
  ch.addEventListener('pointerup', () => { drag = false; });
})();
const shiftDay = k => { const tz = mapTz(), d0 = midnight($('mFecha').value, tz); $('mFecha').value = new Date(d0.getTime() + (k * 24 + 12) * 36e5).toLocaleDateString('sv-SE', {timeZone: tz}); mapDraw(); };
$('mPrev').addEventListener('click', () => shiftDay(-1));
$('mDay').addEventListener('click', () => { const i = $('mFecha'); try { i.showPicker(); } catch (e) { i.focus(); i.click(); } });
$('mNext').addEventListener('click', () => shiftDay(1));
$('mNow').addEventListener('click', () => { const tz = mapTz(), n = new Date(); $('mFecha').value = n.toLocaleDateString('sv-SE', {timeZone: tz}); $('mT').value = Math.round((n - midnight($('mFecha').value, tz)) / 6e4); mapDraw(); });
$('mPlace').addEventListener('click', () => { const p = place(); MP.me.setLatLng([p.lat, p.lon]); setShot({lat: p.lat, lon: p.lon}); MP.map.setView([p.lat, p.lon], 13); mapDraw(); });
$('mPlan').addEventListener('click', () => {
  if (!lastLuna) { toast('Primero calcula un plan en Plan.'); return; }
  const r = lastLuna.res, tz = lastLuna.tz, ds = r.d.toLocaleDateString('sv-SE', {timeZone: tz});
  $('mFecha').value = ds; $('mT').value = Math.round((r.d - midnight(ds, tz)) / 6e4);
  MP.me.setLatLng([r.la, r.lo]); MP.moved = true; const s = subj();
  MP.moving = true; if (s) MP.map.fitBounds([[r.la, r.lo], [s.lat, s.lon]], {padding: [70, 70], maxZoom: 16}); else MP.map.setView([r.la, r.lo], 14); MP.moving = false;
  mapDraw();
});
$('mPlay').addEventListener('click', () => {
  const ic = n => { $('mPlay').innerHTML = icon(n); };
  if (MP.play) { clearInterval(MP.play); MP.play = null; ic('play'); return; }
  ic('pause');
  MP.play = setInterval(() => { let v = +$('mT').value + 5; if (v > 1439) v = 0; $('mT').value = v; mapDraw(); if (cur !== 'mapa') { clearInterval(MP.play); MP.play = null; ic('play'); } }, 120);
});
$('lMap').addEventListener('click', () => { location.hash = 'mapa'; setTimeout(() => $('mPlan').click(), 150); });
$('mSearchB').addEventListener('click', () => { $('mSearch').hidden = !$('mSearch').hidden; if (!$('mSearch').hidden) $('mQ').focus(); });
$('mSearchX').addEventListener('click', () => { $('mSearch').hidden = true; });
$('mLos').addEventListener('click', () => { $('mGeoBox').hidden = false; });
$('mGeoX').addEventListener('click', () => { $('mGeoBox').hidden = true; });
$('pnls').addEventListener('scroll', () => { const p = $('pnls'), i = Math.round(p.scrollLeft / (p.firstElementChild.offsetWidth + 8)); [...$('pdots').children].forEach((d, k) => d.classList.toggle('on', k === i)); }, {passive: true});
$('pdots').innerHTML = [...$('pnls').children].map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('') + '<b id="pTog" aria-label="Ocultar o mostrar los paneles"></b>';
const pnlMin = () => { $('pnls').classList.toggle('min', !!prefs.pmin); $('pTog').textContent = prefs.pmin ? '▾' : '▴'; };
$('pdots').addEventListener('click', () => { prefs.pmin = !prefs.pmin; savePrefs(); pnlMin(); setTimeout(() => MP.map && MP.map.invalidateSize(), 50); });
pnlMin();
/* capas */
const LAYERS = [['sun', '#ffd27a', 'Sol', 'Salida, puesta, trayectoria y posición'], ['moon', '#e9eefb', 'Luna', 'Salida, puesta, trayectoria y posición'], ['mw', '#b48cff', 'Vía Láctea', 'Centro galáctico con cielo oscuro'], ['met', '#7fd4ff', 'Lluvia de meteoros', 'Radiante de la lluvia activa esos días'], ['ecl', '#FC3C4B', 'Eclipse', 'Dirección del máximo si hay eclipse ese día'], ['tw', '#3553b0', 'Crepúsculos', 'Franjas de luz en el gráfico de 24 h'], ['sh', '#0b0c14', 'Sombra', 'Longitud de la sombra de un objeto']];
function layersUI() {
  const Ls = L5();
  $('lyList').innerHTML = LAYERS.map(([k, c, n, dsc]) => `<label class="ly"><i class="sw" style="background:${c}"></i><span>${n}<small>${dsc}</small></span>${k === 'sh' ? `<input type="number" id="lyShH" min="1" step="1" value="${Ls.shH}" aria-label="Altura del objeto en metros">` : ''}<input type="checkbox" data-ly="${k}"${Ls[k] ? ' checked' : ''}></label>`).join('');
  for (const b of $('lyTool').children) b.classList.toggle('on', b.dataset.t === Ls.tool);
  for (const b of $('lyBase').children) b.classList.toggle('on', b.dataset.b === Ls.base);
}
$('mLayersB').addEventListener('click', () => { layersUI(); $('layers').hidden = false; });
$('layersX').addEventListener('click', () => { $('layers').hidden = true; });
$('lyList').addEventListener('change', e => { const k = e.target.dataset.ly; if (k) L5()[k] = e.target.checked; if (e.target.id === 'lyShH') L5().shH = +e.target.value || 100; savePrefs(); mapDraw(); });
$('lyTool').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; L5().tool = b.dataset.t; savePrefs(); layersUI(); mapDraw(); });
$('lyBase').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; setBase(b.dataset.b); });

/* ================= BUSCADOR DE ALINEACIONES ================= */
let BUS = {run: 0, res: []};
function busUI() {
  const ss = items('subj'), p = place();
  const sel = $('bSuj').value || prefs.subj || (ss[0] && ss[0].id);
  $('bSuj').innerHTML = ss.map(s => [s, hav(p.lat, p.lon, s.lat, s.lon)]).sort((a, b) => a[1] - b[1]).map(([s, k]) => `<option value="${esc(s.id)}"${s.id === sel ? ' selected' : ''}>${esc(s.name)} · ${Math.round(k)} km</option>`).join('');
  if (!$('bIni').value) { const tz = p.tz, n = new Date(); $('bIni').value = n.toLocaleDateString('sv-SE', {timeZone: tz}); $('bFin').value = new Date(n.getTime() + 365 * 864e5).toLocaleDateString('sv-SE', {timeZone: tz}); }
  busVis();
}
function busVis() {
  const fijo = $('bModo').value === 'fijo';
  document.querySelectorAll('#fBus .libre').forEach(e => { e.hidden = fijo; });
  document.querySelectorAll('#fBus .fijo').forEach(e => { e.hidden = !fijo; });
  document.querySelectorAll('#fBus .moononly').forEach(e => { e.hidden = $('bTg').value !== 'moon'; });
}
$('bModo').addEventListener('change', busVis); $('bTg').addEventListener('change', busVis);
const bennett = h => 1 / Math.tan(rad(h + 7.31 / (h + 4.4))) / 60;
function lightOk(sa, want) { return !want || (want === 'tw' ? sa > -6 && sa < 6 : sa < -6); }
$('fBus').addEventListener('submit', async e => {
  e.preventDefault();
  const run = ++BUS.run, body = $('bTg').value === 'sun' ? 'Sun' : 'Moon', s = items('subj').find(x => x.id === $('bSuj').value);
  if (!s) return;
  const tz = s.tz || zoneFor(s), a = midnight($('bIni').value, tz), b = midnight($('bFin').value, tz), days = Math.min(1100, Math.round((b - a) / 864e5));
  const want = $('bLuz').value, ilMin = body === 'Moon' ? +$('bIl').value / 100 : 0, res = [];
  const fijo = $('bModo').value === 'fijo';
  let me = null, bz = 0, el = 0, D = 0;
  if (fijo) {
    const ll = MP.me ? MP.me.getLatLng() : null; me = ll ? {lat: ll.lat, lon: ll.lng} : place();
    D = hav(me.lat, me.lon, s.lat, s.lon) * 1000; bz = bearing(me.lat, me.lon, s.lat, s.lon);
    el = deg(Math.atan((s.h + (+$('lDesn').value || 0)) / D)) - deg(D * 0.87 / (2 * 6371000));
    if (D < 50) { $('bMsg').textContent = 'Tu punto del mapa está encima del sujeto: muévelo en la pestaña Mapa.'; return; }
    if (D > 60000) { $('bMsg').textContent = `Tu punto del mapa está a ${Math.round(D / 1000)} km de ${s.name}: colócalo cerca del sujeto en la pestaña Mapa (puedes buscarlo por nombre) y vuelve a buscar.`; $('bRes').innerHTML = ''; return; }
  }
  const o = new A.Observer((me || s).lat, (me || s).lon, 30);
  $('bRes').innerHTML = '';
  for (let i = 0; i <= days; i++) {
    if (run !== BUS.run) return;
    if (i % 15 === 0) { $('bMsg').textContent = `Buscando… ${Math.round(i / days * 100)} %`; await new Promise(r => setTimeout(r, 0)); }
    const d0 = new Date(a.getTime() + i * 864e5);
    if (!fijo) {
      const altT = +$('bAlt').value, geo = altT - bennett(altT);
      for (const dir of $('bMom').value === 'both' ? [1, -1] : [$('bMom').value === 'rise' ? 1 : -1]) {
        const t = A.SearchAltitude(body, o, dir, d0, 1, geo); if (!t || t.date >= new Date(d0.getTime() + 864e5)) continue;
        const h = hor(body, t.date, o), il = body === 'Moon' ? A.Illumination('Moon', t.date).phase_fraction : 1;
        if (il < ilMin) continue;
        const r = align(s, {d: t.date, alt: h.alt, az: h.az, dist: h.dist, body, r: radOf(body, h.dist)});
        if (!r || r.bad || r.dm / 1000 > +$('bDist').value || !lightOk(r.sun.alt, want)) continue;
        res.push({d: t.date, dir, alt: altT, az: r.az, il, sun: r.sun.alt, dm: r.dm, la: r.la, lo: r.lo});
      }
    } else {
      let prev = null;
      for (let m = 0; m <= 1440; m += 8) {
        const d = new Date(d0.getTime() + m * 6e4), h = hor(body, d, o), df0 = ((h.az - bz + 540) % 360) - 180;
        if (prev && Math.sign(df0) !== Math.sign(prev.df) && Math.abs(df0) < 10 && h.alt > el - 4 && h.alt < el + 4) {
          let lo2 = prev.d.getTime(), hi = d.getTime(), dl = prev.df;
          for (let k = 0; k < 12; k++) { const mid = (lo2 + hi) / 2, hm = hor(body, new Date(mid), o), dm2 = ((hm.az - bz + 540) % 360) - 180; if (Math.sign(dm2) === Math.sign(dl)) { lo2 = mid; dl = dm2; } else hi = mid; }
          const tt = new Date((lo2 + hi) / 2), hh = hor(body, tt, o), r0 = radOf(body, hh.dist);
          if (Math.abs(hh.alt - el) <= r0 + 0.6) {
            const il = body === 'Moon' ? A.Illumination('Moon', tt).phase_fraction : 1, sa = hor('Sun', tt, o).alt;
            if (il >= ilMin && lightOk(sa, want)) res.push({d: tt, az: hh.az, alt: hh.alt, il, sun: sa, off: hh.alt - el});
          }
        }
        prev = {d, df: df0};
      }
    }
  }
  res.sort((x, y) => x.d - y.d);
  BUS.res = res; BUS.s = s; BUS.fijo = fijo; BUS.me = me; BUS.body = body;
  $('bMsg').textContent = res.length ? `${res.length} oportunidades ${fijo ? 'desde tu punto del mapa' : 'con su punto de disparo'} para ${s.name}.` : 'No hay ninguna con esas condiciones. Prueba a ampliar fechas, distancia o tipo de luz.';
  const T = tf(tz), Dd = d => d.toLocaleDateString('es-ES', {timeZone: tz, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'});
  $('bRes').innerHTML = res.slice(0, 200).map((r, i) => `<article class="pl"><h4>${Dd(r.d)} · ${T(r.d)}</h4><p>${fijo ? `${body === 'Sun' ? 'Sol' : 'Luna'} ${r.off > 0 ? 'sobre' : 'en'} la punta (${r.off >= 0 ? '+' : ''}${nf(r.off)}°), azimut ${nf(r.az)}°` : `${r.dir > 0 ? 'Salida' : 'Puesta'} a ${nf(r.alt)}°, azimut ${nf(r.az)}°, desde ${nf(r.dm / 1000)} km`}${body === 'Moon' ? ` · luna al ${Math.round(r.il * 100)} %` : ''} · ${luz(r.sun).toLowerCase()}</p><div class="acts">${fijo ? `<button type="button" class="tb sm" data-bm="${i}" data-ic="map" data-l="Mapa"></button>` : `<button type="button" class="tb sm" data-bp="${i}" data-ic="plan" data-l="Planificar"></button><a class="tb sm" href="https://www.google.com/maps/search/?api=1&query=${r.la.toFixed(5)},${r.lo.toFixed(5)}" target="_blank" rel="noopener" data-ic="pin" data-l="Maps"></a>`}<button type="button" class="tb sm" data-bo="${i}" data-ic="obst" data-l="Obstáculos"></button><a class="tb sm" href="${esc(svUrl(fijo ? me.lat : r.la, fijo ? me.lon : r.lo, r.az, r.alt))}" target="_blank" rel="noopener" data-ic="street" data-l="Street View"></a><button type="button" class="tb sm" data-bk="${i}" data-ic="earth" data-l="Earth 3D"></button></div><p class="cap" data-lr="${i}"></p></article>`).join('') + (res.length && ONLINE ? `<button type="button" class="btn alt" id="bAll">Comprobar obstáculos de los ${Math.min(25, res.length)} primeros</button>` : '');
});
$('bRes').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const r = BUS.res[+(b.dataset.bp ?? b.dataset.bm)], s = BUS.s, tz = s.tz || zoneFor(s); if (!r) return;
  prefs.subj = s.id; savePrefs();
  if (b.dataset.bp) { $('lAlt').value = r.alt; goPlan({tg: BUS.body === 'Sun' ? 'sun' : 'moon', date: r.d.toLocaleDateString('sv-SE', {timeZone: tz}), mode: r.dir > 0 ? 'rise' : 'set'}); }
  else {
    const ds = r.d.toLocaleDateString('sv-SE', {timeZone: tz}); location.hash = 'mapa';
    setTimeout(() => { $('mFecha').value = ds; $('mT').value = Math.round((r.d - midnight(ds, tz)) / 6e4); if (BUS.me) MP.me.setLatLng([BUS.me.lat, BUS.me.lon]); lunaUI(); MP.map.fitBounds([[BUS.me.lat, BUS.me.lon], [s.lat, s.lon]], {padding: [60, 60], maxZoom: 15}); mapDraw(); }, 150);
  }
});
function drawBuscar() { busUI(); }

/* ================= GEODESIA: línea de visión ================= */
$('mLos').addEventListener('click', async () => {
  const s = subj(); if (!s || !MP.me) { $('mGeo').textContent = 'Elige un sujeto tocándolo en el mapa.'; return; }
  if (!ONLINE) { $('mGeo').textContent = 'La línea de visión necesita el modelo de terreno, que solo se puede consultar con PEP abierto como web (no dentro de Claude).'; $('mProf').innerHTML = ''; return; }
  const ll = MP.me.getLatLng(), D = hav(ll.lat, ll.lng, s.lat, s.lon) * 1000, bz = bearing(ll.lat, ll.lng, s.lat, s.lon), N = 60;
  const pts = []; for (let i = 0; i <= N; i++) pts.push(dest(ll.lat, ll.lng, bz, D * i / N));
  $('mGeo').textContent = 'Consultando el terreno…';
  try {
    const ev = await elevs(pts), kc = 0.87 / (2 * 6371000), eye = ev[0] + 1.7;
    const base = s.elev != null ? +s.elev : ev[N], top = base + s.h;
    const angT = Math.atan((top - eye - kc * D * D) / D);
    let blk = null, maxA = -9;
    for (let i = 1; i < N; i++) { const x = D * i / N, a = Math.atan((ev[i] - eye - kc * x * x) / x); if (a > maxA) maxA = a; if (!blk && a > angT) blk = {x, e: ev[i]}; }
    const desn = Math.round(base - ev[0]);
    $('mGeo').textContent = `Tu punto: ${Math.round(ev[0])} m · base del sujeto: ${Math.round(base)} m · desnivel ${desn > 0 ? '+' : ''}${desn} m. ` + (blk ? `El relieve tapa la vista a ${nf(blk.x / 1000)} km (${Math.round(blk.e)} m).` : `El relieve no tapa la punta del sujeto (edificios y árboles no están en el modelo).`);
    $('mDesn').hidden = false; $('mDesn').dataset.v = desn;
    // perfil
    const W = fitW('mProf', 160), pad = 30, mn = Math.min(...ev, eye) - 5, mx = Math.max(...ev, top) + 5, X = i => pad + (W - 2 * pad) * i / N, Y = e => 140 - (e - mn) / (mx - mn) * 120;
    $('mProf').innerHTML = `<path d="M${X(0)},150 ${ev.map((e, i) => `L${X(i).toFixed(1)},${Y(e).toFixed(1)}`).join(' ')} L${X(N)},150Z" fill="#45497A"/><line x1="${X(0)}" y1="${Y(eye)}" x2="${X(N)}" y2="${Y(top)}" stroke="${blk ? '#FC3C4B' : '#2DECC1'}" stroke-width="2" stroke-dasharray="6 4"/><line x1="${X(N)}" y1="${Y(base)}" x2="${X(N)}" y2="${Y(top)}" stroke="#42CFFC" stroke-width="4"/><circle cx="${X(0)}" cy="${Y(eye)}" r="5" fill="#A883F2"/><text x="${X(0)}" y="14" fill="#A9ADCF" font-size="12" font-family="${FONT}">Tú</text><text x="${X(N)}" y="14" fill="#A9ADCF" font-size="12" font-family="${FONT}" text-anchor="end">${esc(s.name.split(' (')[0])} · ${nf(D / 1000)} km</text>`;
  } catch (e) { $('mGeo').textContent = 'No se pudo consultar el terreno.'; }
});
$('mDesn').addEventListener('click', () => { $('lDesn').value = $('mDesn').dataset.v; $('mGeo').textContent += ' Desnivel aplicado al plan.'; mapDraw(); });

/* ================= TRAZAS Y ESTRELLA POLAR ================= */
try { A.DefineStar('Star1', 2.5303, 89.2641, 433); } catch (e) {}
function drawTrazas() {
  const c = cam(), f = focal(), dur = +$('trDur').value, ex = +$('trExp').value, gap = +$('trGap').value, dec = +$('trDir').value;
  if (dur > 0) {
    const arc = 15.041 * dur / 60, hf = 2 * deg(Math.atan(c.sw / 2 / f)), px = arc * Math.cos(rad(dec)) / hf * c.px;
    $('trArc').textContent = nf(arc) + '° alrededor del polo';
    $('trPx').textContent = Math.round(px).toLocaleString('es-ES') + ' px (' + Math.round(px / c.px * 100) + ' % del ancho)';
    if (ex > 0) { const n = Math.ceil(dur * 60 / (ex + gap)); $('trN').textContent = n + ' fotos'; $('trNc').textContent = `Unos ${nf(n * 25 / 1024)} GB en RAW. Apílalas con StarStaX o Sequator; deja el intervalómetro en ${fmtS(ex)} + ${gap} s.`; }
    const npf = (35 * ap() + 30 * c.sw / c.px * 1000) / f;
    $('trCap').textContent = `Con ${f} mm, una estrella deja de verse puntual a partir de ${fmtS(npf)} (NPF). ${dur >= 30 ? 'Para trazas largas, apila muchas fotos cortas mejor que una sola exposición: menos ruido y sin sobrecalentar el sensor.' : ''}`;
  }
  const p = place(), ds = $('poF').value, hm = $('poH').value;
  if (!ds || !hm || !isFinite(p.lat)) return;
  const t0 = midnight(ds, p.tz), [hh, mi] = hm.split(':').map(Number), d = new Date(t0.getTime() + (hh * 60 + mi) * 6e4);
  const o = new A.Observer(p.lat, p.lon, 30), e = A.Equator('Star1', d, o, true, true), h = A.Horizon(d, o, e.ra, e.dec, 'normal');
  const lst = (A.SiderealTime(d) + p.lon / 15 + 48) % 24, ha = (lst - e.ra + 48) % 24, ang = (360 - ha * 15) % 360, clock = ang / 30;
  const ck = (x => { let hh2 = Math.floor(x), mm = Math.round((x - hh2) * 60); if (mm === 60) { hh2++; mm = 0; } return (hh2 % 12 || 12) + ':' + String(mm).padStart(2, '0'); });
  $('poAlt').textContent = `${nf(h.altitude)}° · azimut ${nf(h.azimuth)}°`;
  const C = 120, R = 80, px2 = C + Math.sin(rad(ang)) * R, py2 = C - Math.cos(rad(ang)) * R;
  let marks = ''; for (let i = 0; i < 12; i++) { const a = rad(i * 30); marks += `<text x="${C + Math.sin(a) * (R + 22)}" y="${C - Math.cos(a) * (R + 22) + 5}" fill="#A9ADCF" font-size="13" font-family="${FONT}" text-anchor="middle">${i || 12}</text>`; }
  $('poDial').innerHTML = `<circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="#45497A" stroke-width="2"/>${marks}<line x1="${C - 8}" y1="${C}" x2="${C + 8}" y2="${C}" stroke="#A9ADCF"/><line x1="${C}" y1="${C - 8}" x2="${C}" y2="${C + 8}" stroke="#A9ADCF"/><line x1="${C}" y1="${C}" x2="${px2}" y2="${py2}" stroke="#42CFFC" stroke-dasharray="3 4"/><circle cx="${px2}" cy="${py2}" r="7" fill="#fff"/><text x="${C}" y="${C + 26}" fill="#A9ADCF" font-size="12" font-family="${FONT}" text-anchor="middle">Polo</text>`;
  $('poCap').textContent = `Mirando al norte a simple vista, la polar está en la posición de las ${ck(clock)} alrededor del polo celeste (a ${nf(90 - e.dec, 2)}° de él). En un buscador polar que invierte la imagen, búscala en la posición de las ${ck((clock + 6) % 12)}. Desde ${p.name}, el polo está a ${nf(p.lat)}° de altura sobre el norte.`;
}
for (const id of ['fTr', 'fPol']) { $(id).addEventListener('input', drawTrazas); $(id).addEventListener('change', drawTrazas); }
$('poNow').addEventListener('click', () => { const tz = place().tz, n = new Date(); $('poF').value = n.toLocaleDateString('sv-SE', {timeZone: tz}); $('poH').value = n.toLocaleTimeString('es-ES', {timeZone: tz, hour: '2-digit', minute: '2-digit'}); drawTrazas(); });

/* ================= v4.4: GPS, búsqueda de sitios, obstáculos y vista 3D ================= */
function gpsPos() {
  return new Promise((ok, ko) => {
    if (!navigator.geolocation) return ko(new Error('nogps'));
    navigator.geolocation.getCurrentPosition(p => ok({lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy}), ko, {enableHighAccuracy: true, timeout: 15000, maximumAge: 60000});
  });
}
const GPS_NO = 'No se pudo obtener tu posición. Dentro de Claude el GPS está bloqueado; en la app instalada, revisa que Chrome tenga permiso de ubicación.';
async function geocode(q) {
  const c = parseCoords(q); if (c) return [{name: q.trim(), lat: c[0], lon: c[1]}];
  if (!ONLINE) throw new Error('offline');
  const r = await fetchT('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=es&q=' + encodeURIComponent(q));
  return (await r.json()).map(x => ({name: x.display_name, lat: +x.lat, lon: +x.lon}));
}
/* --- mapa: GPS, búsqueda y guardar lugar --- */
$('mGps').addEventListener('click', async () => {
  $('mNote').textContent = 'Buscando tu posición…';
  try { const p = await gpsPos(); MP.me.setLatLng([p.lat, p.lon]); setShot({lat: p.lat, lon: p.lon}); MP.map.setView([p.lat, p.lon], 15); $('mNote').textContent = `Posición GPS con ±${Math.round(p.acc)} m de precisión.`; mapDraw(); }
  catch (e) { $('mNote').textContent = GPS_NO; }
});
async function mapSearch() {
  const q = $('mQ').value.trim(); if (!q) return;
  $('mQr').innerHTML = '';
  try {
    const L2 = await geocode(q);
    if (!L2.length) { $('mNote').textContent = 'Sin resultados.'; return; }
    if (L2.length === 1 && parseCoords(q)) { goMapTo(L2[0]); return; }
    MP.q = L2; $('mQr').innerHTML = L2.map((x, i) => `<button type="button" data-q="${i}">${esc(x.name.split(',').slice(0, 3).join(','))}</button>`).join('');
  } catch (e) { $('mNote').textContent = ONLINE ? 'No se pudo buscar ahora.' : 'Aquí solo puedo situar coordenadas (pega «lat, lon» o un enlace largo de Google Maps); la búsqueda por nombre funciona en la app instalada.'; }
}
function goMapTo(x) { MP.me.setLatLng([x.lat, x.lon]); MP.map.setView([x.lat, x.lon], 15); $('mQr').innerHTML = ''; MP.qname = x.name.split(',')[0]; mapDraw(); }
$('mGo').addEventListener('click', mapSearch);
$('mQ').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); mapSearch(); } });
$('mQr').addEventListener('click', e => { const b = e.target.closest('button'); if (b && MP.q) goMapTo(MP.q[+b.dataset.q]); });
$('mSaveP').addEventListener('click', async () => {
  const ll = MP.me.getLatLng(), nm = (MP.qname || 'Punto del mapa') + ' ' + new Date().toLocaleDateString('es-ES');
  await put('u-' + Date.now().toString(36), {kind: 'place', name: nm, lat: +ll.lat.toFixed(5), lon: +ll.lng.toFixed(5), tz: zoneFor({lat: ll.lat, lon: ll.lng})});
  $('mNote').textContent = `Guardado en Lugares como «${nm}». Puedes renombrarlo allí.`;
});

/* --- obstáculos: relieve + OpenStreetMap --- */
const OBS = {cache: {}};
function enu(lat0, lon0) { const kx = Math.cos(rad(lat0)) * 111320, ky = 110540; return [(lat, lon) => [(lon - lon0) * kx, (lat - lat0) * ky]]; }
function pip(x, y, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
function osmH(t) {
  const n = v => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : null; };
  if (t.height && n(t.height) != null) return {h: n(t.height), est: false};
  if (t['building:levels'] && n(t['building:levels']) != null) return {h: n(t['building:levels']) * 3.2 + (t['roof:levels'] ? n(t['roof:levels']) * 2.8 : 1.5), est: true};
  if (t.natural === 'tree') return {h: 10, est: true};
  if (t.natural === 'wood' || t.landuse === 'forest') return {h: 18, est: true};
  if (t['man_made'] === 'tower' || t.building === 'church') return {h: 25, est: true};
  return {h: 9, est: true};
}
async function osmCorridor(a, b, radius) {
  const key = [a.lat, a.lon, b.lat, b.lon, radius].map(v => (+v).toFixed(4)).join();
  if (OBS.cache[key]) return OBS.cache[key];
  const L2 = `${radius},${a.lat},${a.lon},${b.lat},${b.lon}`;
  const q = `[out:json][timeout:40][maxsize:60000000];(way["building"](around:${L2});way["natural"="wood"](around:${L2});way["landuse"="forest"](around:${L2});node["natural"="tree"](around:${Math.min(radius, 12)},${a.lat},${a.lon},${b.lat},${b.lon});way["man_made"~"tower|chimney|water_tower"](around:${L2}););out geom tags qt;`;
  const r = await overpassFetch(q, 60000);
  if (!r.ok) throw new Error('overpass');
  const j = await r.json();
  return (OBS.cache[key] = j.elements || []);
}
// Devuelve el análisis de visibilidad entre "from" y el sujeto s
async function losCheck(from, s, wantBuildings = true, radius = 15) {
  const D = hav(from.lat, from.lon, s.lat, s.lon) * 1000, bz = bearing(from.lat, from.lon, s.lat, s.lon), N = 60, kc = 0.87 / (2 * 6371000);
  const pts = []; for (let i = 0; i <= N; i++) pts.push(dest(from.lat, from.lon, bz, D * i / N));
  const ev = await elevs(pts);
  const g0 = ev[0], eye = g0 + 1.7, base = s.elev != null && s.elev !== '' ? +s.elev : ev[N], top = base + s.h;
  const gAt = x => { const f = Math.max(0, Math.min(N, x / D * N)), i = Math.floor(f), w = f - i; return i >= N ? ev[N] : ev[i] * (1 - w) + ev[i + 1] * w; };
  const angT = Math.atan((top - eye - kc * D * D) / D);
  let blk = null;
  for (let i = 1; i < N; i++) { const x = D * i / N, a = Math.atan((ev[i] - eye - kc * x * x) / x); if (a > angT) { blk = {x, h: ev[i] - gAt(x), kind: 'relieve'}; break; } }
  const res = {D, bz, ev, g0, eye, base, top, angT, gAt, blk, desn: Math.round(base - g0), els: null};
  if (!wantBuildings || blk) return res;
  const els = await osmCorridor(from, s, radius); res.els = els;
  const [P] = enu(from.lat, from.lon), ux = Math.sin(rad(bz)), uy = Math.cos(rad(bz));
  const [sx, sy] = P(s.lat, s.lon);
  const polys = els.filter(e => e.type === 'way' && e.geometry && e.geometry.length > 2).map(e => {
    const pg = e.geometry.map(g => P(g.lat, g.lon)); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y] of pg) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return {pg, bb: [x0, x1, y0, y1], t: e.tags || {}, self: pip(sx, sy, pg)};
  });
  const trees = els.filter(e => e.type === 'node').map(e => ({p: P(e.lat, e.lon), t: e.tags || {}}));
  const st = Math.max(4, D / 500);
  for (let x = 8; x < D - 25; x += st) {
    const px = ux * x, py = uy * x, g = gAt(x), lim = Math.tan(angT) * x + kc * x * x + eye;
    for (const q of polys) {
      if (q.self || px < q.bb[0] || px > q.bb[1] || py < q.bb[2] || py > q.bb[3] || !pip(px, py, q.pg)) continue;
      const {h, est} = osmH(q.t); if (g + h > lim) { res.blk = {x, h, est, kind: q.t.building ? 'edificio' : 'arboleda', name: q.t.name}; return res; }
    }
    for (const tr of trees) { if (Math.hypot(tr.p[0] - px, tr.p[1] - py) < 4) { const {h} = osmH(tr.t); if (g + h > lim) { res.blk = {x, h, est: true, kind: 'árbol'}; return res; } } }
  }
  return res;
}
function losText(r, s) {
  if (!r) return '';
  const head = `Tu punto: ${Math.round(r.g0)} m · base del sujeto: ${Math.round(r.base)} m · desnivel ${r.desn > 0 ? '+' : ''}${r.desn} m. `;
  if (!r.blk) return head + (r.els ? `Vía libre hasta ${esc(s.name.split(' (')[0])} según el relieve y OpenStreetMap (edificios y arboledas). Árboles sueltos, farolas o estatuas casi nunca están mapeados: confírmalo en Street View.` : 'El relieve no tapa la punta del sujeto.');
  const b = r.blk;
  return head + `Tapado: ${b.kind}${b.name ? ' «' + esc(b.name) + '»' : ''} a ${b.x < 1000 ? Math.round(b.x) + ' m' : nf(b.x / 1000) + ' km'}${b.kind !== 'relieve' ? `, de unos ${Math.round(b.h)} m${b.est ? ' (altura estimada)' : ''}` : ''}. Prueba otro punto, una altura de luna mayor o acércate.`;
}
const svUrl = (la, lo, az, alt) => `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${(+la).toFixed(6)},${(+lo).toFixed(6)}&heading=${Math.round(az)}&pitch=${Math.max(0, Math.round(alt))}&fov=35`;
const NEED_WEB = 'Esta comprobación necesita internet directo: funciona en la app instalada (GitHub Pages), no dentro de Claude.';

/* --- plan: obstáculos, Street View y vista 3D --- */
$('lLos').addEventListener('click', async () => {
  const s = subj(); if (!lastLuna || !s) { $('lLosR').textContent = 'Elige un sujeto y un momento válido.'; return; }
  if (!ONLINE) { $('lLosR').textContent = NEED_WEB; return; }
  $('lLosR').textContent = 'Comprobando relieve y edificios…';
  try { const r = await losCheck({lat: lastLuna.res.la, lon: lastLuna.res.lo}, s); $('lLosR').innerHTML = losText(r, s); if (r.desn && !+$('lDesn').value) $('lLosR').innerHTML += ' <button type="button" class="sm" id="lUseD">Usar este desnivel</button>'; OBS.last = r; }
  catch (e) { $('lLosR').textContent = 'No se pudo comprobar ahora (servicio ocupado). Inténtalo en un minuto.'; }
});
$('lLosR').addEventListener('click', e => { if (e.target.id === 'lUseD' && OBS.last) { $('lDesn').value = OBS.last.desn; drawLuna(); } });
$('l3d').addEventListener('click', async () => {
  const s = subj(); if (!lastLuna || !s) { $('lLosR').textContent = 'La vista simulada necesita un sujeto y un momento válido.'; return; }
  if (!ONLINE) { $('lLosR').textContent = NEED_WEB; return; }
  const c = cam(), hf = 2 * deg(Math.atan(c.sw / 2 / focal())), r = lastLuna.res;
  const rad2 = Math.max(25, Math.min(350, r.dm * Math.tan(rad(Math.min(hf, 60) / 2)) * 1.15));
  $('lLosR').textContent = 'Cargando relieve y edificios de OpenStreetMap…';
  try {
    const far = dest(s.lat, s.lon, r.caz != null ? r.caz : r.az, 250), lc = await losCheck({lat: r.la, lon: r.lo}, s, false);
    const els = await osmCorridor({lat: r.la, lon: r.lo}, {lat: far[0], lon: far[1]}, Math.round(rad2));
    V3D.data = {from: {lat: r.la, lon: r.lo}, s, els, lc, key: r.d.getTime()};
    drawLuna();
    $('visor').scrollIntoView({behavior: 'smooth', block: 'start'});
    $('lLosR').textContent = `Vista simulada con ${els.length} elementos de OpenStreetMap y el relieve. Los edificios sin altura en OSM se dibujan con una estimada; no aparecen árboles sueltos ni mobiliario urbano.`;
  } catch (e) { $('lLosR').textContent = 'No se pudo cargar la vista ahora (servicio ocupado). Inténtalo en un minuto.'; }
});
const V3D = {data: null};
function hull(P) {
  P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (P.length < 3) return P;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
// capa SVG de edificios para el visor
function build3d(r, k, hy, cx, hf) {
  const D3 = V3D.data; if (!D3 || !r || Math.abs(D3.from.lat - r.la) > 1e-4 || Math.abs(D3.from.lon - r.lo) > 1e-4) return null;
  const {lc, els, s} = D3, [P] = enu(D3.from.lat, D3.from.lon), kc = 0.87 / (2 * 6371000), eye = lc.eye;
  const [sx, sy] = P(s.lat, s.lon);
  const proj = (x, y, z) => { const d = Math.hypot(x, y); if (d < 3) return null; const az = (deg(Math.atan2(x, y)) + 360) % 360, da = ((az - (r.caz != null ? r.caz : r.az) + 540) % 360) - 180; if (Math.abs(da) > hf / 2 + 6) return null; const along = d * Math.cos(rad(da)); const g = lc.gAt(Math.max(0, along)); return {x: cx + da * k, yb: hy - deg(Math.atan((g - eye - kc * d * d) / d)) * k, yt: hy - deg(Math.atan((g + z - eye - kc * d * d) / d)) * k, d}; };
  const shapes = []; let found = false;
  for (const e of els) {
    if (e.type !== 'way' || !e.geometry || e.geometry.length < 3) continue;
    const pg = e.geometry.map(g => P(g.lat, g.lon)), {h} = osmH(e.tags || {}), self = pip(sx, sy, pg), hh = self ? s.h : h;
    const pr = pg.map(([x, y]) => proj(x, y, hh)); if (pr.some(p => !p)) continue;
    const md = Math.min(...pr.map(p => p.d)); if (self) found = true;
    const hp = hull(pr.flatMap(p => [[p.x, p.yt], [p.x, p.yb]]));
    const dd = 'M' + hp.map(q => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join('L') + 'Z';
    shapes.push({md, self, d: dd});
  }
  shapes.sort((a, b) => b.md - a.md);
  const svg = shapes.map(q => { const f = Math.max(0.15, Math.min(1, q.md / 3000)); const c = Math.round(3 + 28 * f); return `<path d="${q.d}" fill="rgb(${c},${c + 2},${c + 12})"${q.self ? ' stroke="#42CFFC" stroke-width="1.5"' : ''}/>`; }).join('');
  return {svg, found, n: shapes.length};
}

/* --- buscador: obstáculos por resultado, Street View, Google Earth y aviso de distancia --- */
async function busLos(i) {
  const r = BUS.res[i], s = BUS.s, el = document.querySelector(`[data-lr="${i}"]`); if (!r || !el) return;
  if (!ONLINE) { el.textContent = NEED_WEB; return; }
  const from = BUS.fijo ? BUS.me : {lat: r.la, lon: r.lo};
  el.textContent = 'Comprobando…';
  try { const x = await losCheck(from, s); r.los = x.blk ? 'bloq' : 'ok'; el.innerHTML = losText(x, s); el.className = 'cap ' + (x.blk ? 'bad' : 'good'); }
  catch (e) { el.textContent = 'No se pudo comprobar ahora.'; }
}
$('bRes').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.bo) busLos(+b.dataset.bo);
  else if (b.dataset.bk) {
    const r = BUS.res[+b.dataset.bk], s = BUS.s, from = BUS.fijo ? BUS.me : {lat: r.la, lon: r.lo}, tz = s.tz || zoneFor(s);
    const p = {kind: 'plan', type: 'luna', title: `${BUS.body === 'Sun' ? 'Sol' : 'Luna'} sobre ${s.name}`, t: r.d.toISOString(), lat: +(+from.lat).toFixed(5), lon: +(+from.lon).toFixed(5), tz, note: `${tf(tz)(r.d)}: azimut ${nf(r.az)}°, altura ${nf(r.alt)}°.`,
      luna: {sname: s.name, slat: s.lat, slon: s.lon, az: +r.az.toFixed(2), dm: Math.round(hav(from.lat, from.lon, s.lat, s.lon) * 1000), sunaz: +hor('Sun', r.d, new A.Observer(from.lat, from.lon, 0)).az.toFixed(1), malt: +r.alt.toFixed(2)}};
    const ok = await saveFile('vista-' + p.t.slice(0, 10) + '.kml', kml(p), 'application/vnd.google-earth.kml+xml'); $('bMsg').textContent = ok ? 'Abre el archivo con Google Earth: verás la vista en 3D desde el punto de disparo.' : 'No se pudo descargar.';
  } else if (b.id === 'bAll') {
    b.disabled = true; const n = Math.min(BUS.res.length, 25);
    for (let i = 0; i < n; i++) { await busLos(i); await new Promise(rr => setTimeout(rr, 1200)); }
    b.disabled = false; $('bMsg').textContent = `Comprobadas las ${n} primeras.`;
  }
});

/* ================= v4.5: sujeto marcado en el mapa ================= */
function planSubj(id) { prefs.subj = id; savePrefs(); lunaUI(); location.hash = 'luna'; }
async function setMapSubj(ll, keep) {
  const old = items('subj').find(x => x.id === 'u-mapsubj');
  if (!keep) { $('mSn').value = ''; $('mSh').value = 30; } MP.sTouch = {n: false, h: false}; const tok = MP.subTok = (MP.subTok || 0) + 1;
  const d = {kind: 'subj', name: ($('mSn').value || '').trim() || 'Sujeto del mapa', lat: +(+ll.lat).toFixed(5), lon: +(+(ll.lng ?? ll.lon)).toFixed(5), h: keep ? (+$('mSh').value || (old && old.h) || 30) : 30, shape: 'generico'};
  prefs.subj = 'u-mapsubj'; savePrefs(); MP.subEdit = true;
  await put('u-mapsubj', d);
  $('mNote').textContent = ONLINE ? 'Sujeto colocado. Buscando su altura en OpenStreetMap y la del terreno…' : `Sujeto colocado (${d.h} m de altura). Arrástralo para afinar y ajusta la altura arriba. La altura automática funciona en la app instalada.`;
  mapModeUI();
  if (!ONLINE) return;
  const info = []; let named = '';
  try {
    const q = `[out:json][timeout:20];(way["building"](around:8,${d.lat},${d.lon});way["man_made"](around:8,${d.lat},${d.lon});node["man_made"~"tower|mast|chimney|obelisk|lighthouse"](around:20,${d.lat},${d.lon});node["natural"="peak"](around:80,${d.lat},${d.lon}););out tags geom 8;`;
    const r = await overpassFetch(q, 25000);
    const els = (await r.json()).elements || [], [P] = enu(d.lat, d.lon);
    const hit = els.find(e => e.type === 'way' && e.geometry && pip(0, 0, e.geometry.map(g => P(g.lat, g.lon)))) || els.find(e => e.type === 'node');
    if (hit) {
      const t = hit.tags || {};
      if (t.natural === 'peak') { d.h = 2; d.shape = 'pico'; if (t.ele) d.elev = Math.round(parseFloat(t.ele)); info.push('cima' + (t.ele ? ` a ${Math.round(parseFloat(t.ele))} m` : '')); }
      else {
        const o = osmH(t); d.h = Math.round(o.h); d.shape = /church|cathedral|chapel/.test(t.building || '') || t.man_made === 'tower' ? 'torre' : 'generico';
        const it = {name: t.name || '', lat: d.lat, lon: d.lon, h: d.h, est: o.est || !t.height, cat: 'edif', wd: t.wikidata, wp: t.wikipedia};
        if (it.est) { try { await wikiFill([it], {lat: d.lat, lon: d.lon}); } catch (e) {} }
        if (it.src) { d.h = Math.round(it.h); info.push(`${d.h} m de altura según ${it.src}`); } else info.push(`${d.h} m de altura según OpenStreetMap${o.est ? ' (estimada)' : ''}`);
      }
      if (t.name && !($('mSn').value || '').trim()) { d.name = t.name; named = t.name; }
    } else info.push('no figura en OpenStreetMap: ajusta la altura a mano');
  } catch (e) { info.push('OpenStreetMap no responde ahora'); }
  try { if (d.elev == null) { d.elev = Math.round((await elevs([[d.lat, d.lon]]))[0]); } info.push(`base a ${d.elev} m sobre el mar`); } catch (e) {}
  if (MP.sTouch.h && +$('mSh').value > 0) d.h = +$('mSh').value; else $('mSh').value = d.h;
  if (MP.sTouch.n && $('mSn').value.trim()) d.name = $('mSn').value.trim(); else if (named) $('mSn').value = named;
  if (tok !== MP.subTok) return; // ya se ha marcado otro sujeto mientras tanto
  await put('u-mapsubj', d);
  $('mNote').textContent = `Sujeto${named ? ' «' + named + '»' : ''}: ${info.join(' · ')}. Arrástralo para afinar o cambia la altura arriba.`;
}
function mapModeUI() {
  for (const b of $('mMode').children) b.classList.toggle('on', b.dataset.mm === (MP.mode || 'me'));
  const ms = items('subj').find(x => x.id === 'u-mapsubj');
  $('mSubBox').hidden = !(MP.mode === 'sub' || (MP.subEdit && ms && prefs.subj === 'u-mapsubj'));
  $('wUse').hidden = !prefs.wizBack;
  if (ms && !$('mSubBox').hidden && prefs.subj === 'u-mapsubj') {
    if (document.activeElement !== $('mSh')) $('mSh').value = ms.h;
    if (document.activeElement !== $('mSn') && !$('mSn').value) $('mSn').value = ms.name === 'Sujeto del mapa' ? '' : ms.name;
  }
}
function mapSubjMode() { MP.mode = 'sub'; location.hash = 'mapa'; setTimeout(() => { mapModeUI(); $('mNote').textContent = 'Toca el mapa donde está el sujeto (edificio, torre, árbol, cima…). Puedes buscarlo arriba por nombre.'; }, 120); }
$('mMode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; MP.mode = b.dataset.mm; mapModeUI(); $('mNote').textContent = MP.mode === 'sub' ? 'Toca el mapa donde está el sujeto.' : 'Toca el mapa para colocar tu punto de disparo.'; });
$('mSh').addEventListener('input', () => { if (MP.sTouch) MP.sTouch.h = true; });
$('mSn').addEventListener('input', () => { if (MP.sTouch) MP.sTouch.n = true; });
$('mSh').addEventListener('change', () => { const ms = items('subj').find(x => x.id === 'u-mapsubj'); if (ms) { const {id, ...rest} = ms; put('u-mapsubj', {...rest, h: +$('mSh').value || ms.h}); } });
$('mSn').addEventListener('change', () => { const ms = items('subj').find(x => x.id === 'u-mapsubj'); if (ms && $('mSn').value.trim()) { const {id, ...rest} = ms; put('u-mapsubj', {...rest, name: $('mSn').value.trim()}); } });
$('mGoo').addEventListener('click', e => {
  const ms = items('subj').find(x => x.id === 'u-mapsubj'), nm = $('mSn').value.trim() || (ms && !/^Sujeto del mapa/.test(ms.name) ? ms.name : '');
  if (!nm) { e.preventDefault(); toast('Escribe primero el nombre del sujeto para buscar su altura en Google.'); return; }
  $('mGoo').href = 'https://www.google.com/search?q=' + encodeURIComponent('qué altura tiene ' + nm);
});
$('mSubX').addEventListener('click', () => { MP.subEdit = false; if (MP.mode === 'sub') MP.mode = 'me'; mapModeUI(); });
$('mKeep').addEventListener('click', async () => {
  const ms = items('subj').find(x => x.id === 'u-mapsubj'); if (!ms) { $('mNote').textContent = 'Primero coloca un sujeto en el mapa.'; return; }
  const nm = $('mSn').value.trim() || 'Punto del mapa ' + new Date().toLocaleDateString('es-ES'), h = +$('mSh').value || ms.h || 30;
  const dup = items('subj').find(x => x.id !== 'u-mapsubj' && hav(x.lat, x.lon, ms.lat, ms.lon) < 0.015 && x.name.toLowerCase() === nm.toLowerCase());
  const id = dup ? dup.id : 'u-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const base = dup ? (({id: _, ...r}) => r)(dup) : {};
  await put(id, {...base, kind: 'subj', name: nm, lat: ms.lat, lon: ms.lon, h, shape: ms.shape || base.shape || 'generico', ...(ms.elev != null ? {elev: ms.elev} : {})});
  { const {id: _i, ...rest} = ms; await put('u-mapsubj', {...rest, name: 'Sujeto del mapa'}); }
  prefs.subj = id; savePrefs(); $('mSn').value = ''; $('mSh').value = 30; MP.subEdit = false; if (MP.mode === 'sub') MP.mode = 'me'; lunaUI(); mapDraw(); mapModeUI();
  $('mNote').textContent = dup ? `«${nm}» ya estaba guardado: lo he actualizado (${h} m).` : `«${nm}» guardado en Puntos de interés (${h} m) y elegido como sujeto.`;
});
$('mToPlan').addEventListener('click', () => { if (subj()) location.hash = 'luna'; else $('mNote').textContent = 'Elige o coloca un sujeto primero.'; });

/* ================= v4.6: altitudes automáticas ================= */
const AUTO = {cache: {}, busy: false, n: 0, sk: ''};
function autoTerr() {
  if (!ONLINE || !$('lAutoT').checked || !lastLuna || !lastLuna.s) { if (!ONLINE) $('lTerr').textContent = ''; return; }
  const s = lastLuna.s, r = lastLuna.res, sk = [s.id, s.lat, s.lon, s.elev, lastLuna.t, $('lFecha').value, $('lModo').value].join('|');
  if (sk !== AUTO.sk) { AUTO.sk = sk; AUTO.n = 0; }
  const key = s.id + '|' + s.lat + ',' + s.lon + '|' + s.elev + '|' + r.la.toFixed(3) + ',' + r.lo.toFixed(3), c = AUTO.cache[key];
  if (c) {
    $('lTerr').textContent = `Desnivel automático: tu punto a ${Math.round(c.ep)} m, base del sujeto a ${Math.round(c.base)} m sobre el mar.`;
    if (+$('lDesn').value !== c.d && AUTO.n < 4) { AUTO.n++; $('lDesn').value = c.d; drawLuna(); }
    return;
  }
  if (AUTO.busy) return; AUTO.busy = true; $('lTerr').textContent = 'Calculando el desnivel con el terreno…';
  elevs([[s.lat, s.lon], [r.la, r.lo]]).then(([es, ep]) => {
    const base = s.elev != null && s.elev !== '' ? +s.elev : es; AUTO.cache[key] = {d: Math.round(base - ep), ep, base}; AUTO.busy = false; autoTerr();
  }).catch(() => { AUTO.busy = false; $('lTerr').textContent = 'No se pudo consultar el terreno ahora; el desnivel queda como está.'; });
}
$('lDesn').addEventListener('input', () => { $('lAutoT').checked = false; $('lTerr').textContent = 'Desnivel manual.'; });
$('lAutoT').addEventListener('change', () => { AUTO.n = 0; drawLuna(); });
const ALT = {cache: {}, t: null};
function mapAlt(ll, s) {
  if (!ONLINE) { $('mAlt').textContent = 'En la app instalada'; return; }
  const k = ll.lat.toFixed(4) + ',' + ll.lng.toFixed(4) + '|' + (s ? s.lat + ',' + s.lon : ''), c = ALT.cache[k];
  const show = v => { $('mAlt').textContent = `Tú ${Math.round(v[0])} m` + (s ? ` · sujeto ${Math.round(s.elev != null && s.elev !== '' ? +s.elev : v[1])} m` : ''); };
  if (c) { show(c); return; }
  clearTimeout(ALT.t); ALT.t = setTimeout(() => {
    const pts = [[ll.lat, ll.lng]]; if (s) pts.push([s.lat, s.lon]);
    elevs(pts).then(v => { ALT.cache[k] = v; show(v); }).catch(() => {});
  }, 600);
}

/* ================= v4.7: Overpass con servidores espejo ================= */
const OVP = {eps: ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'], best: 0};
async function overpassFetch(q, ms) {
  let last = null;
  for (let k = 0; k < OVP.eps.length * 2; k++) {
    const i = (OVP.best + k) % OVP.eps.length;
    if (k === OVP.eps.length) await new Promise(r => setTimeout(r, 2500));
    try {
      const r = await fetchT(OVP.eps[i], {method: 'POST', body: 'data=' + encodeURIComponent(q), headers: {'Content-Type': 'application/x-www-form-urlencoded'}}, Math.min(ms, 45000));
      if (r.ok) { const ct = r.headers.get('content-type') || ''; if (ct.includes('json')) { OVP.best = i; return r; } last = 'formato'; continue; }
      last = r.status;
    } catch (e) { last = e.name; }
  }
  throw new Error('overpass ' + last);
}

/* ================= v4.8: arranque en la posición GPS ================= */
async function gpsStart() {
  try {
    const g = await gpsPos(); prefs.gps = {lat: +g.lat.toFixed(5), lon: +g.lon.toFixed(5)}; prefs.place = 'gps'; savePrefs();
    plnKey = ''; calKey = ''; RA.key = '';
    if (MP.me && !MP.moved) { MP.me.setLatLng([g.lat, g.lon]); MP.map.setView([g.lat, g.lon], 13); }
    refresh();
  } catch (e) { if (prefs.place === 'gps' && !prefs.gps) { prefs.place = null; refresh(); } }
}


/* ================= v5: iconos, menú, enlaces de planes ================= */
const IC = {
  back: '<path d="M15 18l-6-6 6-6"/>', prev: '<path d="M15 18l-6-6 6-6"/>', next: '<path d="M9 18l6-6-6-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  ar: '<path d="M3 8V4h4M21 8V4h-4M3 16v4h4M21 16v4h-4"/><circle cx="12" cy="12" r="3.5"/>',
  wand: '<path d="M4 20L15 9"/><path d="M13 7l4 4"/><path d="M17 3v3M15.5 4.5h3M20 8v2M19 9h2M9 3v2M8 4h2"/>',
  plan: '<circle cx="12" cy="12" r="5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  load: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>', save: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  more: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  ecl: '<circle cx="12" cy="12" r="8"/><circle cx="14.5" cy="11" r="6.5" fill="currentColor" fill-opacity=".45" stroke="none"/>',
  mw: '<ellipse cx="12" cy="12" rx="10" ry="3.6" transform="rotate(-30 12 12)"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/>',
  met: '<path d="M3 3l9 9M8 2l6 6M2 8l6 6"/><circle cx="16" cy="16" r="3.5" fill="currentColor"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>',
  cube: '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 12l9-5M12 12v10M12 12L3 7"/>',
  obst: '<path d="M2 20h20M5 20V9h5v11M14 20V5h5v15"/><path d="M2 6l20 10" stroke-dasharray="2 2"/>',
  street: '<circle cx="12" cy="5" r="2.5"/><path d="M12 8v7M8 11h8M10 22l2-7 2 7"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  earth: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  home: '<path d="M3 11l9-7 9 7M5 9.5V20h14V9.5M10 20v-6h4v6"/>',
  camera: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7l1.5-3h5L16 7"/><circle cx="12" cy="13.5" r="3.5"/>',
  target: '<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>',
  gps: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  play: '<path d="M7 5l12 7-12 7z" fill="currentColor"/>', pause: '<path d="M7 5h3v14H7zM14 5h3v14h-3z" fill="currentColor"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', check: '<path d="M5 12l4 4 10-10"/>',
  none: '<circle cx="12" cy="12" r="8"/><path d="M6.3 6.3l11.4 11.4"/>',
  fov: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M8 16l8-8M16 8h-4M16 8v4M8 16h4M8 16v-4"/>',
  dof: '<path d="M2 9h6v6H2zM8 12l13-6.5v13z"/>',
  expo: '<circle cx="12" cy="12" r="9"/><path d="M12 3l2.8 6.6M21 12l-7.2.5M16.5 19.8l-4.3-5.6M5.2 18l4.6-5.4M3.4 9.4l6.9 1.4M7.8 4l3 6.4"/>',
  tl: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  trails: '<path d="M3 14a9 9 0 0 1 18 0M6.5 14a5.5 5.5 0 0 1 11 0M10 14a2 2 0 0 1 4 0"/>',
  sky: '<path d="M2 17h20M6 17a6 6 0 0 1 12 0M12 4v3M4.5 8.5l2 2M19.5 8.5l-2 2M5 21h14"/>',
  gear: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 4v4"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  open: '<path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
  dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'};
function icon(n) { return `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || IC.plan}</svg>`; }
function paintIcons(root = document) {
  for (const el of root.querySelectorAll('[data-ic]:not([data-icd])')) {
    el.dataset.icd = 1; const l = el.dataset.l;
    el.insertAdjacentHTML('afterbegin', icon(el.dataset.ic) + (l ? `<span>${esc(l)}</span>` : ''));
    if (l && !el.getAttribute('aria-label')) el.setAttribute('aria-label', l);
  }
}
function setTb(id, ic, l) { const el = $(id); el.innerHTML = icon(ic) + `<span>${esc(l)}</span>`; el.setAttribute('aria-label', l); }
new MutationObserver(() => paintIcons()).observe(document.body, {childList: true, subtree: true});
/* selector de equipo compacto */
function gearChipUI() { const c = cam(), f = focal(); if (!c) return; $('gearChip').textContent = `${c.name.replace(/^Samsung /, '')} · ${f} mm · f/${nf(ap(), ap() % 1 ? 1 : 0)}`; }
$('gearChip').addEventListener('click', () => { $('gear').hidden = !$('gear').hidden; });
$('gear').addEventListener('input', gearChipUI); $('gear').addEventListener('change', gearChipUI);
document.addEventListener('pointerdown', e => { if (!$('gear').hidden && !e.target.closest('#gear,#gearChip')) $('gear').hidden = true; });
/* menú Más */
const MAS = [['wizard', 'wand', 'Asistente'], ['calendario', 'cal', 'Calendario'], ['efemerides', 'sky', 'Sol y luna del día'], ['ra', 'ar', 'Visor RA'], ['buscar', 'search', 'Buscador'], ['luna', 'plan', 'Plan detallado'], ['exposicion', 'expo', 'Exposición'], ['pdc', 'dof', 'Profundidad de campo'], ['campo', 'fov', 'Campo de visión'], ['timelapse', 'tl', 'Timelapse'], ['trazas', 'trails', 'Trazas y polar'], ['planes', 'list', 'Mis planes'], ['equipo', 'camera', 'Equipo'], ['lugares', 'home', 'Lugares'], ['sujetos', 'target', 'Puntos de interés']];
$('masGrid').innerHTML = MAS.map(([h, i, n]) => `<a href="#${h}" data-ic="${i}" data-l="${n}"></a>`).join('');
/* volver */
const NAV = [];
$('back').addEventListener('click', () => { NAV.pop(); const p = NAV.pop(); location.hash = p && p !== cur ? p : 'mapa'; });
/* guardar desde el mapa */
function mapPlan() {
  const ll = MP.me ? MP.me.getLatLng() : {lat: place().lat, lng: place().lon}, {d, tz} = mapTime(), o = new A.Observer(ll.lat, ll.lng, 30), s = subj();
  const sun = hor('Sun', d, o), moon = hor('Moon', d, o), il = Math.round(A.Illumination('Moon', d).phase_fraction * 100), T = tf(tz);
  const title = (s ? s.name.split(' (')[0] : 'Plan del mapa') + ' · ' + d.toLocaleDateString('es-ES', {timeZone: tz, day: 'numeric', month: 'short'}) + ' ' + T(d);
  const note = `${T(d)}: sol a ${Math.round(sun.az)}°/${nf(sun.alt)}°, luna a ${Math.round(moon.az)}°/${nf(moon.alt)}° (${il} %).` + (s ? ` Sujeto ${s.name} a ${nf(hav(ll.lat, ll.lng, s.lat, s.lon))} km, rumbo ${Math.round(bearing(ll.lat, ll.lng, s.lat, s.lon))}°.` : '') + ` https://www.google.com/maps/search/?api=1&query=${ll.lat.toFixed(5)},${ll.lng.toFixed(5)}`;
  return {kind: 'plan', type: 'mapa', title, t: d.toISOString(), start: new Date(d.getTime() - 45 * 6e4).toISOString(), end: new Date(d.getTime() + 30 * 6e4).toISOString(), lat: +ll.lat.toFixed(5), lon: +ll.lng.toFixed(5), tz, note,
    luna: {tg: tg(), subj: s ? s.id : '', sname: s ? s.name : '', slat: s ? s.lat : null, slon: s ? s.lon : null, az: +(s ? bearing(ll.lat, ll.lng, s.lat, s.lon) : moon.az).toFixed(2), dm: s ? Math.round(hav(ll.lat, ll.lng, s.lat, s.lon) * 1000) : 0, sunaz: +sun.az.toFixed(1), malt: +moon.alt.toFixed(2), desn: +$('lDesn').value || 0}};
}
$('aSave').addEventListener('click', async () => { const p = mapPlan(); await put('u-' + Date.now().toString(36), p); toast(`Guardado en Mis planes: ${p.title}`); });
/* enlaces de planes */
const PEP_URL = 'https://jgomezmod.github.io/PEP/';
const b64e = s => { let b = ''; for (const c of new TextEncoder().encode(s)) b += String.fromCharCode(c); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const b64d = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
function planLink(p) {
  const l = p.luna || {}, s = items('subj').find(x => x.id === l.subj) || (l.sname && l.slat != null ? {name: l.sname, lat: l.slat, lon: l.slon} : null);
  const o = {v: 1, ty: p.type, ti: p.title, t: p.t, tz: p.tz, la: p.lat, lo: p.lon, no: p.note, tg: l.tg, d: l.date, mo: l.mode, al: l.alt, en: l.enc, ds: l.desn, mw: l.mwdate, ho: l.hora, ev: l.evt, fa: l.fase, fx: l.fx || (p.type === 'mapa' ? 1 : null)};
  if (s) o.s = {n: s.name, la: s.lat, lo: s.lon, h: s.h, e: s.elev, sh: s.shape};
  for (const k of Object.keys(o)) if (o[k] == null || o[k] === '') delete o[k];
  return PEP_URL + '?plan=' + b64e(JSON.stringify(o));
}
async function shareLink(url, title) {
  try { if (navigator.share) { await navigator.share({title, url}); return 'Enlace compartido'; } } catch (e) { if (e && e.name === 'AbortError') return ''; }
  try { await navigator.clipboard.writeText(url); return 'Enlace copiado: pégalo donde quieras o en Cargar de otro dispositivo'; } catch (e) { return 'No se pudo copiar el enlace'; }
}
async function importPlan(raw) {
  let code = String(raw || '').trim(); const m = /[?&#]plan=([A-Za-z0-9_-]+)/.exec(code); if (m) code = m[1];
  const o = JSON.parse(b64d(code)); if (!o || o.v !== 1 || !o.t) throw new Error('formato');
  let sid = '';
  if (o.s && isFinite(o.s.la)) {
    const ex = items('subj').find(x => hav(x.lat, x.lon, o.s.la, o.s.lo) < 0.03);
    if (ex) sid = ex.id; else { sid = 'u-' + Date.now().toString(36) + 's'; const sd = {kind: 'subj', name: o.s.n || 'Sujeto del plan', lat: +o.s.la, lon: +o.s.lo, h: +o.s.h || 30, shape: o.s.sh || 'generico'}; if (o.s.e != null) sd.elev = +o.s.e; await put(sid, sd); }
  }
  if (!isFinite(o.la) || !isFinite(o.lo)) { const b = o.s && isFinite(o.s.la) ? o.s : null, h = place(); o.la = b ? +b.la : h.lat; o.lo = b ? +b.lo : h.lon; }
  const tz = o.tz || zoneFor({lat: o.la, lon: o.lo}), d = new Date(o.t), ob = new A.Observer(o.la, o.lo, 30);
  const body = o.tg === 'sun' ? 'Sun' : 'Moon', bh = hor(body, d, ob);
  const p = {kind: 'plan', type: o.ty || 'mapa', title: o.ti || 'Plan importado', t: d.toISOString(), start: new Date(d.getTime() - 45 * 6e4).toISOString(), end: new Date(d.getTime() + 30 * 6e4).toISOString(), lat: +o.la, lon: +o.lo, tz, note: o.no || '',
    luna: {tg: o.tg || 'moon', subj: sid, sname: o.s ? o.s.n : '', slat: o.s ? o.s.la : null, slon: o.s ? o.s.lo : null, date: o.d, mode: o.mo, alt: o.al, enc: o.en, desn: o.ds || 0, mwdate: o.mw, hora: o.ho, evt: o.ev, fase: o.fa, fx: o.fx || 0,
      az: +(o.s ? bearing(o.la, o.lo, o.s.la, o.s.lo) : bh.az).toFixed(2), dm: o.s ? Math.round(hav(o.la, o.lo, o.s.la, o.s.lo) * 1000) : 0, sunaz: +hor('Sun', d, ob).az.toFixed(1), malt: +bh.alt.toFixed(2)}};
  const id = 'u-' + Date.now().toString(36); await put(id, p);
  return {...p, id};
}
function openPlan(p) {
  const l = p.luna || {};
  if (l.subj !== undefined) prefs.subj = l.subj === '' ? '' : items('subj').find(s => s.id === l.subj) ? l.subj : prefs.subj;
  if (l.desn != null) $('lDesn').value = l.desn;
  if (l.fx || p.type === 'mapa') { if (isFinite(p.lat)) setShot({lat: p.lat, lon: p.lon}); FXS.fT = new Date(p.t).getTime(); } else if (p.type === 'luna') prefs.pmode = 'auto';
  if (p.type === 'luna') {
    if (l.alt != null) $('lAlt').value = l.alt; if (l.enc) $('lEnc').value = l.enc;
    goPlan({tg: l.tg || 'moon', date: l.date, mode: l.mode, mwdate: l.mwdate, hora: l.tg === 'mw' || l.tg === 'met' ? l.hora : null, ecl: l.tg === 'ecl' ? l.evt : null, fase: l.fase, met: l.tg === 'met' ? l.evt : null});
    return;
  }
  savePrefs(); lunaUI();
  const tz = p.tz || 'Europe/Madrid', d = new Date(p.t), ds = d.toLocaleDateString('sv-SE', {timeZone: tz});
  $('mFecha').value = ds; $('mT').value = Math.round((d - midnight(ds, tz)) / 6e4);
  location.hash = 'mapa';
  setTimeout(() => { if (!MP.map) return; MP.me.setLatLng([p.lat, p.lon]); MP.moved = true; const s = subj(); MP.moving = true; if (s) MP.map.fitBounds([[p.lat, p.lon], [s.lat, s.lon]], {padding: [70, 70], maxZoom: 16}); else MP.map.setView([p.lat, p.lon], 14); MP.moving = false; mapDraw(); toast(`Plan cargado: ${p.title}`, 6000); }, 200);
}
$('lLink').addEventListener('click', async () => { if (!lastLuna) return; const p = curPlan(); $('msg').textContent = await shareLink(planLink(p), p.title); });
$('fImp').addEventListener('submit', async e => {
  e.preventDefault();
  try { const p = await importPlan($('impQ').value); $('impQ').value = ''; $('impMsg').textContent = `Cargado: ${p.title}`; openPlan(p); }
  catch (er) { $('impMsg').textContent = 'Ese enlace o código no es un plan de PEP válido.'; }
});
async function startPlanParam() {
  const q = new URLSearchParams(location.search).get('plan'); if (!q) return;
  try { history.replaceState(null, '', location.pathname + '#mapa'); } catch (e) {}
  try { const p = await importPlan(q); openPlan(p); } catch (e) { toast('El enlace de plan no es válido.', 6000); }
}

/* ================= v5.1: punto de disparo fijo, obstáculos y 3D automáticos ================= */
const FXS = {fT: null, okey: ''};
function fxOn() { return prefs.pmode === 'fijo' && prefs.shot && isFinite(prefs.shot.lat) ? prefs.shot : null; }
function setShot(ll) { prefs.shot = {lat: +(+ll.lat).toFixed(5), lon: +(+(ll.lng ?? ll.lon)).toFixed(5)}; prefs.pmode = 'fijo'; savePrefs(); }
const hm = (d, tz) => d.toLocaleTimeString('es-ES', {timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false});
function fxVis() {
  const t = tg(), fx = !!fxOn(), rs = t === 'moon' || t === 'sun';
  for (const b of $('lPm').children) b.classList.toggle('on', b.dataset.pm === (fx ? 'fijo' : 'auto'));
  document.querySelectorAll('#fLuna .nfx').forEach(e => { e.hidden = fx || (e.classList.contains('rs') && !rs) || (e.classList.contains('dk') && !(rs || t === 'ecl')); });
  $('lMomF').closest('label').hidden = !(fx && rs);
  $('lHoraF').closest('label').hidden = !(fx && rs && $('lMomF').value === 'h');
  const F = fxOn(), s = subj();
  $('lFxP').hidden = !F;
  if (F) $('lFxP').innerHTML = `Tu punto: <b>${F.lat.toFixed(5)}, ${F.lon.toFixed(5)}</b>${s ? ` · ${nf(hav(F.lat, F.lon, s.lat, s.lon))} km del sujeto, rumbo ${Math.round(bearing(F.lat, F.lon, s.lat, s.lon))}°` : ''}. <a href="#mapa">Moverlo en el mapa</a>`;
}
$('lPm').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.pm === 'fijo') { if (!prefs.shot) { const ll = MP.me ? MP.me.getLatLng() : {lat: place().lat, lng: place().lon}; setShot(ll); } prefs.pmode = 'fijo'; }
  else prefs.pmode = 'auto';
  savePrefs(); FXS.okey = ''; tgUI(); drawLuna();
});
$('lMomF').addEventListener('change', () => { fxVis(); });
// momentos del día en que el astro cruza el rumbo hacia el sujeto
function crossDay(body, o, bz, t0) {
  const out = []; let prev = null;
  for (let m = 0; m <= 1440; m += 6) {
    const d = new Date(t0.getTime() + m * 6e4), h = hor(body, d, o), df = ((h.az - bz + 540) % 360) - 180;
    if (prev && Math.sign(df) !== Math.sign(prev.df) && Math.abs(df) < 20 && Math.abs(prev.df) < 20) {
      let lo = prev.d.getTime(), hi = d.getTime(), dl = prev.df;
      for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2, hh = hor(body, new Date(mid), o), dm = ((hh.az - bz + 540) % 360) - 180; if (Math.sign(dm) === Math.sign(dl)) { lo = mid; dl = dm; } else hi = mid; }
      const tt = new Date((lo + hi) / 2), hh = hor(body, tt, o); out.push({d: tt, alt: hh.alt, az: hh.az, dist: hh.dist});
    }
    prev = {d, df};
  }
  return out;
}
function fxGeom(F, s) {
  const D = hav(F.lat, F.lon, s.lat, s.lon) * 1000, desn = +$('lDesn').value || 0, kc = deg(D * 0.87 / (2 * 6371000));
  return {D, bz: bearing(F.lat, F.lon, s.lat, s.lon), top: deg(Math.atan((s.h + desn) / D)) - kc, bot: deg(Math.atan(desn / D)) - kc};
}
function fixedRes(s, F, m) {
  const sun = hor('Sun', m.d, new A.Observer(F.lat, F.lon, 30)), r = m.r != null ? m.r : m.body ? radOf(m.body, m.dist) : 0;
  if (!s) return {...m, r, la: F.lat, lo: F.lon, dm: 0, sun, nosub: true, fixed: true};
  const g = fxGeom(F, s);
  return {...m, r, top: g.top, bot: g.bot, dm: g.D, la: F.lat, lo: F.lon, sun, caz: g.bz, fixed: true, off: m.alt - g.top, ratio: r > 0 ? 2 * r / Math.max(0.01, g.top - g.bot) : 0};
}
// próximas alineaciones desde el punto fijo (se calcula en segundo plano)
const NX = {key: '', rows: [], done: false, run: 0};
function nextAligns(body, F, s, tz, date) {
  const desn = +$('lDesn').value || 0, key = [body, F.lat, F.lon, s.id, s.lat, s.lon, s.h, desn, date].join('|');
  if (NX.key === key) return NX.done ? NX.rows : null;
  NX.key = key; NX.rows = []; NX.done = false; const run = ++NX.run;
  const g = fxGeom(F, s), o = new A.Observer(F.lat, F.lon, 30), t0 = midnight(date, tz);
  (async () => {
    for (let i = 0; i < 400 && NX.rows.length < 12; i++) {
      if (i % 10 === 0) await new Promise(r => setTimeout(r, 0));
      if (run !== NX.run) return;
      for (const x of crossDay(body, o, g.bz, new Date(t0.getTime() + i * 864e5))) {
        const r0 = radOf(body, x.dist);
        if (x.alt > -0.6 && Math.abs(x.alt - g.top) <= r0 + 0.6) NX.rows.push({...x, off: x.alt - g.top, sa: hor('Sun', x.d, o).alt, il: body === 'Moon' ? A.Illumination('Moon', x.d).phase_fraction : null});
      }
    }
    if (run !== NX.run) return;
    NX.done = true; if (cur === 'luna') drawLuna();
  })();
  return null;
}
// el mapa manda la fecha y la hora al plan cuando se trabaja desde un punto fijo
function syncFromMap() {
  if (!fxOn() || !$('mFecha').value) return;
  const {d, ds, tz} = mapTime(), t = tg();
  if (t === 'moon' || t === 'sun') { $('lFecha').value = ds; FXS.fT = d.getTime(); }
  else if (t === 'mw') { const nd = new Date(d.getTime() - 12 * 36e5).toLocaleDateString('sv-SE', {timeZone: tz}); $('lFechaMw').value = nd; const B = tmBase(); if (B) { $('lHora').value = Math.max(0, Math.min(1435, Math.round((d - B.noon) / 6e4 / 5) * 5)); prefs.tmKey = B.key; } }
}
// obstáculos y vista 3D automáticos
const A3 = {t: null, key: '', busy: false, res: null};
function auto3d() {
  if (!ONLINE || !lastLuna || !lastLuna.s) return;
  const r = lastLuna.res, s = lastLuna.s, c = cam(), hf = 2 * deg(Math.atan(c.sw / 2 / focal())), caz = r.caz != null ? r.caz : r.az;
  const key = [r.la.toFixed(4), r.lo.toFixed(4), s.id, s.lat, s.lon, s.h, Math.round(caz / 3), Math.round(hf / 5)].join('|');
  if (key === A3.key) return;
  clearTimeout(A3.t);
  A3.t = setTimeout(async () => {
    if (A3.busy) { A3.t = setTimeout(auto3d, 1500); return; }
    A3.busy = true; A3.key = key; const from = {lat: r.la, lon: r.lo};
    $('lLosR').textContent = 'Comprobando obstáculos y preparando la vista 3D…';
    try {
      const lc = await losCheck(from, s, true); OBS.last = lc;
      A3.res = {lat: from.lat, lon: from.lon, sid: s.id, sl: s.lat + ',' + s.lon, blk: !!lc.blk, txt: lc.blk ? `${lc.blk.kind} a ${lc.blk.x < 1000 ? Math.round(lc.blk.x) + ' m' : nf(lc.blk.x / 1000) + ' km'}` : ''};
      $('lLosR').innerHTML = `<b class="${lc.blk ? 'bad' : 'good'}">${lc.blk ? 'Hay un obstáculo' : 'Vía libre'}</b> · ` + losText(lc, s);
      const rad2 = Math.max(25, Math.min(350, r.dm * Math.tan(rad(Math.min(hf, 60) / 2)) * 1.15)), far = dest(s.lat, s.lon, caz, 250);
      const els = await osmCorridor(from, {lat: far[0], lon: far[1]}, Math.round(rad2));
      V3D.data = {from, s, els, lc, key: r.d.getTime()};
      if (lastLuna && Math.abs(lastLuna.res.la - from.lat) < 1e-4) { drawLuna(); if (cur === 'mapa') { mapDraw(); } }
    } catch (e) { A3.key = ''; $('lLosR').textContent = 'No se pudo comprobar ahora (servicio ocupado). Pulsa Obstáculos o Vista 3D para reintentarlo.'; }
    A3.busy = false;
  }, 1200);
}
// vista previa en miniatura sobre el mapa
const TH = {t: null};
function mapThumb() {
  clearTimeout(TH.t);
  const F = fxOn(), s = subj();
  if (!F || !s || cur !== 'mapa') { $('mThumbB').hidden = true; return; }
  TH.t = setTimeout(() => {
    try {
      syncFromMap(); drawLuna();
      const r = lastLuna && lastLuna.res;
      $('mThumb').innerHTML = $('visor').innerHTML.replace(/id="(\w+)"/g, 'id="th$1"').replace(/url\(#(\w+)\)/g, 'url(#th$1)');
      const lo = A3.res && Math.abs(A3.res.lat - F.lat) < 1e-4 && Math.abs(A3.res.lon - F.lon) < 1e-4 && A3.res.sid === s.id ? (A3.res.blk ? ' · tapado' : ' · libre') : '';
      $('mThumbL').textContent = r ? `${tf(lastLuna.tz)(r.d)} · ${TG[lastLuna.t][0]} ${nf(r.alt)}°${lo}` : 'Vista previa';
      $('mThumbB').hidden = false;
    } catch (e) { console.error(e); }
  }, 350);
}
$('mThumbB').addEventListener('click', () => { location.hash = 'luna'; });

/* ================= v6.0: ASISTENTE DE FOTO (Photo Wizard) ================= */
const KC = 0.87 / (2 * 6371000);
const WZ = {run: 0, busy: false, res: null, log: [], map: null, lay: null, ov: null};
function wz() { if (!prefs.wiz || typeof prefs.wiz !== 'object') prefs.wiz = {}; const w = prefs.wiz; w.step = w.step || 1; w.cat = w.cat || 'llena'; w.enc = w.enc || 'apoyada'; return w; }
const WCAT = [['llena', 'moon', 'Luna llena'], ['eclipse', 'ecl', 'Eclipses'], ['meteoros', 'met', 'Meteoros'], ['vialactea', 'mw', 'Vía Láctea'], ['libre', 'sun', 'Sol o luna']];
const wDs = (d, tz) => d.toLocaleDateString('sv-SE', {timeZone: tz});
const wD = (d, tz) => d.toLocaleDateString('es-ES', {timeZone: tz, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'});
const wAdd = (ds, n) => { const d = new Date(ds + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
function wSubj() { const w = wz(); return w.subj ? items('subj').find(s => s.id === w.subj) || null : null; }
function wEvList(cat) {
  const now = Date.now() - 864e5, L = plnEvents().filter(e => e.d.getTime() > now);
  if (cat === 'llena') return L.filter(e => e.cat === 'llena' || e.cat === 'super').slice(0, 14);
  if (cat === 'eclipse') return L.filter(e => e.cat === 'eclipse').slice(0, 10);
  if (cat === 'meteoros') return L.filter(e => e.cat === 'meteoros').slice(0, 10);
  if (cat === 'vialactea') return L.filter(e => e.cat === 'vialactea').slice(0, 14);
  return [];
}
// convierte la elección del paso 1 en un "evento" concreto
function wEvent() {
  const w = wz(), e = w.ev; if (!e) return null;
  return e;
}
function wPickEvent(cat, ev, opt) {
  const w = wz(), tz = place().tz;
  if (cat === 'llena') {
    const local = +ev.d.toLocaleString('en-US', {timeZone: tz, hour: 'numeric', hour12: false}), day = wDs(ev.d, tz);
    const rise = local < 12 ? wAdd(day, -1) : day, set = local < 12 ? day : wAdd(day, 1);
    w.ev = opt === 'set' ? {kind: 'moon', mode: 'set', date: set, title: `${ev.title} · puesta al amanecer`} : opt === 'rise2' ? {kind: 'moon', mode: 'rise', date: set, title: `${ev.title} · salida (noche siguiente)`} : {kind: 'moon', mode: 'rise', date: rise, title: `${ev.title} · salida al anochecer`};
  } else if (cat === 'eclipse') w.ev = {kind: 'ecl', evT: ev.d.getTime(), body: ev.body, title: ev.title, date: wDs(ev.d, tz), fase: opt};
  else if (cat === 'meteoros') w.ev = {kind: 'met', evT: ev.d.getTime(), title: ev.title, date: wDs(new Date(ev.d.getTime() - 12 * 36e5), tz)};
  else if (cat === 'vialactea') w.ev = {kind: 'mw', title: 'Vía Láctea', date: wDs(new Date(ev.d.getTime() - 12 * 36e5), tz), best: ev.d.getTime()};
  savePrefs();
}
/* ---------- pintar el asistente ---------- */
function drawWiz() {
  const w = wz(), st = w.step, names = ['Qué', 'Sujeto', 'Equipo', 'Buscar', 'Resultado'];
  $('wSteps').innerHTML = names.map((n, i) => `<button type="button" data-ws="${i + 1}" class="${i + 1 === st ? 'on' : i + 1 < st ? 'done' : ''}"${i + 1 > st + (st === 4 && WZ.res ? 1 : 0) ? ' disabled' : ''}><i>${i + 1}</i>${n}</button>`).join('');
  $('wPrev').hidden = st === 1 || (st === 4 && WZ.busy); $('wNext').hidden = st >= 4; $('wCancel').textContent = st === 4 && WZ.busy ? 'Detener búsqueda' : st === 5 ? 'Nuevo plan' : 'Cancelar'; document.querySelector('#v-wiz .wnav').classList.toggle('flat', st >= 4);
  $('wNext').textContent = st === 3 ? 'Buscar el mejor sitio' : 'Siguiente';
  const B = $('wBody');
  if (st === 1) B.innerHTML = wStep1(); else if (st === 2) B.innerHTML = wStep2(); else if (st === 3) B.innerHTML = wStep3(); else if (st === 4) B.innerHTML = wStep4(); else B.innerHTML = wStep5();
  if (st === 5) setTimeout(wMap, 30);
  wCheck();
}
function wCheck() {
  const w = wz(), st = w.step; let ok = true, why = '';
  if (st === 1) { ok = !!w.ev; why = 'Elige qué quieres fotografiar.'; if (w.cat === 'libre') ok = !!(w.ev && w.ev.date); }
  if (st === 2) { const t = w.ev && w.ev.kind; ok = !!wSubj() || ((t === 'mw' || t === 'met') && w.subj === ''); why = 'Elige un sujeto.'; }
  if (st === 3) { ok = (w.cams || []).length > 0 && (w.lenses || []).length > 0; why = 'Marca al menos una cámara y un objetivo.'; }
  $('wNext').disabled = !ok; $('wHint').textContent = ok ? '' : why;
}
function wStep1() {
  const w = wz(), tz = place().tz, T = tf(tz);
  let h = `<h3>¿Qué quieres fotografiar?</h3><div class="seg wcat">${WCAT.map(([c, , n]) => `<button type="button" data-wc="${c}" class="${w.cat === c ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  if (w.cat === 'libre') {
    const e = w.ev && w.ev.free ? w.ev : {kind: 'moon', mode: 'rise', date: wDs(new Date(), tz), free: 1};
    h += `<div class="row"><label>Astro<select id="wfB"><option value="moon"${e.kind === 'moon' ? ' selected' : ''}>Luna</option><option value="sun"${e.kind === 'sun' ? ' selected' : ''}>Sol</option></select></label><label>Momento<select id="wfM"><option value="rise"${e.mode === 'rise' ? ' selected' : ''}>Salida</option><option value="set"${e.mode === 'set' ? ' selected' : ''}>Puesta</option></select></label></div><label>Fecha<input id="wfD" type="date" value="${e.date}"></label>`;
  } else {
    const L = wEvList(w.cat);
    h += `<ul class="wlist">${L.map((e, i) => {
      const sel = w.ev && !w.ev.free && Math.abs((w.ev.evT || 0) - e.d.getTime()) < 864e5 * 2 || (w.ev && w.cat === 'llena' && w.ev.kind === 'moon' && w.ev.title && w.ev.title.startsWith(e.title) && Math.abs(new Date(w.ev.date) - e.d) < 3 * 864e5);
      const lo = +e.d.toLocaleString('en-US', {timeZone: tz, hour: 'numeric', hour12: false}), dy = wDs(e.d, tz), r1 = lo < 12 ? wAdd(dy, -1) : dy, r2 = lo < 12 ? dy : wAdd(dy, 1), Dd = x => new Date(x + 'T12:00:00Z').toLocaleDateString('es-ES', {timeZone: 'UTC', weekday: 'short', day: 'numeric'});
      const on = (m, dt) => sel && w.ev.mode === m && w.ev.date === dt ? 'on' : '';
      const sub = w.cat === 'llena' ? `<div class="wopt"><button type="button" data-we="${i}" data-wo="rise" class="${on('rise', r1)}">Salida ${Dd(r1)}</button><button type="button" data-we="${i}" data-wo="set" class="${on('set', r2)}">Puesta ${Dd(r2)} al amanecer</button><button type="button" data-we="${i}" data-wo="rise2" class="${on('rise', r2)}">Salida ${Dd(r2)}</button></div>`
        : w.cat === 'eclipse' ? `<div class="wopt">${e.ph.map((p, k) => `<button type="button" data-we="${i}" data-wo="${k}" class="${sel && +w.ev.fase === k ? 'on' : ''}">${p[0]} ${T(p[1])}</button>`).join('')}</div>`
        : `<div class="wopt"><button type="button" data-we="${i}" data-wo="x" class="${sel ? 'on' : ''}">Elegir</button></div>`;
      return `<li class="${sel ? 'sel' : ''}${e.dim ? ' dim' : ''}"><b>${wD(e.d, tz)} · ${esc(e.title)}</b><small>${(e.det || '').replace(/<[^>]+>/g, '').slice(0, 170)}${e.dim ? ' · poco visible desde aquí' : ''}</small>${sub}</li>`;
    }).join('') || '<li>No hay eventos próximos de este tipo.</li>'}</ul>`;
  }
  if (w.ev && (w.ev.kind === 'moon' || w.ev.kind === 'sun' || w.ev.kind === 'ecl')) h += `<label>Composición<select id="wEnc"><option value="apoyada"${w.enc === 'apoyada' ? ' selected' : ''}>${w.ev.kind === 'sun' ? 'Sol apoyado' : 'Luna apoyada'} en la punta del sujeto</option><option value="centro"${w.enc === 'centro' ? ' selected' : ''}>Centrada en la punta (detrás del sujeto)</option></select></label>`;
  if (w.ev) h += `<p class="wsel">Elegido: <b>${esc(w.ev.title || '')}</b>${w.ev.date ? ' · ' + wD(new Date(w.ev.date + 'T12:00:00Z'), 'UTC') : ''}</p>`;
  return h;
}
function wStep2() {
  const w = wz(), p = place(), t = w.ev && w.ev.kind, s = wSubj();
  const km = q => isFinite(p.lat) ? hav(p.lat, p.lon, q.lat, q.lon) : 0;
  const ss = items('subj').filter(q => q.id !== 'u-mapsubj').map(q => [q, km(q)]).sort((a, b) => a[1] - b[1]).slice(0, 40);
  let h = `<h3>¿Cuál es el sujeto?</h3><p class="cap">El punto sobre el que quieres ${t === 'mw' ? 'la Vía Láctea' : t === 'met' ? 'los meteoros' : t === 'sun' ? 'el sol' : 'la luna'}: una torre, una iglesia, un árbol, una cima…</p>`;
  h += `<div class="wact"><button type="button" class="tb sm" id="wMapS" data-ic="pin" data-l="Marcar en el mapa"></button><button type="button" class="tb sm" id="wPoi" data-ic="search" data-l="Buscar lugares cerca"></button></div>`;
  if (WZ.poi) h += `<p class="cap">${esc(ovMsg)}</p><ul class="wlist">${ovRes.slice(0, 20).map((o, i) => `<li><b>${esc(o.name)}</b><small>${o.lab} · ${o.shape === 'pico' ? Math.round(o.elev) + ' m' : (o.est ? '≈' : '') + Math.round(o.h) + ' m de alto'} · a ${nf(o.km)} km</small><div class="wopt"><button type="button" data-wpoi="${i}">Elegir</button></div></li>`).join('')}</ul>`;
  if (s) h += `<div class="wcard"><b>${esc(s.name)}</b><div class="row2"><label class="mini">Altura del sujeto (m)<input id="wSh" type="number" min="1" step="1" value="${s.h}"></label><a class="tb sm" href="https://www.google.com/search?q=${encodeURIComponent('qué altura tiene ' + s.name)}" target="_blank" rel="noopener" data-ic="search" data-l="Google"></a></div><small>Revisa la altura: de ella depende la distancia exacta del punto de disparo.</small></div>`;
  h += `<ul class="wlist">${(t === 'mw' || t === 'met') ? `<li class="${w.subj === '' ? 'sel' : ''}"><b>Sin sujeto</b><small>Solo el cielo; te doy horas y ajustes desde tu lugar.</small><div class="wopt"><button type="button" data-wsu="">Elegir</button></div></li>` : ''}${ss.map(([q, k]) => `<li class="${s && s.id === q.id ? 'sel' : ''}"><b>${esc(q.name)}</b><small>${q.h} m${q.elev != null ? ` · base a ${Math.round(q.elev)} m` : ''} · a ${nf(k)} km</small><div class="wopt"><button type="button" data-wsu="${esc(q.id)}">${s && s.id === q.id ? 'Elegido' : 'Elegir'}</button></div></li>`).join('')}</ul>`;
  return h;
}
function wStep3() {
  const w = wz();
  if (!w.cams) w.cams = [prefs.cam || items('cam')[0].id]; if (!w.lenses) w.lenses = [prefs.lens || items('lens')[0].id];
  return `<h3>¿Qué equipo vas a llevar?</h3><p class="cap">Marca todo lo que lleves: elegiré la combinación que mejor encuadre el sujeto y ${w.ev && w.ev.kind === 'sun' ? 'el sol' : 'la luna'}.</p>
  <h4>Cámaras</h4><ul class="wchk">${items('cam').map(c => `<li><label><input type="checkbox" data-wcam="${esc(c.id)}"${w.cams.includes(c.id) ? ' checked' : ''}> ${esc(c.name)} <small>sensor ${c.sw}×${c.sh} mm · ×${nf(crop(c))}</small></label></li>`).join('')}</ul>
  <h4>Objetivos</h4><ul class="wchk">${items('lens').map(l => `<li><label><input type="checkbox" data-wlens="${esc(l.id)}"${w.lenses.includes(l.id) ? ' checked' : ''}> ${esc(l.name)} <small>${l.fmin === l.fmax ? l.fmin : l.fmin + '–' + l.fmax} mm · f/${l.nw}</small></label></li>`).join('')}</ul>
  <p class="cap">¿Te falta algo? Añádelo en <a href="#equipo">Tu equipo</a>.</p>`;
}
function wStep4() {
  const w = wz(), s = wSubj();
  return `<h3>Buscando el mejor sitio</h3><p class="cap">${esc(w.ev ? w.ev.title : '')}${s ? ' · ' + esc(s.name) : ''}</p><ol class="wlog" id="wLog">${WZ.log.map(x => `<li class="${x[0]}">${x[1]}</li>`).join('')}</ol>${WZ.busy ? '<p class="cap">Puede tardar entre 20 y 60 segundos.</p>' : WZ.err ? `<p class="cap bad">${esc(WZ.err)}</p><button type="button" class="btn" id="wRetry">Reintentar</button>` : ''}`;
}
/* ---------- paso 5: resultados ---------- */
function wStep5() {
  const R = WZ.res; if (!R) return '<p>Sin resultados todavía.</p>';
  const w = wz(), s = R.s;
  if (!R.cands.length) return `<h3>No he encontrado un buen sitio</h3><p>${esc(R.why || 'Ningún punto cumple las condiciones.')}</p><p class="cap">Prueba con otra fecha, la otra composición, otro sujeto o un objetivo más largo.</p>`;
  let h = `<h3>Los mejores puntos de disparo</h3><p class="cap">${esc(R.title)}${s ? ' · ' + esc(s.name) : ''}. ${R.cands.length} opciones ordenadas por puntuación.</p><div id="wMap"></div>`;
  h += R.cands.map((c, i) => wCard(c, i, R)).join('');
  h += `<p class="cap">Comprobado con ${esc(R.src || 'el modelo de elevación del terreno')}: perfil del terreno cada ~8 m entre cada punto y el sujeto, horizonte del fondo hasta 40 km y curvatura terrestre con refracción; más los edificios (con sus partes y alturas), arboledas, hileras de árboles, árboles sueltos, torres, líneas eléctricas, caminos y agua de OpenStreetMap. Árboles sueltos, farolas, vallas u obras recientes pueden no estar mapeados: revisa Street View o la Vista 3D y llega con margen.</p>`;
  return h;
}
function wCard(c, i, R) {
  const tz = R.tz, T = tf(tz), s = R.s, st = c.set, star = '★'.repeat(Math.max(1, Math.round(c.score / 20)));
  const deN = n => n.startsWith('el ') ? 'del ' + n.slice(3) : 'de ' + n, acc = c.road ? (c.road.d < 8 ? `En ${esc(c.road.name)}` : `A ${Math.round(c.road.d)} m ${esc(deN(c.road.name))}`) : 'Sin calles ni caminos mapeados cerca: comprueba el acceso';
  return `<article class="wres${i === 0 ? ' best' : ''}"><header><b>Opción ${i + 1}</b><span class="wsc">${star} ${Math.round(c.score)}/100</span></header>
  <dl>
  <dt>Cuándo</dt><dd><b>${wD(c.d, tz)} · ${T(c.d)}</b>${c.win ? ` · ventana de ~${c.win}` : ''}. Llega a las ${T(new Date(c.d.getTime() - 45 * 6e4))}.</dd>
  <dt>Dónde</dt><dd>${s ? `<b>${c.la.toFixed(5)}, ${c.lo.toFixed(5)}</b>${c.addr ? ' · ' + esc(c.addr) : ''}<br>${acc}. A ${c.dm < 1000 ? Math.round(c.dm) + ' m' : nf(c.dm / 1000) + ' km'} del sujeto, mirando a ${Math.round(c.caz)}°${c.g != null ? ` · tú a ${Math.round(c.g)} m, base del sujeto a ${Math.round(R.base)} m` : ''}.` : `Desde ${esc(place().name)}, mirando a ${Math.round(c.caz)}°. Busca un sitio oscuro, lejos de las luces de la ciudad.`}</dd>
  ${s ? `<dt>Visibilidad</dt><dd>${c.vis >= 0.98 ? '<b class="good">Sujeto entero a la vista</b>' : c.vis > 0 ? `<b class="${c.vis > 0.6 ? 'good' : 'bad'}">Se ve el ${Math.round(c.vis * 100)} % superior del sujeto</b>` : '<b class="bad">Tapado</b>'}${c.blk ? ` (tapa ${esc(c.blk)})` : ''}.${c.margin != null && c.vis >= 0.98 ? ` La línea de tiro pasa ${Math.round(c.margin)} m por encima de lo más alto que hay en medio.` : ''}${c.near ? ' Ojo: ' + esc(c.near) + '.' : ''}${c.power ? ` Una línea eléctrica cruza la vista a ${c.power < 1000 ? Math.round(c.power) + ' m' : nf(c.power / 1000) + ' km'}.` : ''} ${c.bgTxt}${R.noOsm ? ' (Edificios y árboles sin comprobar: OpenStreetMap no respondía.)' : ''}${wProfile(c, R)}</dd>` : ''}
  <dt>Cielo</dt><dd>${esc(c.sky)}${c.cloud != null ? ` · nubes previstas: <b>${c.cloud} %</b>` : R.cloudNote ? ' · ' + esc(R.cloudNote) : ''}</dd>
  <dt>Equipo</dt><dd>${esc(st.gear)}</dd>
  <dt>Ajustes</dt><dd>${esc(st.expo)}</dd>
  <dt>Consejos</dt><dd>${esc(st.tips)}</dd>
  </dl>
  <div class="acts"><button type="button" class="tb sm" data-wload="${i}" data-ic="plan" data-l="Al planificador"></button><button type="button" class="tb sm" data-wsave="${i}" data-ic="save" data-l="Guardar"></button><a class="tb sm" href="https://www.google.com/maps/dir/?api=1&destination=${c.la.toFixed(6)},${c.lo.toFixed(6)}" target="_blank" rel="noopener" data-ic="map" data-l="Cómo llegar"></a><a class="tb sm" href="${esc(svUrl(c.la, c.lo, c.caz, Math.max(0, c.alt)))}" target="_blank" rel="noopener" data-ic="street" data-l="Street View"></a><button type="button" class="tb sm" data-wlink="${i}" data-ic="link" data-l="Enlace"></button></div></article>`;
}
function wMap() {
  const R = WZ.res; if (!R || !R.cands.length || !$('wMap')) return;
  if (WZ.map) { try { WZ.map.remove(); } catch (e) {} WZ.map = null; }
  WZ.map = L.map('wMap', {zoomControl: false, attributionControl: true});
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '© OpenStreetMap'}).addTo(WZ.map);
  const b = [];
  if (R.s) { L.circleMarker([R.s.lat, R.s.lon], {radius: 7, color: '#fff', fillColor: '#FC3C4B', fillOpacity: 1, weight: 2}).bindTooltip(R.s.name).addTo(WZ.map); b.push([R.s.lat, R.s.lon]); }
  R.cands.forEach((c, i) => {
    if (R.s) L.polyline([[c.la, c.lo], [R.s.lat, R.s.lon]], {color: i === 0 ? '#2DECC1' : '#A883F2', weight: i === 0 ? 4 : 2, opacity: .9}).addTo(WZ.map);
    L.marker([c.la, c.lo], {icon: L.divIcon({className: 'wnum', html: `<b>${i + 1}</b>`, iconSize: [26, 26]})}).addTo(WZ.map);
    b.push([c.la, c.lo]);
  });
  WZ.map.fitBounds(b, {padding: [30, 30], maxZoom: 16});
}
/* ---------- geometría ---------- */
function wDist(H, topAng) { const tt = Math.tan(rad(topAng)); return H > 0 && topAng > 0.02 ? (-tt + Math.sqrt(tt * tt + 4 * KC * H)) / (2 * KC) : NaN; }
function wTopAt(H, d) { return deg(Math.atan((H - KC * d * d) / d)); }
async function wElev(pts) { return elevs(pts, 13); }
function wLog(cls, txt, upd) {
  if (upd && WZ.log.length) WZ.log[WZ.log.length - 1] = [cls, txt]; else WZ.log.push([cls, txt]);
  if (cur === 'wizard' && $('wLog')) $('wLog').innerHTML = WZ.log.map(x => `<li class="${x[0]}">${x[1]}</li>`).join('');
}
// momentos candidatos según el evento
function wMoments(ev, s, tz) {
  const out = [];
  if (ev.kind === 'moon' || ev.kind === 'sun') {
    const body = ev.kind === 'sun' ? 'Sun' : 'Moon', tr = track({...s, tz}, body, ev.mode, ev.date); if (!tr) return {out, body};
    const ALTW = [...rng(0.4, 3, 0.2), ...rng(3.5, 8, 0.5), ...rng(9, 16, 1)];
    for (const a of ALTW) { const m = at(tr, a); if (m) out.push({...m, body, r: radOf(body, m.dist), tr}); }
    return {out, body, tr};
  }
  if (ev.kind === 'ecl') {
    const e = plnEvents().find(x => x.cat === 'eclipse' && Math.abs(x.d.getTime() - ev.evT) < 864e5); if (!e) return {out, body: ev.body};
    const o = new A.Observer(s.lat, s.lon, 30), phs = ev.fase != null && e.ph[ev.fase] ? [e.ph[ev.fase]] : e.ph;
    for (const [n, d] of phs) { const h = hor(e.body, d, o); if (h.alt > 0.3) out.push({d, ...h, body: e.body, r: radOf(e.body, h.dist), phase: n}); }
    return {out, body: e.body};
  }
  // Vía Láctea y meteoros: el núcleo/radiante a lo largo de la noche, con el sujeto como primer plano
  const o = new A.Observer(s.lat, s.lon, 30), noon = new Date(midnight(ev.date, tz).getTime() + 12 * 36e5);
  let ra = 17.761, dec = -29.008;
  if (ev.kind === 'met') { const e = plnEvents().find(x => x.cat === 'meteoros' && Math.abs(x.d.getTime() - ev.evT) < 864e5); if (e) { ra = e.ra / 15; dec = e.dec; } }
  for (let m = 0; m <= 1440; m += 30) {
    const d = new Date(noon.getTime() + m * 6e4), g = A.Horizon(d, o, ra, dec, 'normal'), sa = hor('Sun', d, o).alt;
    if (sa > -18 || g.altitude < 12) continue;
    const mo = hor('Moon', d, o), dark = mo.alt < 0 || A.Illumination('Moon', d).phase_fraction < 0.25;
    out.push({d, alt: g.altitude, az: g.azimuth, r: 0, body: null, dark});
  }
  return {out, body: null};
}
/* ---------- la búsqueda ---------- */
async function wSearch() {
  const w = wz(), ev = w.ev, s0 = wSubj(), run = ++WZ.run; WZ.noOsm = false; WZ.src = '';
  WZ.busy = true; WZ.err = ''; WZ.res = null; WZ.log = []; drawWiz();
  const alive = () => run === WZ.run;
  try {
    if (!ONLINE) throw new Error('Para buscar puntos de disparo hace falta internet directo: funciona en la app instalada, no dentro de Claude.');
    const p = place(), s = s0 ? {...s0} : null, tz = s ? zoneFor(s) : p.tz;
    const cams = items('cam').filter(c => (w.cams || []).includes(c.id)), lenses = items('lens').filter(l => (w.lenses || []).includes(l.id));
    // sin sujeto (Vía Láctea / meteoros): solo horas y ajustes
    if (!s) {
      const mm = wMoments(ev, {lat: p.lat, lon: p.lon}, tz).out.filter(x => x.dark);
      const best = mm.sort((a, b) => b.alt - a.alt)[0];
      if (!best) throw new Error('Esa noche no hay una ventana oscura con el núcleo o el radiante bien alto.');
      const c = {d: best.d, alt: best.alt, az: best.az, caz: best.az, la: p.lat, lo: p.lon, dm: 0, vis: 1, bgTxt: '', score: 80};
      c.sky = `${luz(hor('Sun', best.d, new A.Observer(p.lat, p.lon, 30)).alt)} · ${ev.kind === 'mw' ? 'núcleo' : 'radiante'} a ${Math.round(best.alt)}° de altura, azimut ${Math.round(best.az)}°`;
      c.set = wSettings(ev, c, cams, lenses, null);
      WZ.res = {s: null, tz, title: ev.title, cands: [c], base: 0};
      await wWeather(WZ.res, p.lat, p.lon);
      wLog('ok', 'Hecho: sin sujeto, te doy la mejor hora y los ajustes desde tu lugar.');
      return wDone(run);
    }
    wLog('run', '1/7 · Calculando la posición del astro y los puntos candidatos…');
    const M = wMoments(ev, s, tz);
    if (!M.out.length) throw new Error(ev.kind === 'ecl' ? 'En esa fase el astro está bajo el horizonte desde aquí.' : 'Ese día el astro no sale lo bastante sobre el horizonte.');
    if (s.elev == null || s.elev === '') { const [e0] = await elevs([[s.lat, s.lon]]); s.elev = e0; }
    const base = +s.elev;
    // geometría: para cada momento, la distancia a la que el astro queda sobre la punta
    let C = [];
    for (const m of M.out) {
      if (ev.kind === 'mw' || ev.kind === 'met') { for (const tg of [3, 6, 10]) C.push({...m, tgt: tg, kindg: 'fg'}); }
      else if (ev.kind === 'ecl') { for (const off of [0, 1, 2.5]) C.push({...m, tgt: (w.enc === 'apoyada' ? m.alt - m.r : m.alt) - off, off}); }
      else C.push({...m, tgt: w.enc === 'apoyada' ? m.alt - m.r : m.alt});
    }
    C = C.filter(c => c.tgt > 0.05 && c.tgt < 30);
    if (!C.length) throw new Error(M.out.every(m => m.alt > 30) ? `En ese momento el astro está muy alto (${Math.round(Math.min(...M.out.map(m => m.alt)))}°) para ponerlo sobre el sujeto: elige otra fase u otra fecha.` : 'El astro está demasiado bajo en esos momentos.');
    const place2 = (c, desn) => { const H = s.h + desn, d = wDist(H, c.tgt); if (!(d > 40 && d < 30000)) return null; const [la, lo] = dest(s.lat, s.lon, (c.az + 180) % 360, d); return {la, lo, dm: d}; };
    C.forEach(c => { c.p = place2(c, 0); }); C = C.filter(c => c.p);
    if (!C.length) throw new Error('Con esa altura de sujeto no hay ningún punto entre 40 m y 30 km que encaje.');
    wLog('run', `2/7 · Midiendo el terreno en ${C.length} puntos candidatos…`);
    for (let it = 0; it < 2; it++) {
      const g = await wElev(C.map(c => [c.p.la, c.p.lo])); if (!alive()) return;
      C.forEach((c, i) => { c.g = g[i]; const np = place2(c, base - (g[i] + 1.6)); if (np) c.p = np; else c.dead = 1; });
      C = C.filter(c => !c.dead);
    }
    { const g = await wElev(C.map(c => [c.p.la, c.p.lo])); C.forEach((c, i) => { c.g = g[i]; }); }
    // encaje con el equipo
    C.forEach(c => { c.lf = wLensFit(c, s, base, cams, lenses, ev); });
    C = C.filter(c => c.lf.ok);
    if (!C.length) throw new Error('Con tus objetivos no cabe bien el sujeto junto al astro en ningún punto: prueba con un objetivo más angular o la composición centrada.');
    wLog('ok', `2/7 · ${C.length} puntos candidatos con terreno medido.`, true);
    // relieve en la línea de tiro y horizonte de fondo
    wLog('run', '3/7 · Comprobando el relieve entre cada punto y el sujeto, y las montañas del fondo…');
    await wTerrain(C, s, base); if (!alive()) return;
    C.forEach(c => { c.pre = 0.45 * c.tvis + 0.3 * c.bg + 0.25 * c.lf.sc; });
    C.sort((a, b) => b.pre - a.pre);
    const top = []; for (const c of C) { if (c.tvis < 0.5 || c.bg < 0.3) continue; if (top.some(x => hav(x.p.la, x.p.lo, c.p.la, c.p.lo) < 0.12)) continue; top.push(c); if (top.length >= 12) break; }
    if (!top.length) { const b = C[0]; throw new Error(b && b.bg < 0.3 ? `Las montañas del fondo tapan ${ev.kind === 'sun' ? 'el sol' : 'la luna'} a esas alturas: prueba la composición centrada, otra fecha o la puesta.` : 'El relieve tapa el sujeto desde todos los puntos posibles.'); }
    wLog('ok', `3/7 · ${top.length} zonas con el sujeto y el cielo a la vista según el relieve (${WZ.src || 'relieve'}, perfil cada ~8 m y fondo hasta 40 km).`, true);
    // OpenStreetMap: edificios, arboledas, caminos y agua
    wLog('run', '4/7 · Buscando edificios, arboledas, torres, caminos y agua en OpenStreetMap…');
    let els = [];
    try { els = await wOsm(top, s); } catch (e) { try { await sleep(2500); els = await wOsm(top.slice(0, 6), s); } catch (e2) { WZ.noOsm = true; wLog('bad', '4/7 · OpenStreetMap no responde ahora: sigo con el relieve (edificios y árboles sin comprobar).', true); } }
    if (els.length) wLog('ok', `4/7 · ${els.length} elementos de OpenStreetMap revisados.`, true);
    if (!alive()) return;
    // ajustar a calles o caminos y volver a medir
    wLog('run', '5/7 · Ajustando cada punto a la calle o camino más cercano de su línea…');
    const R2 = wSnap(top, s, base, els, M, ev, w);
    const g2 = await wElev(R2.map(c => [c.p.la, c.p.lo])); R2.forEach((c, i) => { c.g = g2[i]; });
    WZ.noOsm = WZ.noOsm && !els.length;
    if (ev.kind === 'moon' || ev.kind === 'sun') R2.forEach(c => {
      // con la altura real del terreno en el punto ajustado, recalcula hora y posición exactas
      const H = s.h + base - (c.g + 1.6), ang = wTopAt(H, c.p.dm), m = M.tr && at(M.tr, w.enc === 'apoyada' ? ang + c.r : ang);
      if (m && ang > 0.02) { const [la, lo2] = dest(s.lat, s.lon, (m.az + 180) % 360, c.p.dm); Object.assign(c, {d: m.d, alt: m.alt, az: m.az, p: {la, lo: lo2, dm: c.p.dm}}); }
    });
    await wTerrain(R2, s, base); if (!alive()) return;
    R2.forEach(c => wObst(c, s, base, els));
    wLog('ok', '5/7 · Puntos ajustados y obstáculos revisados.', true);
    // puntuación final
    wLog('run', '6/7 · Puntuando luz, encaje, accesibilidad y visibilidad…');
    const res = {s, tz, base, title: ev.title, cands: [], noOsm: !!WZ.noOsm, src: WZ.src};
    for (const c of R2) {
      const o = new A.Observer(c.p.la, c.p.lo, 30), sun = hor('Sun', c.d, o), lightSc = wLight(ev, sun.alt, c);
      const vis = Math.min(c.tvis, c.ovis == null ? 1 : c.ovis), acc = c.road ? (c.road.d < 15 ? 1 : c.road.d < 60 ? 0.75 : c.road.d < 150 ? 0.45 : 0.2) : 0.15;
      const mg = Math.min(c.tmargin ?? 99, c.omargin ?? 99), safe = mg > 15 ? 1 : mg > 5 ? 0.7 : 0.4, big = c.r ? Math.min(1, (c.lf.moonPct || 0) / 0.1) : 1, score = 100 * (0.26 * vis + 0.04 * safe + 0.16 * c.bg + 0.14 * c.lf.sc + 0.14 * acc + 0.16 * lightSc + 0.10 * big) * (vis < 0.95 ? Math.pow(vis, 1.5) : 1) - (c.inside ? 35 : 0) - (c.p.dm > 8000 ? Math.min(15, (c.p.dm - 8000) / 1000) : 0);
      c.lf = wLensFit(c, s, base, cams, lenses, ev);
      const x = {d: c.d, alt: c.alt, az: c.az, r: c.r, caz: (c.az + 360) % 360, la: c.p.la, lo: c.p.lo, dm: c.p.dm, g: c.g, vis, blk: c.blkTxt, prof: c.prof, obs: c.obs, near: c.near, power: c.power, margin: Math.min(c.tmargin ?? 99, c.omargin ?? 99) < 90 ? Math.min(c.tmargin ?? 99, c.omargin ?? 99) : null, bg: c.bg, road: c.road, inside: c.inside, score: Math.max(1, score), lf: c.lf, win: wWindow(M, c), phase: c.phase};
      x.caz = bearing(x.la, x.lo, s.lat, s.lon);
      x.bgTxt = c.bgTxt + (c.inside ? ' Ojo: el punto exacto cae dentro de un edificio o de agua; colócate en el camino indicado.' : '');
      x.sky = `${luz(sun.alt)} (sol a ${nf(sun.alt)}°) · ${ev.kind === 'mw' ? 'núcleo' : ev.kind === 'met' ? 'radiante' : ev.kind === 'sun' || M.body === 'Sun' ? 'sol' : 'luna'} a ${nf(c.alt)}° de altura${c.phase ? ' · ' + c.phase : ''}`;
      x.set = wSettings(ev, x, cams, lenses, s);
      res.cands.push(x);
    }
    res.cands.sort((a, b) => b.score - a.score);
    const fin = []; for (const c of res.cands) { if (fin.some(x => hav(x.la, x.lo, c.la, c.lo) < 0.1 && Math.abs(x.d - c.d) < 3e5)) continue; fin.push(c); if (fin.length >= 3) break; }
    res.cands = fin;
    wLog('ok', '6/7 · Puntuación hecha.', true);
    wLog('run', '7/7 · Direcciones y previsión de nubes…');
    await wWeather(res, s.lat, s.lon);
    for (const c of res.cands) { try { const g = await (await fetchT(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=17&accept-language=es&lat=${c.la}&lon=${c.lo}`, {}, 6000)).json(); const a = g.address || {}; c.addr = [a.road || a.path || a.footway || a.track, a.village || a.town || a.city || a.municipality].filter(Boolean).join(', '); } catch (e) {} await new Promise(r => setTimeout(r, 1100)); if (!alive()) return; }
    wLog('ok', '7/7 · Listo.', true);
    WZ.res = res; wDone(run);
  } catch (e) {
    if (!alive()) return;
    console.error(e); WZ.busy = false; WZ.err = e.message && !/fetch|network|Failed/i.test(e.message) ? e.message : 'No pude completar la búsqueda (los servicios de mapas no responden). Inténtalo de nuevo en un minuto.';
    wLog('bad', 'Búsqueda interrumpida.'); drawWiz();
  }
}
function wDone(run) { if (run !== WZ.run) return; WZ.busy = false; const w = wz(); w.step = 5; savePrefs(); if (cur === 'wizard') drawWiz(); }
// encaje con cámaras y objetivos: qué focal deja sujeto + astro en el encuadre
function wLensFit(c, s, base, cams, lenses, ev) {
  const eye = (c.g ?? base) + 1.6, D = c.p.dm, bot = deg(Math.atan((base - eye - KC * D * D) / D)), topA = deg(Math.atan((base + s.h - eye - KC * D * D) / D));
  const sky = ev.kind === 'met' ? topA + 25 : ev.kind === 'mw' ? Math.max(c.alt + 6, topA + 10) : c.alt + (c.r || 0);
  const span = Math.max(sky, topA) - Math.min(bot, topA - 0.05), need = span * 1.3;
  let best = null;
  for (const cm of cams) for (const l of lenses) {
    const fNeed = cm.sh / (2 * Math.tan(rad(need / 2)));
    const f = Math.max(l.fmin, Math.min(l.fmax, fNeed)), vf = 2 * deg(Math.atan(cm.sh / 2 / f)), fill = span / vf;
    const sc = fill > 0.95 ? 0 : fill >= 0.45 ? 1 : fill >= 0.25 ? 0.75 : fill >= 0.12 ? 0.45 : 0.2;
    const wide = ev.kind === 'mw' || ev.kind === 'met', better = !best || sc > best.sc || (sc === best.sc && (wide ? maxAp(l, f) < maxAp(best.lens, best.f) || (maxAp(l, f) === maxAp(best.lens, best.f) && f < best.f) : f > best.f));
    if (better) best = {cam: cm, lens: l, f: Math.round(f), fill, sc, vf, moonPct: c.r ? 2 * c.r / vf : 0, subjPct: (topA - bot) / vf};
  }
  if (!best) return {ok: false, sc: 0};
  return {...best, ok: best.sc > 0};
}
// una sola consulta a OpenStreetMap para todos los candidatos
async function wOsm(top, s) {
  const st = [];
  for (const c of top) {
    const bz = bearing(s.lat, s.lon, c.p.la, c.p.lo), [ex, ey] = dest(s.lat, s.lon, bz, c.p.dm + 260);
    const L2 = `12,${s.lat.toFixed(5)},${s.lon.toFixed(5)},${ex.toFixed(5)},${ey.toFixed(5)}`;
    st.push(`way["building"](around:${L2});way["building:part"](around:${L2});way["natural"="wood"](around:${L2});way["landuse"="forest"](around:${L2});way["man_made"~"tower|chimney|water_tower"](around:${L2});way["natural"="tree_row"](around:${L2});way["barrier"="hedge"](around:${L2});way["power"~"^(line|minor_line)$"](around:${L2});node["natural"="tree"](around:${L2.replace(/^12,/, '6,')});`);
    st.push(`way["highway"](around:300,${c.p.la.toFixed(5)},${c.p.lo.toFixed(5)});way["natural"="water"](around:40,${c.p.la.toFixed(5)},${c.p.lo.toFixed(5)});`);
    if (c.r) { const [bx, by] = dest(s.lat, s.lon, (c.az + 360) % 360, 1500); st.push(`way["building"](around:15,${s.lat.toFixed(5)},${s.lon.toFixed(5)},${bx.toFixed(5)},${by.toFixed(5)});`); }
  }
  const q = `[out:json][timeout:90][maxsize:120000000];(${[...new Set(st)].join('')});out geom tags qt;`;
  const r = await overpassFetch(q, 90000); if (!r.ok) throw new Error('overpass');
  return (await r.json()).elements || [];
}
const BADHW = /^(motorway|trunk|motorway_link|trunk_link|construction|proposed|raceway|bus_guideway)$/;
const HWN = {footway: 'el paseo', path: 'la senda', track: 'el camino', pedestrian: 'la calle peatonal', residential: 'la calle', service: 'el vial', unclassified: 'la carretera local', tertiary: 'la carretera', secondary: 'la carretera', primary: 'la carretera', living_street: 'la calle', cycleway: 'el bidegorri', steps: 'las escaleras', bridleway: 'el camino'};
function wRoadName(t) { return (t.name ? `${HWN[t.highway] || 'la vía'} «${t.name}»` : HWN[t.highway] || 'un camino'); }
// coloca cada candidato en la calle o camino que cruza su línea (re-calculando hora y altura)
function wSnap(top, s, base, els, M, ev, w) {
  const hw = els.filter(e => e.type === 'way' && e.tags && e.tags.highway && !BADHW.test(e.tags.highway) && e.geometry);
  const out = [];
  for (const c of top) {
    const [P] = enu(s.lat, s.lon), azb = (c.az + 180) % 360, ux = Math.sin(rad(azb)), uy = Math.cos(rad(azb));
    const d0 = c.p.dm, lo = Math.max(40, d0 - 250), hi = d0 + 250;
    let best = null;
    for (const e of hw) {
      const g = e.geometry.map(q => P(q.lat, q.lon));
      for (let i = 1; i < g.length; i++) {
        const [x1, y1] = g[i - 1], [x2, y2] = g[i], dx = x2 - x1, dy = y2 - y1, den = ux * dy - uy * dx;
        if (Math.abs(den) < 1e-9) continue;
        const t = (x1 * dy - y1 * dx) / den, u = (x1 * uy - y1 * ux) / den;
        if (u < 0 || u > 1 || t < lo || t > hi) continue;
        const sc = Math.abs(t - d0) + (/^(footway|path|track|pedestrian|living_street|residential|service|unclassified|cycleway)$/.test(e.tags.highway) ? 0 : 40);
        if (!best || sc < best.sc) best = {sc, t, tags: e.tags};
      }
    }
    const n = {...c, p: {...c.p}};
    if (best) {
      const H = s.h + base - (c.g + 1.6), ang = wTopAt(H, best.t);
      if (ev.kind === 'moon' || ev.kind === 'sun') {
        const alt = w.enc === 'apoyada' ? ang + c.r : ang, m = M.tr && at(M.tr, alt);
        if (m) { const d = wDist(H, ang), [la, lo2] = dest(s.lat, s.lon, (m.az + 180) % 360, d); Object.assign(n, {d: m.d, alt: m.alt, az: m.az, p: {la, lo: lo2, dm: d}, snapped: best.tags}); }
      } else if (ang > c.tgt - (ev.kind === 'ecl' ? 2.5 : 6) && ang < c.tgt + 0.5) { const [la, lo2] = dest(s.lat, s.lon, azb, best.t); n.p = {la, lo: lo2, dm: best.t}; n.snapped = best.tags; }
    }
    out.push(n);
  }
  // distancia real al camino más cercano
  for (const n of out) {
    const [P] = enu(n.p.la, n.p.lo); let bd = null;
    for (const e of hw) { const g = e.geometry.map(q => P(q.lat, q.lon)); for (let i = 1; i < g.length; i++) { const d = segD(0, 0, g[i - 1], g[i]); if (!bd || d < bd.d) bd = {d, name: wRoadName(e.tags)}; } }
    n.road = bd && bd.d < 400 ? bd : null;
  }
  return out;
}
function segD(px, py, [x1, y1], [x2, y2]) { const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / L2)) : 0; return Math.hypot(px - x1 - t * dx, py - y1 - t * dy); }
// relieve denso en la línea de tiro (fracción visible del sujeto y margen) y horizonte de fondo hasta 40 km
const rng = (a, b, s) => { const o = []; for (let x = a; x <= b; x += s) o.push(x); return o; };
async function wTerrain(C, s, base) {
  let dense = DEM.ok !== false;
  const build = dn => {
    const near = [], far = [];
    for (const c of C) {
      c.bz = bearing(c.p.la, c.p.lo, s.lat, s.lon); c.D = hav(c.p.la, c.p.lo, s.lat, s.lon) * 1000;
      c.N = dn ? Math.max(30, Math.min(600, Math.round(c.D / 8))) : 30;
      c.BG = dn ? [...rng(60, 5000, 60), ...rng(5300, 40000, 300)] : [150, 400, 800, 1500, 2500, 4000, 6000, 9000, 13000, 18000, 25000, 35000];
      for (let i = 1; i < c.N; i++) near.push(dest(c.p.la, c.p.lo, c.bz, c.D * i / c.N));
      for (const b of c.BG) far.push(dest(s.lat, s.lon, (c.az + 360) % 360, b));
    }
    return {near, far};
  };
  let P = build(dense), e1, e2;
  if (dense) { try { e1 = await demSample(P.near, 13); e2 = await demSample(P.far, 12); if (!e1.every(isFinite) || !e2.every(isFinite)) throw 0; WZ.src = DEM.src; } catch (e) { dense = false; } }
  if (!dense) { P = build(false); e1 = await elevsOM(P.near); e2 = await elevsOM(P.far); WZ.src = 'Open-Meteo (Copernicus 90 m)'; }
  let k1 = 0, k2 = 0;
  for (const c of C) {
    const eye = c.g + 1.6, D = c.D, angT = Math.atan((base + s.h - eye - KC * D * D) / D), angB = Math.atan((base - eye - KC * D * D) / D);
    let amax = -1e9, ax = 0, ae = 0; c.prof = [[0, c.g]];
    for (let i = 1; i < c.N; i++) { const x = D * i / c.N, e = e1[k1++]; c.prof.push([x, e]); if (x > 6 && x < D - 25) { const a = Math.atan((e - eye - KC * x * x) / x); if (a > amax) { amax = a; ax = x; ae = e; } } }
    c.prof.push([D, base]);
    c.tamax = amax; c.angT = angT; c.angB = angB; c.tcrit = {x: ax, e: ae};
    c.tvis = Math.max(0, Math.min(1, (angT - amax) / Math.max(1e-6, angT - angB)));
    c.tmargin = ax ? (Math.tan(angT) * ax + KC * ax * ax + eye) - ae : 99;
    c.blkTxt = c.tvis < 0.98 ? `el relieve a ${ax < 1000 ? Math.round(ax) + ' m' : nf(ax / 1000) + ' km'}` : '';
    let bgMax = -90, bgX = 0;
    for (const b of c.BG) { const X = D + b, e = e2[k2++], a = deg(Math.atan((e - eye - KC * X * X) / X)); if (a > bgMax) { bgMax = a; bgX = b; } }
    c.bgMax = bgMax; c.bgX = bgX;
    const lowEdge = c.alt - (c.r || 0), topDeg = deg(angT), dist = bgX < 1000 ? Math.round(bgX) + ' m' : nf(bgX / 1000) + ' km';
    if (c.r) {
      c.bg = bgMax < lowEdge - 0.1 ? 1 : bgMax < c.alt ? 0.5 : bgMax < c.alt + c.r ? 0.2 : 0;
      const B = c.body === 'Sun' ? 'el sol' : 'la luna';
      c.bgTxt = c.bg >= 1 ? `${B[0].toUpperCase() + B.slice(1)} asoma por encima del horizonte del fondo (lo más alto, a ${nf(Math.max(0, bgMax))}° y ${dist} detrás del sujeto).` : c.bg > 0 ? `El horizonte del fondo (${nf(bgMax)}°, ${dist} detrás del sujeto) tapa parte del disco.` : `El horizonte del fondo (${nf(bgMax)}°, ${dist} detrás del sujeto) tapa ${B} en ese momento.`;
      if (bgMax > topDeg) c.bgTxt += ' El sujeto se recortará contra el monte, no contra el cielo.';
    } else { c.bg = bgMax < c.alt - 5 ? 1 : 0.4; c.bgTxt = `Horizonte del fondo a ${nf(Math.max(0, bgMax))}°; el cielo queda por encima.`; }
  }
}
// edificios (y sus partes), arboledas, hileras de árboles, árboles sueltos y torres en la línea; edificios detrás del sujeto
function wObst(c, s, base, els) {
  const [P] = enu(c.p.la, c.p.lo), [sx, sy] = P(s.lat, s.lon), D = Math.hypot(sx, sy), ux = sx / D, uy = sy / D, eye = c.g + 1.6;
  const ways = els.filter(e => e.type === 'way' && e.geometry && e.geometry.length > 1 && e.tags && !e.tags.highway);
  const polys = [], rows = [], power = [];
  for (const e of ways) {
    const pg = e.geometry.map(g => P(g.lat, g.lon)), t = e.tags;
    if (t.power === 'line' || t.power === 'minor_line') { power.push(pg); continue; }
    if (t.natural === 'tree_row' || t.barrier === 'hedge') { rows.push({pg, t}); continue; }
    if (pg.length < 3) continue;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of pg) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    polys.push({pg, bb: [x0, x1, y0, y1], t, self: pip(sx, sy, pg)});
  }
  const trees = els.filter(e => e.type === 'node' && e.tags && e.tags.natural === 'tree').map(e => ({p: P(e.lat, e.lon), t: e.tags}));
  c.inside = polys.some(q => (q.t.building || q.t.natural === 'water' || q.t['building:part']) && pip(0, 0, q.pg));
  const gAt = x => { const pr = c.prof || []; let a = pr[0] || [0, c.g]; for (const q of pr) { if (q[0] >= x) { const f = (x - a[0]) / Math.max(1e-6, q[0] - a[0]); return a[1] + f * (q[1] - a[1]); } a = q; } return a[1]; };
  let amax = -1e9, what = '', hit = null; c.obs = [];
  const st = Math.max(3, D / 700), dist = x => x < 1000 ? Math.round(x) + ' m' : nf(x / 1000) + ' km';
  const look = (x, h, kind, name) => { const g = gAt(x), a = Math.atan((g + h - eye - KC * x * x) / x); if (a > c.angB - 0.002) c.obs.push([x, g + h, kind]); if (a > amax) { amax = a; hit = {x, top: g + h}; what = `${kind}${name ? ' «' + name + '»' : ''} a ${dist(x)}${h ? ` (≈${Math.round(h)} m)` : ''}`; } };
  for (let x = 8; x < D - 20; x += st) {
    const px = ux * x, py = uy * x;
    for (const q of polys) {
      if (q.self || q.t.natural === 'water' || px < q.bb[0] || px > q.bb[1] || py < q.bb[2] || py > q.bb[3] || !pip(px, py, q.pg)) continue;
      const {h} = osmH(q.t); look(x, h, q.t.building || q.t['building:part'] ? 'edificio' : q.t.man_made ? 'torre' : 'arboleda', q.t.name);
    }
    for (const r of rows) for (let i = 1; i < r.pg.length; i++) if (segD(px, py, r.pg[i - 1], r.pg[i]) < 4) { look(x, num(r.t.height) || (r.t.barrier === 'hedge' ? 2 : 12), r.t.barrier === 'hedge' ? 'seto' : 'hilera de árboles'); break; }
    for (const tr of trees) if (Math.hypot(tr.p[0] - px, tr.p[1] - py) < 5) look(x, num(tr.t.height) || 10, 'árbol');
  }
  c.ovis = amax < -1e8 ? 1 : Math.max(0, Math.min(1, (c.angT - amax) / Math.max(1e-6, c.angT - c.angB)));
  if (hit) { const m = (Math.tan(c.angT) * hit.x + KC * hit.x * hit.x + eye) - hit.top; c.omargin = m; }
  if (c.ovis < 0.98 && c.ovis <= c.tvis) c.blkTxt = what;
  else if (hit && c.omargin < 6) c.near = `pasa muy justo por encima de ${what}: ${nf(Math.max(0, c.omargin))} m de margen`;
  // líneas eléctricas que cruzan la vista
  for (const pg of power) for (let i = 1; i < pg.length; i++) { const [x1, y1] = pg[i - 1], [x2, y2] = pg[i], dx = x2 - x1, dy = y2 - y1, den = ux * dy - uy * dx; if (Math.abs(den) < 1e-9) continue; const t = (x1 * dy - y1 * dx) / den, u = (x1 * uy - y1 * ux) / den; if (u >= 0 && u <= 1 && t > 5 && t < D) { c.power = t; break; } }
  // edificios detrás del sujeto que puedan tapar el astro
  if (c.r) {
    let bmax = -90;
    for (const q of polys) { if (q.self || !(q.t.building || q.t['building:part'])) continue; const cx = (q.bb[0] + q.bb[1]) / 2, cy = (q.bb[2] + q.bb[3]) / 2, x = cx * ux + cy * uy, lat = Math.abs(cx * uy - cy * ux); if (x <= D + 5 || lat > 15) continue; const {h} = osmH(q.t); bmax = Math.max(bmax, deg(Math.atan((base + h - eye - KC * x * x) / x))); }
    if (bmax > c.alt - c.r) { c.bg = Math.min(c.bg, bmax > c.alt + c.r ? 0 : 0.4); c.bgTxt += ' Hay un edificio detrás del sujeto que puede tapar parte del disco.'; }
  }
}
// perfil del terreno dibujado (lo que hay entre tú y el sujeto)
function wProfile(c, R) {
  const pr = c.prof || []; if (pr.length < 3 || !R.s) return '';
  const W = 320, H = 96, D = c.dm, eye = c.g + 1.6, top = R.base + R.s.h;
  const obsTop = (c.obs || []).map(o => o[1]);
  let lo = Math.min(...pr.map(q => q[1]), R.base) - 4, hi = Math.max(...pr.map(q => q[1]), top, eye, ...obsTop) + 6;
  const X = x => 4 + (W - 30) * x / D, Y = e => H - 6 - (H - 14) * (e - lo) / (hi - lo);
  const step = Math.max(1, Math.floor(pr.length / 160));
  const ground = pr.filter((_, i) => i % step === 0 || i === pr.length - 1).map(q => `${X(q[0]).toFixed(1)},${Y(q[1] - KC * q[0] * q[0]).toFixed(1)}`).join(' ');
  const ok = (c.vis || 0) >= 0.98, col = ok ? '#2DECC1' : '#FC3C4B';
  const obs = (c.obs || []).filter((_, i, a) => i % Math.max(1, Math.floor(a.length / 60)) === 0).map(o => `<line x1="${X(o[0]).toFixed(1)}" x2="${X(o[0]).toFixed(1)}" y1="${Y(o[1] - KC * o[0] * o[0] - (o[2] === 'edificio' ? 0 : 0)).toFixed(1)}" y2="${Y(lo).toFixed(1)}" stroke="${o[2] === 'edificio' ? '#ffb86b' : '#7bd88f'}" stroke-width="2" opacity=".8"/>`).join('');
  const sx = X(D), sy0 = Y(R.base - KC * D * D), sy1 = Y(top - KC * D * D);
  const ang = c.alt != null ? c.alt : 0, mx = W - 10, my = Math.max(8, sy1 - Math.tan(rad(Math.min(ang, 40))) * (mx - sx) * (hi - lo) / ((H - 14)) * 0 - 10);
  return `<svg class="wprof" viewBox="0 0 ${W} ${H}" role="img" aria-label="Perfil del terreno entre el punto y el sujeto"><polygon points="${X(0)},${Y(lo)} ${ground} ${X(D)},${Y(lo)}" fill="#3a3f66"/>${obs}<line x1="${X(0)}" y1="${Y(eye)}" x2="${sx}" y2="${sy1}" stroke="${col}" stroke-width="1.6" stroke-dasharray="4 3"/><line x1="${sx}" x2="${sx}" y1="${sy0}" y2="${sy1}" stroke="#fff" stroke-width="3"/><circle cx="${X(0)}" cy="${Y(eye)}" r="3.5" fill="#A883F2"/>${c.r ? `<circle cx="${mx}" cy="${my}" r="6" fill="#f4f1de"/>` : ''}<text x="4" y="11" fill="#A9ADCF" font-size="10" font-family="Inter,sans-serif">Tú · ${Math.round(c.g)} m</text><text x="${W - 4}" y="${H - 2}" text-anchor="end" fill="#A9ADCF" font-size="10" font-family="Inter,sans-serif">${R.s.name.split(' (')[0].slice(0, 26)} · ${D < 1000 ? Math.round(D) + ' m' : nf(D / 1000) + ' km'}</text></svg>`;
}

function wLight(ev, sa, c) {
  if (ev.kind === 'mw' || ev.kind === 'met') return sa < -18 ? (c.dark === false ? 0.4 : 1) : 0.2;
  if (ev.kind === 'sun') return sa > -1 && sa < 6 ? 1 : 0.5;
  if (ev.kind === 'ecl') return 0.8;
  return sa > -8 && sa < 0 ? 1 : sa >= 0 && sa < 6 ? 0.75 : sa <= -8 && sa > -14 ? 0.6 : 0.35;
}
// cuánto dura la alineación (el astro recorre su propio diámetro)
function wWindow(M, c) { if (!M.tr || !c.r) return ''; const m2 = at(M.tr, c.alt + c.r); if (!m2) return ''; const s2 = Math.abs(m2.d - c.d) / 1000; return s2 < 90 ? `${Math.round(s2)} s` : `${Math.round(s2 / 60)} min`; }
async function wWeather(res, lat, lon) {
  const c0 = res.cands[0]; if (!c0) return;
  const days = (c0.d - Date.now()) / 864e5;
  if (days > 15.5) { res.cloudNote = 'previsión de nubes disponible 16 días antes'; return; }
  try {
    const ds = wDs(c0.d, 'UTC'), r = await fetchT(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&hourly=cloud_cover,cloud_cover_low&timezone=UTC&start_date=${wAdd(ds, -1)}&end_date=${wAdd(ds, 1)}`, {}, 8000), j = await r.json();
    const H = j.hourly; if (!H) return;
    for (const c of res.cands) { const k = c.d.toISOString().slice(0, 13) + ':00', i = H.time.indexOf(k); if (i >= 0) { c.cloud = H.cloud_cover[i]; c.cloudLow = H.cloud_cover_low[i]; } }
  } catch (e) { res.cloudNote = 'sin previsión de nubes ahora mismo'; }
}
// ajustes de cámara recomendados
function wSettings(ev, c, cams, lenses, s) {
  const lf = c.lf || wPickWide(cams, lenses), cm = lf.cam, l = lf.lens, f = lf.f, eq = Math.round(f * crop(cm));
  let gear = `${cm.name} + ${l.name} a ${f} mm (≈${eq} mm equivalentes).`;
  if (lf.fill != null && s) gear += ` El conjunto ocupará el ${Math.round(Math.min(1, lf.fill) * 100)} % del alto de la foto${lf.moonPct ? `; ${ev.kind === 'sun' ? 'el sol' : 'la luna'}, el ${Math.round(lf.moonPct * 100)} %` : ''}.`;
  if (lf.fill != null && lf.fill < 0.2 && s && (ev.kind === 'moon' || ev.kind === 'sun')) gear += ' Quedará pequeño: recorta después o usa una focal más larga.';
  let expo = '', tips = '';
  const coc = cm.coc || 0.019, D = c.dm || 1e9, Nmax = maxAp(l, f);
  const nDof = s && D < 1e8 ? f * f / (2 * D * 1000 * coc) : 8;
  let N = Math.min(16, Math.max(8, Math.ceil(nDof)));
  if (ev.kind === 'mw' || ev.kind === 'met') {
    N = Nmax; const t = (35 * N + 30 * cm.sw / cm.px * 1000) / f;
    expo = `Modo M · RAW · f/${nf(N)} · ${fmtS(t)} (regla NPF, estrellas puntuales) · ISO 3200 · enfoque manual a infinito con la lupa sobre una estrella brillante · balance de blancos 3900 K · estabilizador apagado.`;
    tips = ev.kind === 'met' ? 'Dispara en continuo con intervalómetro durante 1–2 h y apila. Apunta a 40–60° del radiante.' : 'Haz 10–20 fotos iguales para apilar y reducir ruido. Lleva linterna roja y ropa de abrigo.';
  } else if (ev.kind === 'sun' || (ev.kind === 'ecl' && c.r && ev.body === 'Sun')) {
    expo = `Modo M · RAW · f/${N} · ISO 100 · 1/2000 s ${c.alt < 2 ? '(con el sol muy bajo y bruma)' : 'con filtro solar ND5.0 obligatorio'} · enfoque manual al ${s ? 'sujeto' : 'borde del sol'} · horquilla ±2 EV.`;
    tips = 'Nunca mires el sol a través del objetivo. Encuadra en la pantalla. Llega con tiempo: la alineación dura muy poco.';
  } else if (ev.kind === 'ecl') {
    expo = c.phase === 'Total' || /total/i.test(c.phase || '') ? `Modo M · RAW · f/${Math.max(Nmax, 5.6)} · ISO 1600 · 1/2 s (luna roja muy oscura) · horquilla ±2 EV.` : `Modo M · RAW · f/8 · ISO 400 · 1/250 s en las fases parciales · horquilla ±2 EV para la parte en sombra.`;
    tips = 'Haz una foto cada 2–5 minutos para un montaje de fases. Disparador remoto o retardo de 2 s.';
  } else {
    const base = c.alt < 3 ? 1 / 60 : c.alt < 8 ? 1 / 125 : 1 / 250, t = base * (N * N) / 64;
    expo = `Modo M · RAW · f/${N}${nDof > 8.5 && nDof <= 16 ? ' (para tener nítidos el sujeto y la luna)' : ''} · ISO 200 · ${fmtS(t)} · enfoque manual al sujeto${nDof > 16 ? ' (a esta distancia no caben nítidos los dos: prioriza el sujeto)' : ''} · horquilla ±2 EV (luna y paisaje tienen distinta luz) · estabilizador apagado en trípode.`;
    tips = `Dispara en ráfaga desde 2 minutos antes: la alineación dura ${c.win || 'muy poco'}. Usa el disparador remoto del móvil o el retardo de 2 s. Mide la luz sobre la luna (puntual).`;
  }
  return {gear, expo, tips};
}
function wPickWide(cams, lenses) { const cm = cams[0], l = lenses.slice().sort((a, b) => a.fmin - b.fmin)[0]; return {cam: cm, lens: l, f: l.fmin}; }
/* ---------- guardar y cargar ---------- */
function wPlan(c) {
  const R = WZ.res, w = wz(), ev = w.ev, s = R.s, tz = R.tz, T = tf(tz), tg0 = ev.kind;
  const maps = `https://www.google.com/maps/search/?api=1&query=${c.la.toFixed(5)},${c.lo.toFixed(5)}`;
  const note = `${R.title}${s ? ' sobre ' + s.name : ''}. Momento: ${T(c.d)}. Dispara desde ${c.la.toFixed(5)}, ${c.lo.toFixed(5)}${c.addr ? ' (' + c.addr + ')' : ''}. ${maps}\n${c.set.gear}\n${c.set.expo}\n${c.set.tips}`;
  const B = tg0 === 'mw' || tg0 === 'met' ? (() => { const ds = wDs(new Date(c.d.getTime() - 12 * 36e5), tz); return {mwdate: ds, hora: Math.round((c.d - midnight(ds, tz)) / 6e4 - 720)}; })() : {};
  return {kind: 'plan', type: 'luna', title: `${R.title}${s ? ' · ' + s.name.split(' (')[0] : ''}`, t: c.d.toISOString(), start: new Date(c.d.getTime() - 45 * 6e4).toISOString(), end: new Date(c.d.getTime() + 20 * 6e4).toISOString(), lat: +c.la.toFixed(5), lon: +c.lo.toFixed(5), tz, note,
    luna: {tg: tg0, subj: s ? s.id : '', sname: s ? s.name : '', slat: s ? s.lat : c.la, slon: s ? s.lon : c.lo, date: wDs(c.d, tz), mode: ev.mode || 'rise', alt: 2, enc: w.enc, desn: s ? Math.round(R.base - c.g) : 0, az: +c.az.toFixed(2), dm: Math.round(c.dm), evt: ev.evT || null, fase: ev.fase != null ? +ev.fase : null, fx: 1, ...B}};
}
$('wBody').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const w = wz();
  if (b.dataset.wc) { w.cat = b.dataset.wc; if (w.cat === 'libre') { const tz = place().tz; w.ev = {kind: 'moon', mode: 'rise', date: wDs(new Date(), tz), free: 1, title: 'Salida de la luna'}; } savePrefs(); drawWiz(); return; }
  if (b.dataset.we != null) { const L = wEvList(w.cat), ev = L[+b.dataset.we]; if (ev) wPickEvent(w.cat, ev, b.dataset.wo === 'x' ? null : /^(rise|set|rise2)$/.test(b.dataset.wo) ? b.dataset.wo : +b.dataset.wo); WZ.res = null; drawWiz(); return; }
  if (b.dataset.wsu != null) { w.subj = b.dataset.wsu; WZ.res = null; savePrefs(); drawWiz(); return; }
  if (b.dataset.wpoi != null) { const id = await addOv(+b.dataset.wpoi); if (id) { w.subj = id; WZ.res = null; savePrefs(); } drawWiz(); return; }
  if (b.id === 'wPoi') { WZ.poi = true; b.disabled = true; prefs.ovFrom = prefs.ovFrom || 'gps'; await overpass(); drawWiz(); return; }
  if (b.id === 'wMapS') { prefs.wizBack = 1; savePrefs(); mapSubjMode(); return; }
  if (b.id === 'wRetry') { wSearch(); return; }
  if (b.dataset.wsave != null) { const c = WZ.res.cands[+b.dataset.wsave]; await put('u-' + Date.now().toString(36), wPlan(c)); b.disabled = true; b.innerHTML = icon('check') + 'Guardado'; return; }
  if (b.dataset.wlink != null) { const p = wPlan(WZ.res.cands[+b.dataset.wlink]); toast(await shareLink(planLink(p), p.title)); return; }
  if (b.dataset.wload != null) { const p = wPlan(WZ.res.cands[+b.dataset.wload]); if (p.luna.subj) prefs.subj = p.luna.subj; openPlan(p); return; }
});
$('wBody').addEventListener('change', e => {
  const w = wz(), t = e.target;
  if (t.id === 'wEnc') { w.enc = t.value; WZ.res = null; }
  if (t.id === 'wfB' || t.id === 'wfM' || t.id === 'wfD') { const B = $('wfB').value, Mo = $('wfM').value; w.ev = {kind: B, mode: Mo, date: $('wfD').value, free: 1, title: `${Mo === 'rise' ? 'Salida' : 'Puesta'} ${B === 'sun' ? 'del sol' : 'de la luna'}`}; WZ.res = null; }
  if (t.dataset.wcam || t.dataset.wlens) { const k = t.dataset.wcam ? 'cams' : 'lenses', id = t.dataset.wcam || t.dataset.wlens; w[k] = (w[k] || []).filter(x => x !== id); if (t.checked) w[k].push(id); WZ.res = null; }
  if (t.id === 'wSh') { const s = wSubj(); const h = +t.value; if (s && h > 0) { const {id, ...rest} = s; put(id, {...rest, h}); WZ.res = null; } }
  savePrefs(); if (t.id !== 'wSh') drawWiz(); else wCheck();
});
$('wSteps').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const w = wz(), n = +b.dataset.ws; if (n === 4 && !WZ.busy && !WZ.res) return; w.step = n; savePrefs(); drawWiz(); });
$('wCancel').addEventListener('click', () => {
  if (WZ.busy) { WZ.run++; WZ.busy = false; WZ.log = []; const w = wz(); w.step = 3; savePrefs(); drawWiz(); toast('Búsqueda detenida.'); return; }
  WZ.run++; WZ.res = null; WZ.log = []; WZ.poi = false; prefs.wiz = {}; prefs.wizBack = 0; savePrefs();
  if ($('wCancel').textContent === 'Nuevo plan') { drawWiz(); window.scrollTo(0, 0); } else location.hash = 'mapa';
});
$('wPrev').addEventListener('click', () => { const w = wz(); w.step = Math.max(1, w.step - (w.step === 5 ? 2 : 1)); savePrefs(); drawWiz(); window.scrollTo(0, 0); });
$('wNext').addEventListener('click', () => { const w = wz(); if ($('wNext').disabled) return; w.step++; savePrefs(); if (w.step === 4) wSearch(); else drawWiz(); window.scrollTo(0, 0); });
$('wUse').addEventListener('click', async () => {
  // desde el cajetín del sujeto del mapa: guardarlo y volver al asistente
  const ms = items('subj').find(x => x.id === 'u-mapsubj'); if (!ms) return;
  $('mKeep').click();
  for (let i = 0; i < 20 && prefs.subj === 'u-mapsubj'; i++) await new Promise(r => setTimeout(r, 100));
  const w = wz(); w.subj = prefs.subj; w.step = 2; prefs.wizBack = 0; WZ.res = null; savePrefs(); location.hash = 'wizard';
});

/* ================= navegación ================= */
const VIEWS = {
  luna: ['luna', 'luna', 'Plan', 'Luna, sol, eclipse, Vía Láctea o meteoros sobre tu sujeto'],
  efemerides: ['efem', 'efem', 'Sol, luna y Vía Láctea', 'Horas de luz, fases y ventanas de cielo oscuro para un lugar y un día.'],
  buscar: ['buscar', 'luna', 'Buscador de alineaciones', 'Qué días y desde dónde la luna o el sol quedan justo sobre tu sujeto.'],
  mapa: ['mapa', 'home', 'Planificador', ''],
  mas: ['mas', 'mas', 'Más herramientas', ''],
  wizard: ['wiz', 'mas', 'Asistente de foto', 'Te guío paso a paso hasta el mejor sitio y los ajustes'],
  ra: ['ra', 'efem', 'Visor del cielo', 'Dónde estarán el sol, la luna y la Vía Láctea sobre tu horizonte, con tus sujetos.'],
  calendario: ['cal', 'cal', 'Calendario del cielo', 'Lunas llenas, superlunas, eclipses, lluvias de meteoros y noches de Vía Láctea desde tu lugar.'],
  pdc: ['pdc', 'calc', 'Profundidad de campo', 'Zona nítida, hiperfocal y tablas para el equipo activo.'],
  exposicion: ['expo', 'calc', 'Exposición', 'Equivalencias, filtros ND, luna y estrellas sin trazas.'],
  campo: ['campo', 'calc', 'Campo de visión', 'Qué abarca cada focal y cuánto ocupa el sujeto en la foto.'],
  trazas: ['trazas', 'calc', 'Trazas de estrellas', 'Cuánto giran las estrellas, cuántas fotos apilar y dónde está la estrella polar.'],
  timelapse: ['tl', 'calc', 'Timelapse', 'Intervalo, número de fotos y rampa de exposición del día a la noche.'],
  planes: ['planes', 'mine', 'Mis planes', 'Tus salidas guardadas, con aviso en el calendario y vista en Google Earth.'],
  equipo: ['equipo', 'mine', 'Tu equipo', 'Cámaras y objetivos: definen el encuadre, la profundidad de campo y las exposiciones.'],
  lugares: ['equipo', 'mine', 'Lugares', 'Sitios desde los que planificas. Cielo, Calendario y el Visor RA usan el que elijas.'],
  sujetos: ['equipo', 'mine', 'Puntos de interés', 'Edificios, torres y cimas para alinear con la luna, el sol o la Vía Láctea, por cercanía a tu lugar.']};
const SUBS = {efem: [['efemerides', 'Día'], ['ra', 'Visor RA']], calc: [['pdc', 'Profundidad de campo'], ['exposicion', 'Exposición'], ['campo', 'Campo de visión'], ['timelapse', 'Timelapse'], ['trazas', 'Trazas y polar']], mine: [['planes', 'Planes'], ['equipo', 'Equipo'], ['lugares', 'Lugares'], ['sujetos', 'Puntos de interés']]};
const GEAR = ['luna', 'pdc', 'exposicion', 'campo', 'timelapse', 'trazas'];
let cur = 'luna';
let lastView = '';
function route() {
  const h = location.hash.slice(1), v = VIEWS[h] ? h : 'mapa';
  if (v === 'luna' && lastView === 'mapa') syncFromMap();
  cur = v; lastView = v;
  for (const a of document.querySelectorAll('#actbar a')) a.classList.toggle('on', a.getAttribute('href') === '#' + v);
  if (NAV[NAV.length - 1] !== v) NAV.push(v); if (NAV.length > 30) NAV.shift();
  document.body.classList.toggle('home', v === 'mapa');
  $('gear').hidden = true; $('gearChip').hidden = !GEAR.includes(v);
  prefs.lastSub = prefs.lastSub || {}; if (prefs.lastSub[VIEWS[v][1]] !== v) { prefs.lastSub[VIEWS[v][1]] = v; savePrefs(); }
  if (v !== 'ra' && RA.cam) raCamOff();
  const [sec, grp, t, s] = VIEWS[v];
  for (const el of document.querySelectorAll('.view')) el.hidden = el.id !== 'v-' + sec;
  $('subnav').innerHTML = (SUBS[grp] || []).map(([k, n]) => `<a href="#${k}" class="${k === v ? 'on' : ''}">${n}</a>`).join('');
  $('ttl').textContent = t; $('sub').textContent = s;
  if (v !== 'mapa') { $('layers').hidden = true; window.scrollTo(0, 0); }
  draw();
}
function draw() {
  try {
    ({luna: drawLuna, efemerides: drawEfem, calendario: drawCal, pdc: drawPdc, exposicion: drawExpo, campo: drawCampo, timelapse: drawTl, planes: drawPlanes, equipo: drawEquipo, mapa: drawMapa, mas: () => {}, wizard: drawWiz, buscar: drawBuscar, trazas: drawTrazas, lugares: drawEquipo, sujetos: drawEquipo, ra: drawRa})[cur]();
  } catch (e) { console.error(e); }
}
function refresh() { gearUI(); lunaUI(); efemUI(); draw(); }
function fitW(id, h) { const el = $(id), w = Math.round(el.clientWidth) || 1000; el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.style.height = h + 'px'; return w; }
let lastW = 0;
new ResizeObserver(() => { const w = document.querySelector('main').clientWidth; if (w !== lastW) { lastW = w; draw(); } }).observe(document.querySelector('main'));
function lab() { for (const c of document.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; } }
addEventListener('hashchange', route);
addEventListener('claude:export', e => e.detail.setRows('#tb', [...document.querySelectorAll('#tb tr')].map(r => { const c = r.children; return {Altura: c[0].textContent, Hora: c[1].textContent, Luz: c[2].textContent, Distancia: c[3].textContent, 'Luna/sujeto': c[4].textContent, 'Ubicación': c[5].textContent}; })));
const today = new Date().toLocaleDateString('sv-SE', {timeZone: 'Europe/Madrid'});
$('eFecha').value = today; $('hgFecha').value = today; $('poF').value = today; $('poH').value = '23:00';
try { const fm = A.SearchMoonPhase(180, new Date(), 40); if (fm) $('lFecha').value = fm.date.toLocaleDateString('sv-SE', {timeZone: 'Europe/Brussels'}); } catch (e) {}
$('ver').textContent = 'v' + VER; expoUI(); calUI(); $('hgIso').innerHTML = opts(ISOS.slice(0, 15), v => v, 1600); gearUI(); lunaUI(); efemUI();
try { if (!sessionStorage.getItem('pepS')) { sessionStorage.setItem('pepS', '1'); if (!/[?&]plan=/.test(location.search) && location.hash && location.hash !== '#mapa') history.replaceState(null, '', location.pathname + location.search + '#mapa'); } } catch (e) {}
route();
gpsStart();
startPlanParam();
}
