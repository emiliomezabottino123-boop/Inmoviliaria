/* =====================================================================
   Panel de administración — Puertas Abiertas Bienes Raíces
   ---------------------------------------------------------------------
   - Inicio de sesión con Supabase Auth (email + contraseña).
   - Alta, edición, ocultar/mostrar y baja de propiedades.
   - Subida de fotos: se achican en el navegador (máx. 1600 px, WebP)
     y se guardan en el bucket público "fotos".
   - Rol "gestor" (Plan 1): ve el control de cargas del mes.
   La seguridad real la dan las reglas de supabase/schema.sql (RLS):
   aunque alguien modifique este archivo, sin ser admin no puede escribir.
   ===================================================================== */
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

/* ---------- Configuración ---------- */
const PLAN1_INCLUIDAS = 5;          // propiedades incluidas por mes (Plan 1)
const PLAN1_PRECIO_EXTRA = 10000;   // Gs. por propiedad extra (Plan 1)
const FOTO_MAX_LADO = 1600;         // px
const FOTO_CALIDAD = 0.82;
const BUCKET = 'fotos';

const cfg = window.SUPABASE_CONFIG;
const sb = createClient(cfg.url, cfg.anonKey);

/* ---------- Utilidades ---------- */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const miles = (n) => Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const num = (s) => { const d = String(s ?? '').replace(/\D/g, ''); return d ? Number(d) : null; };
const TIPOS = { casa: 'Casa', terreno: 'Terreno', departamento: 'Departamento' };
const OPERACIONES = { venta: 'Venta', alquiler: 'Alquiler' };

function precioTexto(p) {
  if (!p.precio) return 'Consultar precio';
  return (p.moneda === 'USD' ? 'USD ' : 'Gs. ') + miles(p.precio) + (p.operacion === 'alquiler' ? ' / mes' : '');
}

function slug(texto) {
  const base = String(texto).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'propiedad';
  return base + '-' + Math.random().toString(36).slice(2, 6);
}

// Ruta interna de una foto del bucket a partir de su URL pública (null si no es nuestra)
function rutaEnBucket(url) {
  const marca = `/storage/v1/object/public/${BUCKET}/`;
  const i = String(url).indexOf(marca);
  return i === -1 ? null : decodeURIComponent(url.slice(i + marca.length));
}

// Fotos de ejemplo (rutas relativas): se muestran desde la raíz del sitio
const srcFoto = (url) => (/^https?:/.test(url) ? url : '/' + String(url).replace(/^\/+/, ''));

let toastTimer;
function toast(msg, error = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.toggle('is-error', error);
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, error ? 6000 : 3000);
}

function traducirError(err) {
  const m = (err && (err.message || err.error_description)) || String(err);
  if (/Invalid login credentials/i.test(m)) return 'Email o contraseña incorrectos.';
  if (/Email not confirmed/i.test(m)) return 'El email todavía no fue confirmado.';
  if (/row-level security|permission denied|not authorized/i.test(m)) return 'No tenés permisos para hacer esto.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'Sin conexión. Revisá internet y probá de nuevo.';
  if (/JWT expired/i.test(m)) return 'Tu sesión venció. Volvé a ingresar.';
  return 'Ocurrió un error: ' + m;
}

/* ---------- Estado ---------- */
let admin = null;       // { email, nombre, rol }
let propiedades = [];

/* ---------- Vistas ---------- */
function mostrarVista(id) {
  ['view-boot', 'view-login', 'view-denied', 'view-app'].forEach((v) => { $('#' + v).hidden = v !== id; });
}

async function iniciar() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return mostrarVista('view-login');

  const { data, error } = await sb.from('admins').select('email, nombre, rol').eq('user_id', session.user.id).maybeSingle();
  if (error || !data) {
    $('#denied-email').textContent = session.user.email;
    return mostrarVista('view-denied');
  }
  admin = data;
  $('#user-info').textContent = `${admin.nombre || admin.email} · ${admin.rol === 'gestor' ? 'Gestor (Plan 1)' : 'Inmobiliaria'}`;
  $('#st-billing').hidden = admin.rol !== 'gestor';
  $('#row-ejemplos').hidden = admin.rol !== 'gestor';
  mostrarVista('view-app');
  await Promise.all([cargarPropiedades(), cargarCotizacion()]);
}

