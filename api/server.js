// API Razas de Perros — Node.js puro (sin dependencias, no necesita npm install)
//
// Esta API guarda el catálogo de razas (CRUD) y, a su vez, CONSUME otra API:
// TheDogAPI (https://thedogapi.com), de donde saca las fotos y los datos de cada raza.
// La clave de TheDogAPI vive solo en el servidor (variable de entorno DOG_API_KEY),
// así nunca viaja al celular ni queda escrita en el código.
//
// Rutas propias:
//   GET    /api/salud                    -> estado del servidor
//   GET    /api/razas                    -> lista (filtros: ?buscar= &tamano= &hipoalergenico= &ordenar= &dir=asc|desc)
//   GET    /api/razas/estadisticas       -> resumen
//   GET    /api/razas/aleatoria          -> una raza al azar
//   GET    /api/razas/:id                -> una raza
//   POST   /api/razas                    -> crear (máximo 30 razas, una por cada raza del catálogo)
//   PUT    /api/razas/:id                -> editar
//   DELETE /api/razas/:id                -> eliminar
//   POST   /api/razas/reiniciar          -> restaurar datos originales
// Rutas que consultan TheDogAPI:
//   GET    /api/catalogo                 -> las 30 razas permitidas, con foto y datos de TheDogAPI
//   GET    /api/catalogo/:clave/fotos    -> más fotos de una raza (TheDogAPI /v1/images/search)
// Además sirve la app web desde /public (abre http://localhost:3000 en el navegador).

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data', 'razas.json');
const SEED_FILE = path.join(__dirname, 'data', 'semilla.json');
const PUBLIC_DIR = path.join(__dirname, 'public');
const VERSION = '2.0.0';
const TAMANOS = ['pequeño', 'mediano', 'grande', 'gigante'];
const CAMPOS_ORDEN = ['id', 'nombre', 'pesoKg', 'alturaCm', 'esperanzaVida', 'energia'];

// ---------- TheDogAPI ----------
const DOG_API = process.env.DOG_API_URL || 'https://api.thedogapi.com';
const DOG_API_KEY = process.env.DOG_API_KEY || '';

