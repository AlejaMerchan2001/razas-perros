// =====================================================================
//  App Razas de Perros — consume nuestra API REST (GET, POST, PUT, DELETE).
//  Las fotos y los datos de cada raza vienen de TheDogAPI, a través de
//  nuestra API (que guarda la clave de TheDogAPI en el servidor).
// =====================================================================

// Cambia esta URL por la de TU API cuando la publiques en Render
const API_POR_DEFECTO = 'https://razas-perros.onrender.com';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const guardado = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};

// Si la página la sirve la propia API (navegador), se usa ese mismo servidor.
// Si corre dentro del APK (archivos locales), se usa API_POR_DEFECTO.
function baseInicial() {
  const g = guardado.get('apiUrl');
  if (g) return g;
  const enApk = location.hostname === 'appassets.androidplatform.net' || location.protocol === 'file:';
  return enApk ? API_POR_DEFECTO : location.origin;
}
let API = baseInicial();

const estado = { total: 0, maximo: 60, externa: null, catalogo: [], razas: [], buscar: '', tamano: '', ordenar: 'nombre', dir: 'asc', actual: null, editando: null };
const HUELLA = '<svg class="ph" viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="32" rx="10" ry="8"/><ellipse cx="11" cy="22" rx="4" ry="5"/><ellipse cx="19" cy="13" rx="4" ry="5.5"/><ellipse cx="29" cy="13" rx="4" ry="5.5"/><ellipse cx="37" cy="22" rx="4" ry="5"/></svg>';
const nivel = n => '<span class="niv">' + [1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('') + '</span>';

// ---------------- Cliente de la API ----------------
async function api(ruta, opciones = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), opciones.timeout || 15000);
  try {
    const r = await fetch(API.replace(/\/+$/, '') + ruta, {
      method: opciones.method || 'GET',
      headers: opciones.body ? { 'Content-Type': 'application/json' } : undefined,
      body: opciones.body ? JSON.stringify(opciones.body) : undefined,
      signal: ctrl.signal,
    });
    const data = r.status === 204 ? null : await r.json().catch(() => null);
    if (!r.ok) {
      const e = new Error((data && data.error) || `Error ${r.status}`);
      e.detalles = data && data.detalles;
      throw e;
    }
    return data;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('La API tardó demasiado en responder');
    if (e instanceof TypeError) throw new Error('No se pudo conectar con la API');
    throw e;
  } finally { clearTimeout(t); }
}

// ---------------- Cargar lista ----------------
async function cargar() {
  const q = new URLSearchParams({ ordenar: estado.ordenar, dir: estado.dir });
  if (estado.buscar) q.set('buscar', estado.buscar);
  if (estado.tamano) q.set('tamano', estado.tamano);
  estado.razas = await api('/api/razas?' + q);
  pintarLista();
  api('/api/salud').then(s => { estado.total = s.total; estado.maximo = s.maximo || 60; pintarCupo(); }).catch(() => {});
}
// Cuántas razas hay de las 60 permitidas
function pintarCupo() {
  $('#cupo').textContent = `API · ${estado.total} de ${estado.maximo} razas`;
}

function pintarLista() {
  const cont = $('#lista');
  if (!estado.razas.length) {
    cont.innerHTML = `<div class="vacio"><p>No hay razas que coincidan.<br>Prueba otro filtro o agrega una nueva.</p></div>`;
    return;
  }
  cont.innerHTML = estado.razas.map((r, i) => `
    <button class="tarjeta" data-id="${r.id}" style="animation-delay:${Math.min(i, 12) * 30}ms">
      <div class="foto">${HUELLA}${imgFoto(r.foto, r.nombre)}</div>
      <div class="info">
        <b>${esc(r.nombre)}</b>
        <div class="sub">${esc(r.origen)}</div>
        <span class="badge">${esc(r.tamano)}</span>
        <span class="energia" title="Energía ${r.energia}/5">${nivel(r.energia)}</span>
      </div>
    </button>`).join('');
}
// <img> que aparece suave al cargar y se quita si falla (queda la huella)
const imgFoto = (url, alt) => url ? `<img src="${esc(url)}" alt="${esc(alt)}" loading="lazy" onload="this.classList.add('ok')" onerror="this.remove()">` : '';