sb.auth.onAuthStateChange((evento) => {
  if (evento === 'SIGNED_OUT') { admin = null; mostrarVista('view-login'); }
});

/* ---------- Login / logout ---------- */
$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('#login-btn');
  const errBox = $('#login-error');
  errBox.hidden = true;
  btn.disabled = true;
  btn.textContent = 'Ingresando…';
  const { error } = await sb.auth.signInWithPassword({
    email: $('#login-email').value.trim(),
    password: $('#login-pass').value
  });
  btn.disabled = false;
  btn.textContent = 'Ingresar';
  if (error) {
    errBox.textContent = traducirError(error);
    errBox.hidden = false;
    return;
  }
  $('#login-pass').value = '';
  mostrarVista('view-boot');
  iniciar();
});

$$('[data-logout]').forEach((b) => b.addEventListener('click', async () => {
  await sb.auth.signOut();
  mostrarVista('view-login');
}));

/* ---------- Datos ---------- */
async function cargarPropiedades() {
  const { data, error } = await sb.from('propiedades').select('*').order('created_at', { ascending: false });
  if (error) return toast(traducirError(error), true);
  propiedades = data;
  renderLista();
  renderStats();
  // Sugerencias de ciudades para el formulario
  const ciudades = [...new Set(['Pilar', 'San Ignacio', ...propiedades.map((p) => p.ciudad)])].sort((a, b) => a.localeCompare(b, 'es'));
  $('#ciudades').innerHTML = ciudades.map((c) => `<option value="${esc(c)}">`).join('');
}

async function cargarCotizacion() {
  const { data } = await sb.from('ajustes').select('valor').eq('clave', 'cotizacion_usd').maybeSingle();
  $('#cotizacion').value = data ? miles(data.valor) : '';
}

/* ---------- Resumen ---------- */
function renderStats() {
  const cerradas = (p) => p.estado === 'vendida' || p.estado === 'alquilada';
  $('#st-publicadas').textContent = propiedades.filter((p) => p.publicada && !cerradas(p)).length;
  $('#st-ocultas').textContent = propiedades.filter((p) => !p.publicada).length;
  $('#st-cerradas').textContent = propiedades.filter(cerradas).length;

  if (admin?.rol === 'gestor') {
    const ahora = new Date();
    const delMes = propiedades.filter((p) => {
      const d = new Date(p.created_at);
      return !p.ejemplo && d.getFullYear() === ahora.getFullYear() && d.getMonth() === ahora.getMonth();
    }).length;
    const extras = Math.max(0, delMes - PLAN1_INCLUIDAS);
    $('#st-mes').textContent = `${delMes} / ${PLAN1_INCLUIDAS}`;
    $('#st-mes-l').textContent = extras
      ? `Cargadas este mes · ${extras} extra = Gs. ${miles(extras * PLAN1_PRECIO_EXTRA)}`
      : 'Cargadas este mes (incluidas en el plan)';
    $('#st-billing').classList.toggle('is-over', extras > 0);
  }
}

/* ---------- Lista ---------- */
function renderLista() {
  const q = $('#buscar').value.trim().toLowerCase();
  const f = $('#filtro').value;
  const lista = propiedades.filter((p) => {
    if (q && !`${p.titulo} ${p.ciudad} ${p.zona || ''}`.toLowerCase().includes(q)) return false;
    if (f === 'publicadas' && !p.publicada) return false;
    if (f === 'ocultas' && p.publicada) return false;
    if (f === 'disponible' && p.estado !== 'disponible') return false;
    if (f === 'cerradas' && !['vendida', 'alquilada'].includes(p.estado)) return false;
    if (f === 'ejemplo' && !p.ejemplo) return false;
    return true;
  });

  $('#lista-vacia').hidden = lista.length > 0;
  $('#lista').innerHTML = lista.map((p) => `
    <li class="item ${p.publicada ? '' : 'is-hidden'}">
      ${p.fotos?.[0]
        ? `<img class="item__img" src="${esc(srcFoto(p.fotos[0]))}" alt="" loading="lazy">`
        : '<div class="item__img"></div>'}
      <div class="item__info">
        <p class="item__title">${esc(p.titulo)}</p>
        <p class="item__price">${esc(precioTexto(p))}</p>
        <p class="item__meta">${esc(TIPOS[p.tipo])} · ${esc(OPERACIONES[p.operacion])} · ${esc(p.ciudad)}${p.zona ? ', ' + esc(p.zona) : ''} · ${p.fotos?.length || 0} fotos</p>
        <div class="chips">
          ${p.publicada ? '<span class="chip chip--ok">Publicada</span>' : '<span class="chip chip--off">Oculta</span>'}
          ${p.estado !== 'disponible' ? `<span class="chip chip--estado">${esc(p.estado)}</span>` : ''}
          ${p.destacada ? '<span class="chip">Destacada</span>' : ''}
          ${p.ejemplo ? '<span class="chip chip--ejemplo">Ejemplo</span>' : ''}
        </div>
      </div>
      <div class="item__actions">
        <button type="button" class="btn btn--primary btn--sm" data-act="editar" data-id="${esc(p.id)}">Editar</button>
        <button type="button" class="btn btn--ghost btn--sm" data-act="visible" data-id="${esc(p.id)}">${p.publicada ? 'Ocultar' : 'Publicar'}</button>
        ${p.publicada ? `<a class="btn btn--ghost btn--sm" href="/#p=${encodeURIComponent(p.id)}" target="_blank" rel="noopener">Ver</a>` : ''}
        <button type="button" class="btn btn--danger-ghost btn--sm" data-act="borrar" data-id="${esc(p.id)}">Eliminar</button>
      </div>
    </li>`).join('');
}