// Las 30 razas permitidas. dogApi = id de la raza en TheDogAPI.
// foto = foto elegida a mano cuando la de referencia de TheDogAPI no es buena.
const CATALOGO = [
  { clave: 'labrador', nombre: 'Labrador Retriever', dogApi: 149, alias: ['labrador'] },
  { clave: 'golden', nombre: 'Golden Retriever', dogApi: 121, alias: ['golden', 'retriever dorado', 'cobrador dorado'] },
  { clave: 'pastor_aleman', nombre: 'Pastor Alemán', dogApi: 115, alias: ['pastor aleman', 'german shepherd', 'ovejero aleman'] },
  { clave: 'bulldog_frances', nombre: 'Bulldog Francés', dogApi: 113, alias: ['bulldog frances', 'french bulldog', 'frenchie'] },
  { clave: 'bulldog_ingles', nombre: 'Bulldog Inglés', dogApi: 63, alias: ['bulldog ingles', 'english bulldog', 'bulldog'] },
  { clave: 'beagle', nombre: 'Beagle', dogApi: 31, alias: ['beagle'] },
  { clave: 'caniche', nombre: 'Caniche (Poodle)', dogApi: 195, alias: ['caniche', 'poodle', 'french poodle'] },
  { clave: 'chihuahua', nombre: 'Chihuahua', dogApi: 77, alias: ['chihuahua'] },
  { clave: 'husky', nombre: 'Husky Siberiano', dogApi: 226, alias: ['husky', 'siberian husky'], foto: 'https://cdn4.thedogapi.com/optimized/y8p3WCHoxH.jpg' },
  { clave: 'pug', nombre: 'Pug', dogApi: 201, alias: ['pug', 'carlino', 'doguillo'] },
  { clave: 'gran_danes', nombre: 'Gran Danés', dogApi: 124, alias: ['gran danes', 'great dane', 'dogo aleman'] },
  { clave: 'border_collie', nombre: 'Border Collie', dogApi: 50, alias: ['border collie', 'collie'], foto: 'https://cdn2.thedogapi.com/images/BPp0qBhbV.jpg' },
  { clave: 'shih_tzu', nombre: 'Shih Tzu', dogApi: 223, alias: ['shih tzu', 'shihtzu', 'shi tzu'] },
  { clave: 'doberman', nombre: 'Dóberman', dogApi: 94, alias: ['doberman', 'dobermann'] },
  { clave: 'rottweiler', nombre: 'Rottweiler', dogApi: 210, alias: ['rottweiler', 'rotweiler', 'rottweiller'] },
  { clave: 'dalmata', nombre: 'Dálmata', dogApi: 92, alias: ['dalmata', 'dalmatian'] },
  { clave: 'boxer', nombre: 'Bóxer', dogApi: 55, alias: ['boxer'] },
  { clave: 'salchicha', nombre: 'Salchicha', dogApi: 91, alias: ['salchicha', 'dachshund', 'teckel'] },
  { clave: 'yorkshire', nombre: 'Yorkshire Terrier', dogApi: 264, alias: ['yorkshire', 'yorkie'] },
  { clave: 'pomerania', nombre: 'Pomerania', dogApi: 193, alias: ['pomerania', 'pomeranian', 'pomerano', 'lulu'] },
  { clave: 'samoyedo', nombre: 'Samoyedo', dogApi: 214, alias: ['samoyedo', 'samoyed'] },
  { clave: 'schnauzer', nombre: 'Schnauzer', dogApi: 168, alias: ['schnauzer'] },
  { clave: 'cocker', nombre: 'Cocker Spaniel', dogApi: 86, alias: ['cocker', 'spaniel'], foto: 'https://cdn2.thedogapi.com/images/5TW4CCc9c.jpg' },
  { clave: 'san_bernardo', nombre: 'San Bernardo', dogApi: 212, alias: ['san bernardo', 'saint bernard'], foto: 'https://cdn2.thedogapi.com/images/1d4rlnsPt.jpg' },
  { clave: 'pitbull', nombre: 'Pitbull', dogApi: 15, alias: ['pitbull', 'pit bull', 'american pit bull'] },
  { clave: 'shiba', nombre: 'Shiba Inu', dogApi: 222, alias: ['shiba', 'shiba inu'], foto: 'https://cdn2.thedogapi.com/images/8A6xdRWNR.jpg' },
  { clave: 'corgi', nombre: 'Corgi', dogApi: 184, alias: ['corgi', 'pembroke', 'welsh corgi'] },
  { clave: 'maltes', nombre: 'Maltés', dogApi: 161, alias: ['maltes', 'maltese', 'bichon maltes'] },
  { clave: 'basset', nombre: 'Basset Hound', dogApi: 30, alias: ['basset', 'basset hound'] },
  { clave: 'criollo', nombre: 'Criollo', dogApi: 536, alias: ['criollo', 'mestizo', 'callejero', 'chandoso', 'zaguate'] },
];
const POR_CLAVE = new Map(CATALOGO.map(c => [c.clave, c]));
const MAXIMO = CATALOGO.length; // 30

// Llama a TheDogAPI con la clave en el encabezado x-api-key
async function dogApi(ruta) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 10000);
  try {
    const r = await fetch(DOG_API + ruta, { headers: DOG_API_KEY ? { 'x-api-key': DOG_API_KEY } : {}, signal: ctrl.signal });
    if (!r.ok) throw new Error(`TheDogAPI respondió ${r.status}`);
    return await r.json();
  } finally { clearTimeout(t); }
}

// "Male: 29-36; Female: 25-32" -> 32.5 (promedio entre el menor y el mayor)
function promedio(txt) {
  const nums = String(txt || '').match(/\d+(\.\d+)?/g);
  if (!nums) return null;
  const v = nums.map(Number);
  return Math.round(((Math.min(...v) + Math.max(...v)) / 2) * 10) / 10;
}

