// API Razas de Perros — Node.js puro (sin dependencias, no necesita npm install)
// Rutas:
//   GET    /api/salud                  -> estado del servidor
//   GET    /api/razas                  -> lista (filtros: ?buscar= &tamano= &hipoalergenico= &ordenar= &dir=asc|desc)
//   GET    /api/razas/estadisticas     -> resumen
//   GET    /api/razas/aleatoria        -> una raza al azar
//   GET    /api/razas/:id              -> una raza
//   POST   /api/razas                  -> crear
//   PUT    /api/razas/:id              -> editar
//   DELETE /api/razas/:id              -> eliminar
//   POST   /api/razas/reiniciar        -> restaurar datos originales
// Además sirve la app web desde /public (abre http://localhost:3000 en el navegador).

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data', 'razas.json');
const SEED_FILE = path.join(__dirname, 'data', 'semilla.json');
const PUBLIC_DIR = path.join(__dirname, 'public');
const VERSION = '1.0.0';
const TAMANOS = ['pequeño', 'mediano', 'grande', 'gigante'];
const CAMPOS_ORDEN = ['id', 'nombre', 'pesoKg', 'alturaCm', 'esperanzaVida', 'energia'];

// ---------- "Base de datos" en un archivo JSON ----------
let razas = [];

function cargar() {
  try {
    razas = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    reiniciar();
  }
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
  txt('dogCeo', 40, false);
  txt('dibujo', 30, false);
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
    return enviar(res, 200, { ok: true, nombre: 'API Razas de Perros', version: VERSION, total: razas.length, hora: new Date().toISOString() });
  }

  if (p === '/api/razas' && m === 'GET') {
    const q = url.searchParams;
    let lista = [...razas];
    const buscar = (q.get('buscar') || '').toLowerCase().trim();
    if (buscar) lista = lista.filter(r => r.nombre.toLowerCase().includes(buscar) || r.origen.toLowerCase().includes(buscar));
    if (q.get('tamano')) lista = lista.filter(r => r.tamano === q.get('tamano'));
    if (q.get('hipoalergenico')) lista = lista.filter(r => String(r.hipoalergenico) === q.get('hipoalergenico'));
    const campo = CAMPOS_ORDEN.includes(q.get('ordenar')) ? q.get('ordenar') : 'nombre';
    const dir = q.get('dir') === 'desc' ? -1 : 1;
    lista.sort((a, b) => (typeof a[campo] === 'string' ? a[campo].localeCompare(b[campo], 'es') : a[campo] - b[campo]) * dir);
    return enviar(res, 200, lista);
  }

  if (p === '/api/razas' && m === 'POST') {
    const body = await leerBody(req);
    const { errores, datos } = validar(body);
    if (errores.length) return enviar(res, 400, { error: 'Datos inválidos', detalles: errores });
    const nueva = { id: siguienteId(), ...datos, creadoEn: new Date().toISOString() };
    razas.push(nueva); guardar();
    return enviar(res, 201, nueva);
  }

  if (p === '/api/razas/estadisticas' && m === 'GET') {
    const n = razas.length || 1;
    const porTamano = Object.fromEntries(TAMANOS.map(t => [t, razas.filter(r => r.tamano === t).length]));
    const max = k => razas.reduce((a, b) => (!a || b[k] > a[k] ? b : a), null);
    const min = k => razas.reduce((a, b) => (!a || b[k] < a[k] ? b : a), null);
    const pick = r => r && { id: r.id, nombre: r.nombre, valor: undefined };
    return enviar(res, 200, {
      total: razas.length,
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
    return enviar(res, 200, razas[Math.floor(Math.random() * razas.length)]);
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

    if (m === 'GET') return enviar(res, 200, razas[i]);
    if (m === 'PUT') {
      const body = await leerBody(req);
      const { errores, datos } = validar({ ...body, __id: id }, true);
      if (errores.length) return enviar(res, 400, { error: 'Datos inválidos', detalles: errores });
      razas[i] = { ...razas[i], ...datos, id, editadoEn: new Date().toISOString() };
      guardar();
      return enviar(res, 200, razas[i]);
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
http.createServer((req, res) => {
  manejar(req, res).catch(e => enviar(res, 400, { error: e.message }));
}).listen(PORT, () => console.log(`API Razas de Perros escuchando en http://localhost:${PORT}`));