// ---------------- Catálogo de 60 razas (datos de TheDogAPI vía nuestra API) ----------------
const norm = t => ' ' + String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
const razaCat = clave => estado.catalogo.find(c => c.clave === clave);
async function cargarCatalogo() {
  try { estado.catalogo = await api('/api/catalogo'); } catch { /* sin catálogo la app sigue funcionando */ }
}
// Reconoce la raza por el nombre escrito ("golden", "pastor aleman", "criollo"...)
function detectarRaza(nombre) {
  const n = norm(nombre);
  let mejor = null, largo = 0;
  estado.catalogo.forEach(c => [c.nombre, ...(c.alias || [])].forEach(a => {
    const x = norm(a);
    if (n.includes(x) && x.length > largo) { mejor = c.clave; largo = x.length; }
  }));
  return mejor;
}
// Raza del catálogo de un registro (las razas nuevas fuera del catálogo traen theDogApiId o su propia foto)
const claveDe = r => (r && r.razaBase) || (r && (r.theDogApiId || r.imagenUrl) ? null : detectarRaza(r && r.nombre));

// Más fotos de una raza (nuestra API consulta TheDogAPI /v1/images/search):
//   del catálogo -> GET /api/catalogo/:clave/fotos · de TheDogAPI -> GET /api/dogapi/:id/fotos
const fotosCache = new Map();
function masFotos(r) {
  const k = claveDe(r);
  const ruta = k ? `/api/catalogo/${k}/fotos` : r.theDogApiId ? `/api/dogapi/${r.theDogApiId}/fotos` : null;
  if (!ruta) return Promise.resolve([]);
  if (!fotosCache.has(ruta)) {
    const p = api(ruta).then(d => d.fotos).catch(e => { fotosCache.delete(ruta); throw e; });
    fotosCache.set(ruta, p);
  }
  return fotosCache.get(ruta);
}

// ---------------- Detalle ----------------
function abrirDetalle(r) {
  estado.actual = r;
  $('#d-nombre').textContent = r.nombre;
  $('#d-origen').textContent = r.origen;
  $('#d-tam').textContent = r.tamano;
  const datos = [
    ['Peso promedio', `${r.pesoKg} kg`], ['Altura', `${r.alturaCm} cm`],
    ['Esperanza de vida', `${r.esperanzaVida} años`], ['Energía', `${r.energia} de 5`],
    ['Hipoalergénico', r.hipoalergenico ? 'Sí' : 'No'], ['Id en la API', '#' + r.id],
  ];
  $('#d-grid').innerHTML = datos.map(([k, v]) => `<div class="dato-n"><span class="k">${k}</span><b>${esc(v)}</b></div>`).join('');
  $('#d-temp').textContent = r.temperamento || '';
  $('#d-temp-c').hidden = !r.temperamento;
  $('#d-dato').textContent = r.datoCurioso || '';
  $('#d-dato-c').hidden = !r.datoCurioso;
  $('#d-otra').hidden = !(claveDe(r) || r.theDogApiId);
  estado.fotoN = 0;
  $('#d-foto').innerHTML = HUELLA + imgFoto(r.foto, r.nombre);
  abrir('#m-det');
}
async function otraFoto() {
  const r = estado.actual, b = $('#d-otra');
  b.disabled = true;
  try {
    const fotos = await masFotos(r);
    if (!fotos.length) return toast('No hay más fotos de esta raza', true);
    estado.fotoN = (estado.fotoN + 1) % fotos.length;
    const f = $('#d-foto');
    f.querySelectorAll('img').forEach(x => x.remove());
    f.insertAdjacentHTML('beforeend', imgFoto(fotos[estado.fotoN], r.nombre));
  } catch (e) { toast(e.message, true); } finally { b.disabled = false; }
}

// ---------------- Formulario (crear / editar) ----------------
const form = $('#form');
let tamForm = 'mediano', energiaForm = 3;

