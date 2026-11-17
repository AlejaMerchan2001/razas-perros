// =====================================================================
//  App Razas de Perros — consume la API REST (GET, POST, PUT, DELETE)
// =====================================================================

// 👉 Cambia esta URL por la de TU API cuando la publiques en Render
const API_POR_DEFECTO = 'https://api-razas-perros.onrender.com';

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

const estado = { razas: [], buscar: '', tamano: '', ordenar: 'nombre', dir: 'asc', actual: null, editando: null };
const fotos = new Map(); // id -> url de imagen ya resuelta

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
}

function pintarLista() {
  const cont = $('#lista');
  if (!estado.razas.length) {
    cont.innerHTML = `<div class="vacio"><div class="e">🦴</div><p>No hay razas que coincidan.<br>Prueba otro filtro o agrega una nueva.</p></div>`;
    return;
  }
  cont.innerHTML = estado.razas.map((r, i) => `
    <button class="tarjeta" data-id="${r.id}" style="animation-delay:${Math.min(i, 12) * 30}ms">
      <div class="foto">${Perros.svg(r)}</div>
      <div class="info">
        <b>${esc(r.nombre)}</b>
        <div class="sub">${esc(r.origen)}</div>
        <span class="badge">${esc(r.tamano)}</span>
        <span class="energia" title="Energía ${r.energia}/5">${'🐾'.repeat(r.energia)}</span>
      </div>
    </button>`).join('');
}

// Fotos reales (opcional): usa imagenUrl si existe; si no, pide una foto a la API pública dog.ceo
const dogCeoDe = r => r.dogCeo || (Perros.RAZAS[Perros.claveDe(r)] || {}).dogCeo || '';
async function urlFoto(r, nueva = false) {
  if (r.imagenUrl) return r.imagenUrl;
  const slug = dogCeoDe(r);
  if (!slug) return null;
  if (fotos.has(r.id) && !nueva) return fotos.get(r.id);
  try {
    const res = await fetch(`https://dog.ceo/api/breed/${slug}/images/random`);
    const d = await res.json();
    if (d.status === 'success') { fotos.set(r.id, d.message); return d.message; }
  } catch {}
  return null;
}
async function ponerFoto(r, caja, nueva = false) {
  if (!caja) return;
  const url = await urlFoto(r, nueva);
  if (!url) { toast('No se encontró foto para esta raza', true); return; }
  caja.querySelector('img')?.remove();
  const img = new Image();
  img.alt = r.nombre;
  img.onload = () => img.classList.add('ok');
  img.onerror = () => img.remove();
  img.src = url;
  caja.appendChild(img);
}

// ---------------- Detalle ----------------
function abrirDetalle(r) {
  estado.actual = r;
  $('#d-nombre').textContent = r.nombre;
  $('#d-origen').textContent = '📍 ' + r.origen;
  $('#d-tam').textContent = r.tamano;
  const datos = [
    ['Peso promedio', `${r.pesoKg} kg`], ['Altura', `${r.alturaCm} cm`],
    ['Esperanza de vida', `${r.esperanzaVida} años`], ['Energía', '🐾'.repeat(r.energia) + ` ${r.energia}/5`],
    ['Hipoalergénico', r.hipoalergenico ? '✅ Sí' : '❌ No'], ['Id en la API', '#' + r.id],
  ];
  $('#d-grid').innerHTML = datos.map(([k, v]) => `<div class="dato-n"><span class="k">${k}</span><b>${esc(v)}</b></div>`).join('');
  $('#d-temp').textContent = r.temperamento || '';
  $('#d-temp-c').hidden = !r.temperamento;
  $('#d-dato').textContent = r.datoCurioso || '';
  $('#d-dato-c').hidden = !r.datoCurioso;
  $('#d-fotos').hidden = !(r.imagenUrl || dogCeoDe(r));
  $('#d-otra').hidden = true;
  $('#d-real').textContent = '📷 Ver foto real';
  $('#d-foto').innerHTML = Perros.svg(r);
  abrir('#m-det');
}

// ---------------- Formulario (crear / editar) ----------------
const form = $('#form');
let tamForm = 'mediano', energiaForm = 3;