// Datos de las razas en TheDogAPI: se piden una sola vez (GET /v1/breeds) y se guardan en memoria
let infoRazas = null, pidiendo = null, ultimoFallo = 0;
function asegurarInfo() {
  if (infoRazas) return Promise.resolve(infoRazas);
  if (pidiendo) return pidiendo;
  if (Date.now() - ultimoFallo < 30000) return Promise.resolve(null);
  pidiendo = dogApi('/v1/breeds').then(lista => {
    infoRazas = new Map(lista.map(b => [Number(b.id), {
      nombreIngles: b.name,
      foto: (b.image && b.image.url) || (b.reference_image_id ? `https://cdn2.thedogapi.com/images/${b.reference_image_id}.jpg` : null),
      temperamento: b.temperament || '',
      pesoKg: promedio(b.weight && b.weight.metric),
      alturaCm: promedio(b.height && b.height.metric),
      esperanzaVida: promedio(b.life_span),
      grupo: b.breed_group || '',
    }]));
    return infoRazas;
  }).catch(e => { console.warn('No se pudo consultar TheDogAPI:', e.message); ultimoFallo = Date.now(); return null; })
    .finally(() => { pidiendo = null; });
  return pidiendo;
}
const fotoDe = clave => {
  const c = POR_CLAVE.get(clave);
  if (!c) return null;
  return c.foto || (infoRazas && infoRazas.get(c.dogApi) && infoRazas.get(c.dogApi).foto) || null;
};
// Cada raza se envía con su foto: la propia (imagenUrl) o la de TheDogAPI
const conFoto = r => ({ ...r, foto: r.imagenUrl || fotoDe(r.razaBase) });

// ---------- "Base de datos" en un archivo JSON ----------
let razas = [];

function cargar() {
  try {
    razas = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    reiniciar();
  }
  // Versiones anteriores guardaban la raza del catálogo en "dibujo"
  razas.forEach(r => { if (!r.razaBase && r.dibujo) r.razaBase = r.dibujo; delete r.dibujo; delete r.dogCeo; });
}
function guardar() {
  try { fs.writeFileSync(DATA_FILE, JSON.stringify(razas, null, 2)); }
  catch (e) { console.warn('No se pudo guardar el archivo:', e.message); }
}
function reiniciar() {
  razas = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
  guardar();
}
const siguienteId = () => razas.reduce((m, r) => Math.max(m, r.id), 0) + 1;

// ---------- Validación ----------
function validar(body, parcial = false) {
  const errores = [];
  const out = {};
  if (body.razaBase === undefined && body.dibujo !== undefined) body.razaBase = body.dibujo;   // compatibilidad
  const num = (k, min, max, entero = false) => {
    if (body[k] === undefined || body[k] === '') {
      if (!parcial) errores.push(`"${k}" es obligatorio`);
      return;
    }
    const n = Number(body[k]);
    if (!Number.isFinite(n) || n < min || n > max || (entero && !Number.isInteger(n))) {
      errores.push(`"${k}" debe ser un número${entero ? ' entero' : ''} entre ${min} y ${max}`);
    } else out[k] = n;
  };
  const txt = (k, max, oblig) => {
    if (body[k] === undefined) { if (oblig && !parcial) errores.push(`"${k}" es obligatorio`); return; }
    const s = String(body[k]).trim();
    if (oblig && !s) errores.push(`"${k}" no puede estar vacío`);
    else if (s.length > max) errores.push(`"${k}" admite máximo ${max} caracteres`);
    else out[k] = s;
  };

  txt('nombre', 50, true);
  txt('origen', 50, true);
  if (body.tamano !== undefined || !parcial) {
    if (!TAMANOS.includes(body.tamano)) errores.push(`"tamano" debe ser: ${TAMANOS.join(', ')}`);
    else out.tamano = body.tamano;
  }
  num('pesoKg', 0.5, 120);
  num('alturaCm', 10, 120);
  num('esperanzaVida', 1, 30);
  num('energia', 1, 5, true);
  if (body.hipoalergenico !== undefined) out.hipoalergenico = body.hipoalergenico === true || body.hipoalergenico === 'true';
  else if (!parcial) out.hipoalergenico = false;
  txt('temperamento', 120, false);
  txt('datoCurioso', 300, false);
  if (body.razaBase !== undefined || !parcial) {
    if (!POR_CLAVE.has(body.razaBase)) errores.push('"razaBase" debe ser una de las 30 razas del catálogo (GET /api/catalogo)');
    else {
      const usada = razas.find(r => r.razaBase === body.razaBase && r.id !== body.__id);
      if (usada) errores.push(`Esa raza ya está en el catálogo ("${usada.nombre}")`);
      else out.razaBase = body.razaBase;
    }
  }
  txt('imagenUrl', 400, false);
  if (out.imagenUrl && !/^https?:\/\//i.test(out.imagenUrl)) errores.push('"imagenUrl" debe empezar por http:// o https://');

  if (out.nombre) {
    const dup = razas.find(r => r.nombre.toLowerCase() === out.nombre.toLowerCase() && r.id !== body.__id);
    if (dup) errores.push(`Ya existe una raza llamada "${dup.nombre}"`);
  }
  return { errores, datos: out };
}

// ---------- Utilidades HTTP ----------
function enviar(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(data === undefined ? '' : JSON.stringify(data));
}
function leerBody(req) {
  return new Promise((ok, mal) => {
    let s = '';
    req.on('data', c => { s += c; if (s.length > 1e5) { mal(new Error('Cuerpo demasiado grande')); req.destroy(); } });
    req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { mal(new Error('JSON inválido')); } });
  });
}
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
function servirEstatico(req, res, pathname) {
  let file = path.normalize(path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname));
  if (!file.startsWith(PUBLIC_DIR)) return enviar(res, 403, { error: 'Prohibido' });
  fs.readFile(file, (err, buf) => {
    if (err) return enviar(res, 404, { error: 'No encontrado' });
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(buf);
  });
}