function pintarEnergia() {
  $('#f-energia').innerHTML = [1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" class="${n <= energiaForm ? 'on' : ''}" aria-label="Energía ${n}">${n}</button>`).join('');
}
function elegirTam(v) {
  tamForm = v;
  document.querySelectorAll('#f-tam button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
}
// Selector de raza: tira con las 60 razas del catálogo (foto de TheDogAPI). Al elegir una,
// se sugiere el nombre y se llenan peso, altura y años de vida con los datos de TheDogAPI.
// Si la raza no está en el catálogo, se busca en TheDogAPI (GET /api/dogapi/buscar).
let nombreAuto = '';
const propiaClave = () => estado.editando && claveDe(estado.editando);
const usadaPor = c => (c.usadaPor && c.clave !== propiaClave()) ? c.usadaPor.nombre : null;
function pintarSelector() {
  const actual = form.elements.razaBase.value;
  $('#sel-tira').innerHTML = estado.catalogo.length ? [...estado.catalogo]
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    .map(c => `<button type="button" class="sel-raza${c.clave === actual ? ' on' : ''}${usadaPor(c) ? ' usada' : ''}" data-k="${c.clave}">
        <span class="foto">${HUELLA}${imgFoto(c.foto, c.nombre)}</span><b>${esc(c.nombre)}</b>${usadaPor(c) ? '<em>Ya está</em>' : ''}</button>`).join('')
    : '<p class="sub" style="padding:12px">No se pudo cargar el catálogo de razas.</p>';
  pintarElegida();
}
function pintarElegida() {
  const c = razaCat(form.elements.razaBase.value), x = estado.externa;
  $('#sel-nombre').textContent = c ? c.nombre : x ? `Raza nueva · ${x.nombre}` : 'Elige la raza (opcional)';
  $('#sel-estado').textContent = c && usadaPor(c) ? `Ya está en el catálogo como "${usadaPor(c)}"`
    : c && c.datos ? `TheDogAPI: ${c.datos.nombreIngles} · grupo ${c.datos.grupo || '—'}`
    : x ? 'Foto y datos de TheDogAPI' : 'Toca una foto, o busca abajo · si no está, súbela tú';
  $('#selector').classList.toggle('usada', !!(c && usadaPor(c)));
  pintarFoto();
}
// ---- Foto propia: subida desde el celular (se comprime) o link de una imagen ----
function pintarFoto() {
  const c = razaCat(form.elements.razaBase.value), x = estado.externa, propia = estado.fotoPropia;
  const src = propia || (x && x.foto) || (c && c.foto) || (estado.editando && !estado.editando.imagenUrl && estado.editando.foto) || '';
  $('#f-prev').innerHTML = HUELLA + (src ? imgFoto(src, 'Foto de la raza') : '');
  $('#f-quitar').hidden = !propia;
  $('#f-foto-txt').textContent = propia ? 'Se guardará tu foto' : src ? 'Foto de TheDogAPI · puedes subir otra'
    : 'Si tu raza no aparece, sube una foto desde tu celular';
}
function comprimirFoto(archivo) {          // la reduce a máx. 640 px en JPEG para que viaje liviana a la API
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(archivo), img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      let lado = 640, calidad = 0.8, dato = '';
      do {
        const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        dato = cv.toDataURL('image/jpeg', calidad);
        lado -= 120; calidad -= 0.1;
      } while (dato.length > 380000 && lado > 200);
      ok(dato);
    };
    img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('No se pudo leer esa imagen')); };
    img.src = url;
  });
}
$('#f-arch').addEventListener('change', async e => {
  const a = e.target.files && e.target.files[0]; e.target.value = '';
  if (!a) return;
  try { estado.fotoPropia = await comprimirFoto(a); $('#f-link').value = ''; pintarFoto(); }
  catch (err) { mostrarError(err.message); }
});
$('#f-link').addEventListener('input', e => {
  const v = e.target.value.trim();
  if (/^https?:\/\/\S+$/i.test(v)) estado.fotoPropia = v;
  else if (!v && estado.fotoPropia && !estado.fotoPropia.startsWith('data:')) estado.fotoPropia = undefined;
  pintarFoto();
});
$('#f-quitar').addEventListener('click', () => {
  if (form.elements.imagenUrl.value === estado.fotoPropia) form.elements.imagenUrl.value = '';
  estado.fotoPropia = ''; $('#f-link').value = ''; pintarFoto();
});
function autollenar(datos) {          // peso, altura y años de vida con los datos de TheDogAPI
  if (datos) ['pesoKg', 'alturaCm', 'esperanzaVida'].forEach(k => {
    const campo = form.elements[k];
    if ((!campo.value || campo.dataset.auto === '1') && datos[k]) { campo.value = datos[k]; campo.dataset.auto = '1'; }
  });
}
function elegirRaza(clave, { centrar = true, autollenar: llenar = true, ponerNombre = true } = {}) {
  const c = razaCat(clave);
  if (!c) return;
  form.elements.razaBase.value = clave;
  form.elements.theDogApiId.value = ''; form.elements.imagenUrl.value = ''; estado.externa = null;
  document.querySelectorAll('.sel-raza').forEach(b => b.classList.toggle('on', b.dataset.k === clave));
  const b = document.querySelector(`.sel-raza[data-k="${clave}"]`);
  if (b && centrar) b.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  if (llenar) {
    const nombre = form.elements.nombre;
    if (ponerNombre && (!nombre.value.trim() || nombre.value === nombreAuto)) { nombre.value = c.nombre; nombreAuto = c.nombre; }   // nombre sugerido
    autollenar(c.datos);
  }
  pintarElegida();
}
function quitarSeleccion() {
  form.elements.razaBase.value = ''; form.elements.theDogApiId.value = ''; form.elements.imagenUrl.value = ''; estado.externa = null;
  document.querySelectorAll('.sel-raza').forEach(b => b.classList.remove('on'));
  pintarElegida();
}
// Raza que no está en el catálogo: se elige entre los resultados de TheDogAPI
function elegirExterna(x) {
  quitarSeleccion();
  form.elements.theDogApiId.value = x.id; form.elements.imagenUrl.value = x.foto || ''; estado.externa = x;
  document.querySelectorAll(`#sel-res .sel-raza[data-id="${x.id}"]`).forEach(b => b.classList.add('on'));
  autollenar(x.datos);
  pintarElegida();
}
let tBusca, resultados = [];
function buscarExterna(q) {
  clearTimeout(tBusca);
  q = String(q || '').trim();
  if (q.length < 3) { $('#sel-res').innerHTML = ''; return; }
  tBusca = setTimeout(async () => {
    $('#sel-res').innerHTML = '<p class="sub" style="padding:4px 2px">Buscando en TheDogAPI…</p>';
    try { resultados = await api('/api/dogapi/buscar?q=' + encodeURIComponent(q)); } catch { resultados = []; }
    const sel = form.elements.theDogApiId.value;
    $('#sel-res').innerHTML = resultados.length ? resultados.map(x => `<button type="button" class="sel-raza${String(x.id) === sel ? ' on' : ''}" data-id="${x.id}">
        <span class="foto">${HUELLA}${imgFoto(x.foto, x.nombre)}</span><b>${esc(x.nombre)}</b></button>`).join('')
      : '<p class="sub" style="padding:4px 2px">No está en TheDogAPI. Prueba con el nombre en inglés (ej: Greyhound), o llena los datos a mano y sube tu foto abajo.</p>';
  }, 400);
}
$('#sel-tira').addEventListener('click', e => {
  const b = e.target.closest('.sel-raza'); if (!b) return;
  if (b.classList.contains('on')) quitarSeleccion(); else elegirRaza(b.dataset.k);   // tocar otra vez la quita
});
$('#sel-res').addEventListener('click', e => {
  const b = e.target.closest('.sel-raza'); if (!b) return;
  const x = resultados.find(r => String(r.id) === b.dataset.id);
  if (b.classList.contains('on')) quitarSeleccion(); else if (x) elegirExterna(x);
});
$('#sel-q').addEventListener('input', e => buscarExterna(e.target.value));
form.elements.nombre.addEventListener('input', () => {   // escribir el nombre mueve el selector o busca en TheDogAPI
  nombreAuto = '';
  const nombre = form.elements.nombre.value;
  const k = detectarRaza(nombre);
  if (k) return elegirRaza(k, { ponerNombre: false });
  if (form.elements.razaBase.value && !estado.editando) quitarSeleccion();
  if (!estado.externa) { $('#sel-q').value = nombre; buscarExterna(nombre); }
});
['pesoKg', 'alturaCm', 'esperanzaVida'].forEach(k => form.elements[k].addEventListener('input', e => { e.target.dataset.auto = ''; }));