$('#buscar').addEventListener('input', renderLista);
$('#filtro').addEventListener('change', renderLista);

$('#lista').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const p = propiedades.find((x) => x.id === btn.dataset.id);
  if (!p) return;

  if (btn.dataset.act === 'editar') abrirEditor(p);

  if (btn.dataset.act === 'visible') {
    btn.disabled = true;
    const { error } = await sb.from('propiedades').update({ publicada: !p.publicada }).eq('id', p.id);
    if (error) { btn.disabled = false; return toast(traducirError(error), true); }
    toast(p.publicada ? 'Propiedad ocultada de la web' : 'Propiedad publicada');
    cargarPropiedades();
  }

  if (btn.dataset.act === 'borrar') {
    if (!confirm(`¿Eliminar "${p.titulo}"?\n\nSe borra la propiedad y sus fotos. No se puede deshacer.\n(Si solo querés sacarla de la web, usá "Ocultar".)`)) return;
    btn.disabled = true;
    const { error } = await sb.from('propiedades').delete().eq('id', p.id);
    if (error) { btn.disabled = false; return toast(traducirError(error), true); }
    await borrarFotos(p.fotos);
    toast('Propiedad eliminada');
    cargarPropiedades();
  }
});

async function borrarFotos(urls = []) {
  const rutas = urls.map(rutaEnBucket).filter(Boolean);
  if (rutas.length) await sb.storage.from(BUCKET).remove(rutas);
}

/* ---------- Ajustes ---------- */
$('#cotizacion').addEventListener('blur', (e) => { const n = num(e.target.value); e.target.value = n ? miles(n) : ''; });
$('#form-cotizacion').addEventListener('submit', async (e) => {
  e.preventDefault();
  const n = num($('#cotizacion').value);
  if (!n || n < 1000) return toast('Ingresá una cotización válida (ej.: 7.500)', true);
  const { error } = await sb.from('ajustes').upsert({ clave: 'cotizacion_usd', valor: n });
  if (error) return toast(traducirError(error), true);
  toast('Cotización guardada');
});

$('#btn-borrar-ejemplos').addEventListener('click', async () => {
  const ejemplos = propiedades.filter((p) => p.ejemplo);
  if (!ejemplos.length) return toast('No hay propiedades de ejemplo');
  if (!confirm(`¿Eliminar las ${ejemplos.length} propiedades de ejemplo? No se puede deshacer.`)) return;
  const { error } = await sb.from('propiedades').delete().eq('ejemplo', true);
  if (error) return toast(traducirError(error), true);
  toast('Propiedades de ejemplo eliminadas');
  cargarPropiedades();
});

/* =====================================================================
   EDITOR
   ===================================================================== */
const editor = $('#editor');
const form = $('#form-prop');
let editando = null;   // propiedad original (null = nueva)
let fotos = [];        // [{ url } | { file, preview }]
let fotosQuitadas = [];
let guardando = false;

function campo(nombre) { return form.elements[nombre]; }