function pintarEnergia() {
  $('#f-energia').innerHTML = [1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" class="${n <= energiaForm ? 'on' : ''}" aria-label="Energía ${n}">🐾</button>`).join('');
}
function elegirTam(v) {
  tamForm = v;
  document.querySelectorAll('#f-tam button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
}
// Lista de dibujos disponibles y vista previa en vivo
$('#f-dibujo').innerHTML += Object.entries(Perros.RAZAS)
  .sort((a, b) => a[1].n.localeCompare(b[1].n, 'es'))
  .map(([k, v]) => `<option value="${k}">${esc(v.n)}</option>`).join('');
function claveForm() {
  return form.elements.dibujo.value || Perros.detectarRaza(form.elements.nombre.value);
}
function previa() {
  const nombre = form.elements.nombre.value.trim();
  const k = claveForm();
  $('#f-dib').innerHTML = k ? Perros.svgClave(k) : Perros.svg({ nombre: nombre || '?' });
  $('#f-dib-t').textContent = k ? `🐶 Se parece a: ${Perros.RAZAS[k].n}` : (nombre ? 'Raza no reconocida' : 'Escribe el nombre de la raza');
  $('#f-dib-s').textContent = k
    ? (form.elements.dibujo.value ? 'Elegido a mano' : 'Detectado por el nombre ✓')
    : (nombre ? 'Se usará un perro genérico; puedes elegir un dibujo abajo' : 'El dibujo se elige solo según el nombre');
}
form.elements.nombre.addEventListener('input', previa);
form.elements.dibujo.addEventListener('change', previa);

function abrirForm(r = null) {
  estado.editando = r;
  form.reset();
  form.querySelectorAll('.mal').forEach(i => i.classList.remove('mal'));
  $('#f-err').hidden = true;
  $('#f-tit').textContent = r ? 'Editar raza' : 'Nueva raza';
  $('#f-ok').textContent = r ? 'Guardar cambios' : 'Crear raza';
  if (r) {
    ['nombre', 'origen', 'pesoKg', 'alturaCm', 'esperanzaVida', 'temperamento', 'datoCurioso', 'imagenUrl']
      .forEach(k => { form.elements[k].value = r[k] ?? ''; });
    form.elements.hipoalergenico.checked = !!r.hipoalergenico;
    form.elements.dibujo.value = r.dibujo && Perros.RAZAS[r.dibujo] && r.dibujo !== Perros.detectarRaza(r.nombre) ? r.dibujo : '';
  }
  previa();
  elegirTam(r ? r.tamano : 'mediano');
  energiaForm = r ? r.energia : 3;
  pintarEnergia();
  cerrarTodo(false, true);
  abrir('#m-form');
  if (!r) setTimeout(() => form.elements.nombre.focus(), 300);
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
    imagenUrl: form.elements.imagenUrl.value.trim(),
  };
  const k = claveForm();
  body.dibujo = k || '';
  body.dogCeo = k ? Perros.RAZAS[k].dogCeo : '';
  const btn = $('#f-ok');
  btn.disabled = true;
  try {
    const ed = estado.editando;
    const r = ed
      ? await api(`/api/razas/${ed.id}`, { method: 'PUT', body })   // EDITAR
      : await api('/api/razas', { method: 'POST', body });          // CREAR
    fotos.delete(r.id);
    cerrarTodo(false, true); // cierra el formulario y abre el detalle sin tocar el historial
    toast(ed ? 'Cambios guardados ✅' : `"${r.nombre}" agregada 🐶`);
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
        <div class="dato-n"><span class="k">Total de razas</span><b>${s.total}</b></div>
        <div class="dato-n"><span class="k">Hipoalergénicas</span><b>${s.hipoalergenicas}</b></div>
        <div class="dato-n"><span class="k">Peso promedio</span><b>${s.promedioPesoKg} kg</b></div>
        <div class="dato-n"><span class="k">Vida promedio</span><b>${s.promedioVida} años</b></div>
      </div>
      <div class="card" style="margin-top:12px"><span class="k">Por tamaño</span>
        ${Object.entries(s.porTamano).map(([t, n]) => `<div class="barra"><span style="text-transform:capitalize">${t}</span><span class="t"><i style="width:${(n / max) * 100}%"></i></span><b>${n}</b></div>`).join('')}
      </div>
      <div class="card" style="margin-top:12px"><span class="k">Récords</span>
        ${s.masPesada ? `<p>🏋️ Más pesada: <b>${esc(s.masPesada.nombre)}</b> (${s.masPesada.valor} kg)</p>
        <p>🪶 Más liviana: <b>${esc(s.masLiviana.nombre)}</b> (${s.masLiviana.valor} kg)</p>
        <p>⏳ Más longeva: <b>${esc(s.masLongeva.nombre)}</b> (${s.masLongeva.valor} años)</p>` : '<p>Sin datos</p>'}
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
  if (c) abrirDetalle(estado.razas.find(r => r.id === Number(c.dataset.id)));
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
$('#d-real').addEventListener('click', () => {
  const f = $('#d-foto'), r = estado.actual;
  if (f.querySelector('img')) {             // volver al dibujo
    f.querySelector('img').remove();
    $('#d-real').textContent = '📷 Ver foto real';
    $('#d-otra').hidden = true;
  } else {
    ponerFoto(r, f);
    $('#d-real').textContent = '🎨 Ver dibujo';
    $('#d-otra').hidden = !!r.imagenUrl;
  }
});
$('#d-otra').addEventListener('click', () => ponerFoto(estado.actual, $('#d-foto'), true));
$('#f-tam').addEventListener('click', e => { const b = e.target.closest('button'); if (b) elegirTam(b.dataset.v); });
$('#f-energia').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { energiaForm = Number(b.dataset.n); pintarEnergia(); } });
$('#b-stats').addEventListener('click', abrirStats);
$('#b-menu').addEventListener('click', abrirMenu);
$('#o-recargar').addEventListener('click', async () => { cerrarTodo(); try { await cargar(); toast('Datos actualizados'); } catch (e) { toast(e.message, true); } });
$('#o-reiniciar').addEventListener('click', async () => {
  const ok = await confirmar('¿Restaurar datos?', 'Se perderán las razas creadas, editadas o eliminadas.', 'Restaurar');
  if (!ok) return;
  try { await api('/api/razas/reiniciar', { method: 'POST' }); fotos.clear(); cerrarTodo(); await cargar(); toast('Datos restaurados'); }
  catch (e) { toast(e.message, true); }
});
$('#o-url').addEventListener('click', cambiarUrl);
$('#sp-url').addEventListener('click', cambiarUrl);
$('#velo').addEventListener('click', () => cerrarTodo());
document.querySelectorAll('.x').forEach(b => b.addEventListener('click', () => cerrarTodo()));
document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarTodo(); });
$('#sp-re').addEventListener('click', iniciar);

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
    await cargar();
    sp.hidden = true;
  } catch (e) {
    $('#sp-msg').textContent = `${e.message}. Revisa tu internet o la dirección de la API (${API}).`;
    $('#sp-re').hidden = $('#sp-url').hidden = false;
  } finally { clearTimeout(aviso); }
}
iniciar();