function abrirForm(r = null) {
  if (!r && estado.total >= estado.maximo) {
    return toast(`El catálogo ya tiene las ${estado.maximo} razas. Elimina una para agregar otra.`, true);
  }
  estado.editando = r;
  form.reset();
  form.querySelectorAll('.mal').forEach(i => i.classList.remove('mal'));
  $('#f-err').hidden = true;
  $('#f-tit').textContent = r ? 'Editar raza' : 'Nueva raza';
  $('#f-ok').textContent = r ? 'Guardar cambios' : 'Crear raza';
  if (r) {
    ['nombre', 'origen', 'pesoKg', 'alturaCm', 'esperanzaVida', 'temperamento', 'datoCurioso']
      .forEach(k => { form.elements[k].value = r[k] ?? ''; });
    form.elements.hipoalergenico.checked = !!r.hipoalergenico;
  }
  form.elements.razaBase.value = r ? (claveDe(r) || '') : '';   // reset() no limpia los campos ocultos
  form.elements.theDogApiId.value = (r && r.theDogApiId) || '';
  form.elements.imagenUrl.value = (r && r.imagenUrl) || '';
  estado.externa = r && !form.elements.razaBase.value && r.theDogApiId ? { id: r.theDogApiId, nombre: 'foto de TheDogAPI', foto: r.foto } : null;
  estado.fotoPropia = r && r.imagenUrl && !r.theDogApiId ? r.imagenUrl : undefined;   // foto subida o link propio
  $('#f-link').value = estado.fotoPropia && !estado.fotoPropia.startsWith('data:') ? estado.fotoPropia : '';
  $('#sel-q').value = ''; $('#sel-res').innerHTML = '';
  ['pesoKg', 'alturaCm', 'esperanzaVida'].forEach(k => { form.elements[k].dataset.auto = ''; });
  nombreAuto = '';
  pintarSelector();
  cargarCatalogo().then(() => {                          // catálogo al día: qué razas ya están usadas
    if ($('#m-form').hidden) return;
    pintarSelector();
    const k = form.elements.razaBase.value;
    if (k) elegirRaza(k, { autollenar: false });
    else $('#sel-tira').scrollLeft = 0;
  });
  elegirTam(r ? r.tamano : 'mediano');
  energiaForm = r ? r.energia : 3;
  pintarEnergia();
  cerrarTodo(false, true);
  abrir('#m-form');
}