function abrirEditor(p = null) {
  editando = p;
  form.reset();
  $('#editor-error').hidden = true;
  $('#editor-progress').textContent = '';
  $('#editor-title').textContent = p ? 'Editar propiedad' : 'Nueva propiedad';

  const v = p || { operacion: 'venta', tipo: 'casa', moneda: 'Gs', estado: 'disponible', publicada: true };
  campo('titulo').value = v.titulo || '';
  campo('operacion').value = v.operacion;
  campo('tipo').value = v.tipo;
  campo('ciudad').value = v.ciudad || '';
  campo('zona').value = v.zona || '';
  campo('precio').value = v.precio ? miles(v.precio) : '';
  campo('moneda').value = v.moneda;
  campo('superficie').value = v.superficie ? miles(v.superficie) : '';
  campo('construida').value = v.construida ? miles(v.construida) : '';
  campo('habitaciones').value = v.habitaciones || '';
  campo('banos').value = v.banos || '';
  campo('descripcion').value = v.descripcion || '';
  campo('caracteristicas').value = (v.caracteristicas || []).join('\n');
  campo('estado').value = v.estado;
  campo('publicada').checked = v.publicada !== false;
  campo('destacada').checked = !!v.destacada;

  fotos = (v.fotos || []).map((url) => ({ url }));
  fotosQuitadas = [];
  renderFotos();
  actualizarSegunTipo();

  editor.showModal();
  document.body.classList.add('no-scroll');
  $('.editor__body').scrollTop = 0;
}

function cerrarEditor() {
  if (guardando) return;
  fotos.forEach((f) => f.preview && URL.revokeObjectURL(f.preview));
  editor.close();
}
editor.addEventListener('close', () => document.body.classList.remove('no-scroll'));
editor.addEventListener('cancel', (e) => { if (guardando) e.preventDefault(); });
$('#editor-close').addEventListener('click', cerrarEditor);
$('#editor-cancel').addEventListener('click', cerrarEditor);
$('#btn-nueva').addEventListener('click', () => abrirEditor());

// Terrenos: ocultar dormitorios, baños y m² construidos
function actualizarSegunTipo() {
  const terreno = campo('tipo').value === 'terreno';
  $$('[data-no-terreno]', form).forEach((el) => { el.hidden = terreno; });
  $('#precio-hint').textContent = campo('operacion').value === 'alquiler' ? '(por mes)' : '';
}
campo('tipo').addEventListener('change', actualizarSegunTipo);
campo('operacion').addEventListener('change', actualizarSegunTipo);

// Formatear números con puntos al salir del campo
['precio', 'superficie', 'construida'].forEach((n) => {
  campo(n).addEventListener('blur', (e) => { const v = num(e.target.value); e.target.value = v ? miles(v) : ''; });
});

/* ---------- Fotos ---------- */
function renderFotos() {
  $('#fotos').innerHTML = fotos.map((f, i) => `
    <li class="photo">
      <img src="${esc(f.preview || srcFoto(f.url))}" alt="Foto ${i + 1}">
      ${i === 0 ? '<span class="photo__badge">Portada</span>' : ''}
      ${f.file ? '<span class="photo__new">Nueva</span>' : ''}
      <div class="photo__bar">
        <button type="button" data-act="izq" data-i="${i}" aria-label="Mover foto ${i + 1} a la izquierda" ${i === 0 ? 'disabled' : ''}>◀</button>
        <button type="button" data-act="del" data-i="${i}" aria-label="Quitar foto ${i + 1}">✕</button>
        <button type="button" data-act="der" data-i="${i}" aria-label="Mover foto ${i + 1} a la derecha" ${i === fotos.length - 1 ? 'disabled' : ''}>▶</button>
      </div>
    </li>`).join('');
}

$('#fotos').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-act]');
  if (!b) return;
  const i = Number(b.dataset.i);
  if (b.dataset.act === 'del') {
    const [quitada] = fotos.splice(i, 1);
    if (quitada.url) fotosQuitadas.push(quitada.url);
    if (quitada.preview) URL.revokeObjectURL(quitada.preview);
  } else {
    const j = b.dataset.act === 'izq' ? i - 1 : i + 1;
    [fotos[i], fotos[j]] = [fotos[j], fotos[i]];
  }
  renderFotos();
});

$('#input-fotos').addEventListener('change', (e) => {
  [...e.target.files].forEach((file) => {
    if (!file.type.startsWith('image/')) return;
    fotos.push({ file, preview: URL.createObjectURL(file) });
  });
  e.target.value = '';
  renderFotos();
});