// ---------- Rutas ----------
async function manejar(req, res) {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname.replace(/\/+$/, '') || '/';
  const m = req.method;

  if (m === 'OPTIONS') return enviar(res, 204);

  if (p === '/api' || p === '/api/salud') {
    return enviar(res, 200, { ok: true, nombre: 'API Razas de Perros', version: VERSION, total: razas.length, maximo: MAXIMO, theDogApi: !!infoRazas, hora: new Date().toISOString() });
  }

  // --- Catálogo: las 30 razas permitidas, con foto y datos de TheDogAPI ---
  if (p === '/api/catalogo' && m === 'GET') {
    const info = await asegurarInfo();
    return enviar(res, 200, CATALOGO.map(c => {
      const d = info && info.get(c.dogApi);
      const usada = razas.find(r => r.razaBase === c.clave);
      return {
        clave: c.clave, nombre: c.nombre, alias: c.alias, theDogApiId: c.dogApi,
        foto: fotoDe(c.clave),
        datos: d ? { nombreIngles: d.nombreIngles, pesoKg: d.pesoKg, alturaCm: d.alturaCm, esperanzaVida: d.esperanzaVida, temperamento: d.temperamento, grupo: d.grupo } : null,
        usadaPor: usada ? { id: usada.id, nombre: usada.nombre } : null,
      };
    }));
  }
  const mFotos = p.match(/^\/api\/catalogo\/([a-z_]+)\/fotos$/);
  if (mFotos && m === 'GET') {
    const c = POR_CLAVE.get(mFotos[1]);
    if (!c) return enviar(res, 404, { error: 'Esa raza no está en el catálogo' });
    await asegurarInfo();
    let urls = [];
    try {
      const imgs = await dogApi(`/v1/images/search?breed_ids=${c.dogApi}&limit=10`);   // TheDogAPI
      urls = imgs.map(i => i.url);
    } catch (e) {
      return enviar(res, 502, { error: 'No se pudo consultar TheDogAPI', detalles: [e.message] });
    }
    const principal = fotoDe(c.clave);
    return enviar(res, 200, { clave: c.clave, fotos: [...new Set([principal, ...urls].filter(Boolean))] });
  }

  if (p === '/api/razas' && m === 'GET') {
    await asegurarInfo();
    const q = url.searchParams;
    let lista = [...razas];
    const buscar = (q.get('buscar') || '').toLowerCase().trim();
    if (buscar) lista = lista.filter(r => r.nombre.toLowerCase().includes(buscar) || r.origen.toLowerCase().includes(buscar));
    if (q.get('tamano')) lista = lista.filter(r => r.tamano === q.get('tamano'));
    if (q.get('hipoalergenico')) lista = lista.filter(r => String(r.hipoalergenico) === q.get('hipoalergenico'));
    const campo = CAMPOS_ORDEN.includes(q.get('ordenar')) ? q.get('ordenar') : 'nombre';
    const dir = q.get('dir') === 'desc' ? -1 : 1;
    lista.sort((a, b) => (typeof a[campo] === 'string' ? a[campo].localeCompare(b[campo], 'es') : a[campo] - b[campo]) * dir);
    return enviar(res, 200, lista.map(conFoto));
  }

  if (p === '/api/razas' && m === 'POST') {
    if (razas.length >= MAXIMO) return enviar(res, 409, { error: `El catálogo está completo: máximo ${MAXIMO} razas` });
    const body = await leerBody(req);
    const { errores, datos } = validar(body);
    if (errores.length) return enviar(res, 400, { error: 'Datos inválidos', detalles: errores });
    const nueva = { id: siguienteId(), ...datos, creadoEn: new Date().toISOString() };
    razas.push(nueva); guardar();
    return enviar(res, 201, conFoto(nueva));
  }

  if (p === '/api/razas/estadisticas' && m === 'GET') {
    const n = razas.length || 1;
    const porTamano = Object.fromEntries(TAMANOS.map(t => [t, razas.filter(r => r.tamano === t).length]));
    const max = k => razas.reduce((a, b) => (!a || b[k] > a[k] ? b : a), null);
    const min = k => razas.reduce((a, b) => (!a || b[k] < a[k] ? b : a), null);
    const pick = r => r && { id: r.id, nombre: r.nombre, valor: undefined };
    return enviar(res, 200, {
      total: razas.length,
      maximo: MAXIMO,
      porTamano,
      hipoalergenicas: razas.filter(r => r.hipoalergenico).length,
      promedioPesoKg: +(razas.reduce((s, r) => s + r.pesoKg, 0) / n).toFixed(1),
      promedioVida: +(razas.reduce((s, r) => s + r.esperanzaVida, 0) / n).toFixed(1),
      masPesada: max('pesoKg') && { ...pick(max('pesoKg')), valor: max('pesoKg').pesoKg },
      masLiviana: min('pesoKg') && { ...pick(min('pesoKg')), valor: min('pesoKg').pesoKg },
      masLongeva: max('esperanzaVida') && { ...pick(max('esperanzaVida')), valor: max('esperanzaVida').esperanzaVida },
    });
  }

  if (p === '/api/razas/aleatoria' && m === 'GET') {
    if (!razas.length) return enviar(res, 404, { error: 'No hay razas' });
    await asegurarInfo();
    return enviar(res, 200, conFoto(razas[Math.floor(Math.random() * razas.length)]));
  }

  if (p === '/api/razas/reiniciar' && m === 'POST') {
    reiniciar();
    return enviar(res, 200, { ok: true, total: razas.length });
  }

  const mId = p.match(/^\/api\/razas\/(\d+)$/);
  if (mId) {
    const id = Number(mId[1]);
    const i = razas.findIndex(r => r.id === id);
    if (i === -1) return enviar(res, 404, { error: `No existe la raza con id ${id}` });

    if (m === 'GET') { await asegurarInfo(); return enviar(res, 200, conFoto(razas[i])); }
    if (m === 'PUT') {
      const body = await leerBody(req);
      const { errores, datos } = validar({ ...body, __id: id }, true);
      if (errores.length) return enviar(res, 400, { error: 'Datos inválidos', detalles: errores });
      razas[i] = { ...razas[i], ...datos, id, editadoEn: new Date().toISOString() };
      guardar();
      return enviar(res, 200, conFoto(razas[i]));
    }
    if (m === 'DELETE') {
      const [borrada] = razas.splice(i, 1); guardar();
      return enviar(res, 200, { ok: true, eliminada: borrada });
    }
    return enviar(res, 405, { error: 'Método no permitido' });
  }

  if (p.startsWith('/api')) return enviar(res, 404, { error: 'Ruta no encontrada' });
  if (m === 'GET') return servirEstatico(req, res, p);
  return enviar(res, 405, { error: 'Método no permitido' });
}

cargar();
if (!DOG_API_KEY) console.warn('Aviso: falta la variable DOG_API_KEY; TheDogAPI puede limitar o negar las consultas.');
asegurarInfo();
http.createServer((req, res) => {
  manejar(req, res).catch(e => enviar(res, 400, { error: e.message }));
}).listen(PORT, () => console.log(`API Razas de Perros escuchando en http://localhost:${PORT}`));