form.addEventListener('submit', async ev => {
  ev.preventDefault();
  const req = ['nombre', 'origen', 'pesoKg', 'alturaCm', 'esperanzaVida'];
  let faltan = false;
  req.forEach(k => { const vacio = !form.elements[k].value.trim(); form.elements[k].classList.toggle('mal', vacio); if (vacio) faltan = true; });
  if (faltan) return mostrarError('Completa los campos marcados con *');

  const body = {
    nombre: form.elements.nombre.value.trim(),
    origen: form.elements.origen.value.trim(),
    tamano: tamForm,
    pesoKg: Number(form.elements.pesoKg.value),
    alturaCm: Number(form.elements.alturaCm.value),
    esperanzaVida: Number(form.elements.esperanzaVida.value),
    energia: energiaForm,
    hipoalergenico: form.elements.hipoalergenico.checked,
    temperamento: form.elements.temperamento.value.trim(),
    datoCurioso: form.elements.datoCurioso.value.trim(),
  };
  // Raza del catálogo (opcional). Si es una raza nueva, va su id de TheDogAPI y su foto.
  const k = form.elements.razaBase.value || (estado.externa ? '' : detectarRaza(body.nombre)) || '';
  const c = razaCat(k);
  if (c && usadaPor(c)) return mostrarError(`${c.nombre} ya está en el catálogo como "${usadaPor(c)}".`);
  body.razaBase = k;
  body.theDogApiId = k ? null : (Number(form.elements.theDogApiId.value) || null);
  body.imagenUrl = estado.fotoPropia || (k ? '' : form.elements.imagenUrl.value);   // la foto propia tiene prioridad
  const btn = $('#f-ok');
  btn.disabled = true;
  try {
    const ed = estado.editando;
    const r = ed
      ? await api(`/api/razas/${ed.id}`, { method: 'PUT', body })   // EDITAR
      : await api('/api/razas', { method: 'POST', body });          // CREAR
    cerrarTodo(false, true); // cierra el formulario y abre el detalle sin tocar el historial
    toast(ed ? 'Cambios guardados' : `"${r.nombre}" agregada`);
    await cargar();
    abrirDetalle(r);
  } catch (e) {
    mostrarError(e.message, e.detalles);
  } finally { btn.disabled = false; }
});
function mostrarError(msg, detalles) {
  const box = $('#f-err');
  box.innerHTML = esc(msg) + (detalles ? '<ul>' + detalles.map(d => `<li>${esc(d)}</li>`).join('') + '</ul>' : '');
  box.hidden = false;
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ---------------- Eliminar ----------------
async function eliminar(r) {
  const ok = await confirmar('¿Eliminar raza?', `Se borrará "${r.nombre}" de la API para todos los usuarios.`, 'Eliminar');
  if (!ok) return;
  try {
    await api(`/api/razas/${r.id}`, { method: 'DELETE' });                // ELIMINAR
    cerrarTodo();
    toast(`"${r.nombre}" eliminada`);
    await cargar();
  } catch (e) { toast(e.message, true); }
}

// ---------------- Estadísticas ----------------
async function abrirStats() {
  abrir('#m-stats');
  const b = $('#stats-b');
  b.innerHTML = '<div class="esq" style="height:180px"></div>';
  try {
    const s = await api('/api/razas/estadisticas');
    const max = Math.max(1, ...Object.values(s.porTamano));
    b.innerHTML = `
      <div class="grid">
        <div class="dato-n"><span class="k">Total de razas</span><b>${s.total} de ${s.maximo || 60}</b></div>
        <div class="dato-n"><span class="k">Hipoalergénicas</span><b>${s.hipoalergenicas}</b></div>
        <div class="dato-n"><span class="k">Peso promedio</span><b>${s.promedioPesoKg} kg</b></div>
        <div class="dato-n"><span class="k">Vida promedio</span><b>${s.promedioVida} años</b></div>
      </div>
      <div class="card" style="margin-top:12px"><span class="k">Por tamaño</span>
        ${Object.entries(s.porTamano).map(([t, n]) => `<div class="barra"><span style="text-transform:capitalize">${t}</span><span class="t"><i style="width:${(n / max) * 100}%"></i></span><b>${n}</b></div>`).join('')}
      </div>
      <div class="card" style="margin-top:12px"><span class="k">Récords</span>
        ${s.masPesada ? `<p>Más pesada: <b>${esc(s.masPesada.nombre)}</b> (${s.masPesada.valor} kg)</p>
        <p>Más liviana: <b>${esc(s.masLiviana.nombre)}</b> (${s.masLiviana.valor} kg)</p>
        <p>Más longeva: <b>${esc(s.masLongeva.nombre)}</b> (${s.masLongeva.valor} años)</p>` : '<p>Sin datos</p>'}
      </div>`;
  } catch (e) { b.innerHTML = `<div class="err">${esc(e.message)}</div>`; }
}

// ---------------- Menú ----------------
async function abrirMenu() {
  $('#o-url-s').textContent = API;
  abrir('#m-menu');
  const s = $('#salud');
  s.className = 'card salud';
  $('#salud-t').textContent = 'Comprobando servidor…';
  $('#salud-s').textContent = '';
  try {
    const t0 = performance.now();
    const d = await api('/api/salud');
    s.classList.add('ok');
    $('#salud-t').textContent = 'API en línea';
    $('#salud-s').textContent = `${d.nombre} v${d.version} · ${d.total} razas · ${Math.round(performance.now() - t0)} ms`;
  } catch (e) {
    s.classList.add('mal');
    $('#salud-t').textContent = 'Sin conexión';
    $('#salud-s').textContent = e.message;
  }
}
async function cambiarUrl() {
  const v = await confirmar('Dirección de la API', 'Escribe la URL base de la API (sin /api al final).', 'Guardar', API);
  if (!v) return;
  API = v.trim().replace(/\/+$/, '');
  guardado.set('apiUrl', API);
  cerrarTodo();
  iniciar();
}

// ---------------- Utilidades de interfaz ----------------
let abiertos = [];
// Cada ventana abierta deja una marca (#h) en el historial: así el botón
// "atrás" del celular (o del navegador) cierra la ventana en vez de salir.
function abrir(sel) {
  if (location.hash !== '#h') location.hash = 'h';
  $('#velo').hidden = false;
  $(sel).hidden = false;
  abiertos.push(sel);
}
function cerrarTodo(conVelo = true, desdeHistorial = false) {
  abiertos.forEach(s => { $(s).hidden = true; });
  abiertos = [];
  if (conVelo) {
    $('#velo').hidden = true;
    $('#m-conf').hidden = true;
    if (!desdeHistorial && location.hash === '#h') history.back();
  }
}
window.addEventListener('hashchange', () => { if (location.hash !== '#h') cerrarTodo(true, true); });
function confirmar(titulo, msg, si = 'Aceptar', valor = null) {
  return new Promise(ok => {
    $('#cf-t').textContent = titulo;
    $('#cf-m').textContent = msg;
    $('#cf-si').textContent = si;
    const inp = $('#cf-v');
    inp.hidden = valor === null;
    inp.value = valor || '';
    const m = $('#m-conf');
    m.hidden = false;
    const fin = res => { m.hidden = true; $('#cf-si').onclick = $('#cf-no').onclick = null; ok(res); };
    $('#cf-si').onclick = () => fin(valor === null ? true : inp.value);
    $('#cf-no').onclick = () => fin(false);
  });
}
let tToast;
function toast(msg, mal = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = mal ? 'mal' : '';
  t.hidden = false;
  clearTimeout(tToast);
  tToast = setTimeout(() => { t.hidden = true; }, 2600);
}

// ---------------- Eventos ----------------
$('#lista').addEventListener('click', e => {
  const c = e.target.closest('.tarjeta');
  if (!c) return;
  abrirDetalle(estado.razas.find(r => r.id === Number(c.dataset.id)));
});
let tBuscar;
$('#buscar').addEventListener('input', e => {
  clearTimeout(tBuscar);
  tBuscar = setTimeout(() => { estado.buscar = e.target.value.trim(); cargar().catch(er => toast(er.message, true)); }, 300);
});
$('#f-tamano').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  document.querySelectorAll('#f-tamano button').forEach(x => x.classList.toggle('on', x === b));
  estado.tamano = b.dataset.v;
  cargar().catch(er => toast(er.message, true));
});
$('#ordenar').addEventListener('change', e => { estado.ordenar = e.target.value; cargar().catch(er => toast(er.message, true)); });
$('#dir').addEventListener('click', e => {
  estado.dir = estado.dir === 'asc' ? 'desc' : 'asc';
  e.currentTarget.querySelector('span').textContent = estado.dir === 'asc' ? '↑ Asc' : '↓ Desc';
  cargar().catch(er => toast(er.message, true));
});
$('#b-azar').addEventListener('click', async () => {
  try { abrirDetalle(await api('/api/razas/aleatoria')); } catch (e) { toast(e.message, true); }
});
$('#fab').addEventListener('click', () => abrirForm());
$('#d-editar').addEventListener('click', () => abrirForm(estado.actual));
$('#d-borrar').addEventListener('click', () => eliminar(estado.actual));
$('#d-otra').addEventListener('click', otraFoto);
$('#f-tam').addEventListener('click', e => { const b = e.target.closest('button'); if (b) elegirTam(b.dataset.v); });
$('#f-energia').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { energiaForm = Number(b.dataset.n); pintarEnergia(); } });
$('#b-stats').addEventListener('click', abrirStats);
$('#b-menu').addEventListener('click', abrirMenu);
$('#o-recargar').addEventListener('click', async () => { cerrarTodo(); try { await cargar(); toast('Datos actualizados'); } catch (e) { toast(e.message, true); } });
$('#o-reiniciar').addEventListener('click', async () => {
  const ok = await confirmar('¿Restaurar datos?', 'Se perderán las razas creadas, editadas o eliminadas.', 'Restaurar');
  if (!ok) return;
  try { await api('/api/razas/reiniciar', { method: 'POST' }); cerrarTodo(); await cargar(); toast('Datos restaurados'); }
  catch (e) { toast(e.message, true); }
});
$('#o-url').addEventListener('click', cambiarUrl);
$('#sp-url').addEventListener('click', cambiarUrl);
$('#velo').addEventListener('click', () => cerrarTodo());
document.querySelectorAll('.x').forEach(b => b.addEventListener('click', () => cerrarTodo()));
document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarTodo(); });
$('#sp-re').addEventListener('click', iniciar);