// Achica la foto en el navegador y la convierte a WebP (o JPEG si no hay soporte)
async function procesarFoto(file) {
  let fuente;
  try {
    fuente = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    fuente = await new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = URL.createObjectURL(file);
    });
  }
  const escala = Math.min(1, FOTO_MAX_LADO / Math.max(fuente.width, fuente.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(fuente.width * escala);
  canvas.height = Math.round(fuente.height * escala);
  canvas.getContext('2d').drawImage(fuente, 0, 0, canvas.width, canvas.height);
  const aBlob = (tipo, q) => new Promise((res) => canvas.toBlob(res, tipo, q));
  let blob = await aBlob('image/webp', FOTO_CALIDAD);
  if (!blob || blob.type !== 'image/webp') blob = await aBlob('image/jpeg', 0.85);
  return blob;
}

async function subirFoto(file, propId) {
  const blob = await procesarFoto(file);
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  const ruta = `${propId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const { error } = await sb.storage.from(BUCKET).upload(ruta, blob, { contentType: blob.type, cacheControl: '31536000' });
  if (error) throw error;
  return sb.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;
}

/* ---------- Guardar ---------- */
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (guardando) return;
  const errBox = $('#editor-error');
  errBox.hidden = true;

  const titulo = campo('titulo').value.trim();
  const ciudad = campo('ciudad').value.trim();
  if (!titulo || !ciudad) {
    errBox.textContent = 'Completá al menos el título y la ciudad.';
    errBox.hidden = false;
    (titulo ? campo('ciudad') : campo('titulo')).focus();
    return;
  }

  const terreno = campo('tipo').value === 'terreno';
  const id = editando ? editando.id : slug(titulo);
  const datos = {
    id,
    titulo,
    operacion: campo('operacion').value,
    tipo: campo('tipo').value,
    ciudad,
    zona: campo('zona').value.trim() || null,
    precio: num(campo('precio').value),
    moneda: campo('moneda').value,
    superficie: num(campo('superficie').value) || 0,
    construida: terreno ? 0 : num(campo('construida').value) || 0,
    habitaciones: terreno ? 0 : num(campo('habitaciones').value) || 0,
    banos: terreno ? 0 : num(campo('banos').value) || 0,
    descripcion: campo('descripcion').value.trim() || null,
    caracteristicas: campo('caracteristicas').value.split('\n').map((s) => s.trim()).filter(Boolean),
    estado: campo('estado').value,
    publicada: campo('publicada').checked,
    destacada: campo('destacada').checked
  };

  guardando = true;
  const btn = $('#editor-save');
  btn.disabled = true;
  const progreso = $('#editor-progress');
  const subidas = [];

  try {
    // 1) Subir fotos nuevas, manteniendo el orden elegido
    const nuevas = fotos.filter((f) => f.file).length;
    let n = 0;
    const urls = [];
    for (const f of fotos) {
      if (f.file) {
        n++;
        progreso.textContent = `Subiendo foto ${n} de ${nuevas}…`;
        const url = await subirFoto(f.file, id);
        subidas.push(url);
        urls.push(url);
      } else {
        urls.push(f.url);
      }
    }
    datos.fotos = urls;

    // 2) Guardar la propiedad
    progreso.textContent = 'Guardando…';
    const { error } = editando
      ? await sb.from('propiedades').update(datos).eq('id', id)
      : await sb.from('propiedades').insert(datos);
    if (error) throw error;

    // 3) Borrar del almacenamiento las fotos que se quitaron
    await borrarFotos(fotosQuitadas);

    fotos.forEach((f) => f.preview && URL.revokeObjectURL(f.preview));
    guardando = false;
    editor.close();
    toast(editando ? 'Cambios guardados' : 'Propiedad creada');
    cargarPropiedades();
  } catch (err) {
    // Si falló, limpiar las fotos que alcanzaron a subirse
    await borrarFotos(subidas).catch(() => {});
    errBox.textContent = traducirError(err);
    errBox.hidden = false;
  } finally {
    guardando = false;
    btn.disabled = false;
    progreso.textContent = '';
  }
});

/* ---------- Arranque ---------- */
iniciar().catch((err) => {
  console.error(err);
  mostrarVista('view-login');
  toast(traducirError(err), true);
});