// ---------------- Efecto 3D ----------------
// La tarjeta (o la foto del detalle) se inclina hacia donde está el dedo o el cursor,
// y la foto se desplaza un poco en sentido contrario para dar sensación de profundidad.
function inclinar(el, e, fuerza) {
  const r = el.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
  el.classList.add('tilt');
  if (el.classList.contains('tarjeta')) el.style.transform = `rotateY(${(x - 0.5) * fuerza}deg) rotateX(${(0.5 - y) * fuerza}deg) scale(1.03)`;
  el.style.setProperty('--px', `${(0.5 - x) * 7}%`);
  el.style.setProperty('--py', `${(0.5 - y) * 7}%`);
  el.style.setProperty('--bx', `${x * 100}%`);
  el.style.setProperty('--by', `${y * 100}%`);
}
function soltar(el) {
  if (!el) return;
  el.classList.remove('tilt');
  el.style.transform = '';
  ['--px', '--py'].forEach(p => el.style.removeProperty(p));
}
let inclinada = null;
const moverLista = e => {
  const c = e.target.closest('.tarjeta');
  if (inclinada && inclinada !== c) soltar(inclinada);
  inclinada = c;
  if (c) inclinar(c, e, 22);
};
['pointerdown', 'pointermove'].forEach(t => $('#lista').addEventListener(t, moverLista));
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => $('#lista').addEventListener(t, () => { soltar(inclinada); inclinada = null; }));

// ---------------- Inicio ----------------
async function iniciar() {
  const sp = $('#splash');
  sp.hidden = false;
  $('#sp-re').hidden = $('#sp-url').hidden = true;
  $('#sp-msg').textContent = 'Conectando con la API…';
  $('#lista').innerHTML = '<div class="esq"></div>'.repeat(6);
  // Render (plan gratis) "duerme" el servidor: la primera vez puede tardar ~50 s
  const aviso = setTimeout(() => { $('#sp-msg').textContent = 'Despertando el servidor… la primera conexión puede tardar hasta un minuto.'; }, 4000);
  try {
    await api('/api/salud', { timeout: 70000 });
    await cargarCatalogo();
    await cargar();
    sp.hidden = true;
  } catch (e) {
    $('#sp-msg').textContent = `${e.message}. Revisa tu internet o la dirección de la API (${API}).`;
    $('#sp-re').hidden = $('#sp-url').hidden = false;
  } finally { clearTimeout(aviso); }
}
iniciar();
