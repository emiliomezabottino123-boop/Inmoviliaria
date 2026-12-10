/* =====================================================================
   Puertas Abiertas Bienes Raíces — Lógica del sitio
   ---------------------------------------------------------------------
   No hace falta tocar este archivo para cargar propiedades: se editan
   desde el panel /admin (se guardan en Supabase). Aquí está:
     1. Configuración y utilidades
     2. Enlaces de WhatsApp
     3. Menú (hamburguesa, header, enlace activo)
     4. Filtros y grilla de propiedades
     5. Modal de detalle con galería
     6. Animaciones al hacer scroll
   ===================================================================== */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  /* ---------------------------------------------------------------
     1. CONFIGURACIÓN Y UTILIDADES
     --------------------------------------------------------------- */
  var CONFIG = {
    whatsapp: '595975122936',  // número sin "+" ni espacios
    mensajeGeneral: 'Hola, vi su página web y quisiera hacer una consulta.'
  };

  var TIPOS = { casa: 'Casa', terreno: 'Terreno', departamento: 'Departamento' };
  var OPERACIONES = { venta: 'Venta', alquiler: 'Alquiler' };
  var COTIZACION = 7500;   // se reemplaza por la cotización guardada en el panel admin

  // Propiedades publicadas: se cargan desde la base de datos (ver cargarDatos)
  var propiedades = [];

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  // Evita que texto cargado en el panel se interprete como HTML
  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // 650000000 -> "650.000.000"
  function miles(n) {
    return Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  // Texto del precio: "Gs. 650.000.000" / "USD 18.000" (+ "/ mes" en alquileres)
  function precioHTML(p) {
    if (!p.precio) return 'Consultar precio';
    var moneda = p.moneda === 'USD' ? 'USD' : 'Gs.';
    var sufijo = p.operacion === 'alquiler' ? ' <small>/ mes</small>' : '';
    return moneda + ' ' + miles(p.precio) + sufijo;
  }
  function precioTexto(p) {
    return precioHTML(p).replace(/<[^>]+>/g, '');
  }

  // Precio convertido a guaraníes (para comparar en el filtro)
  function precioEnGs(p) {
    var n = Number(p.precio) || 0;
    return p.moneda === 'USD' ? n * COTIZACION : n;
  }

  function soloNumeros(str) {
    var d = String(str || '').replace(/\D/g, '');
    return d ? Number(d) : null;
  }

  function normalizar(str) {
    return String(str || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  }

  function icono(id) {
    return '<svg class="icon" aria-hidden="true"><use href="#i-' + id + '"/></svg>';
  }

  /* ---------------------------------------------------------------
     2. ENLACES DE WHATSAPP
     --------------------------------------------------------------- */
  function waLink(mensaje) {
    return 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(mensaje || CONFIG.mensajeGeneral);
  }

  function waMensajePropiedad(p) {
    return 'Hola, me interesa la propiedad "' + p.titulo + '" (' + precioTexto(p) + ', ' + p.ciudad +
      ') que vi en su página web. ¿Me pueden dar más información? Ref: ' + p.id;
  }

  // Todos los botones con data-wa reciben el mensaje prellenado
  $$('[data-wa]').forEach(function (a) {
    a.href = waLink(a.getAttribute('data-wa-msg'));
  });

  /* ---------------------------------------------------------------
     3. MENÚ Y HEADER
     --------------------------------------------------------------- */
  var header = $('#header');
  var nav = $('#nav');
  var toggle = $('#nav-toggle');

  function cerrarMenu() {
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menú');
    document.body.classList.remove('no-scroll');
  }

  toggle.addEventListener('click', function () {
    var abierto = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(abierto));
    toggle.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
    document.body.classList.toggle('no-scroll', abierto);
  });

  // Cerrar al elegir una opción, al presionar Escape o al agrandar la pantalla
  $$('.nav a', nav).forEach(function (a) { a.addEventListener('click', cerrarMenu); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { cerrarMenu(); toggle.focus(); }
  });
  window.matchMedia('(min-width: 960px)').addEventListener('change', function (mq) {
    if (mq.matches) cerrarMenu();
  });

  // Sombra en el header al hacer scroll
  function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 10); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Marca en el menú la sección que se está viendo
  if ('IntersectionObserver' in window) {
    var links = $$('.nav__link');
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (l) {
          var activo = l.getAttribute('href') === '#' + entry.target.id;
          l.classList.toggle('is-active', activo);
          if (activo) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (s) { spy.observe(s); });
  }

  $('#year').textContent = new Date().getFullYear();

  /* ---------------------------------------------------------------
     4. FILTROS Y GRILLA DE PROPIEDADES
     --------------------------------------------------------------- */
  var grid = $('#grid');
  var empty = $('#empty');
  var count = $('#results-count');
  var filtros = $('#filters');
  var fCiudad = $('#f-ciudad');
  var fTipo = $('#f-tipo');
  var fOperacion = $('#f-operacion');
  var fMoneda = $('#f-moneda');
  var fMin = $('#f-min');
  var fMax = $('#f-max');

  /* Trae las propiedades publicadas y la cotización desde Supabase
     (API REST pública; la seguridad la dan las reglas de la base de datos). */
  function cargarDatos() {
    var cfg = window.SUPABASE_CONFIG || {};
    var headers = { apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey };
    var base = cfg.url + '/rest/v1/';
    return Promise.all([
      fetch(base + 'propiedades?select=*&publicada=eq.true&order=created_at.desc', { headers: headers }),
      fetch(base + 'ajustes?select=valor&clave=eq.cotizacion_usd', { headers: headers })
    ]).then(function (res) {
      if (!res[0].ok) throw new Error('HTTP ' + res[0].status);
      return Promise.all([res[0].json(), res[1].ok ? res[1].json() : []]);
    }).then(function (data) {
      propiedades = data[0] || [];
      if (data[1][0] && Number(data[1][0].valor)) COTIZACION = Number(data[1][0].valor);
      prepararDatos();
    });
  }

  function prepararDatos() {
    // Ciudades: se generan solas a partir de las propiedades cargadas
    var ciudades = [];
    propiedades.forEach(function (p) {
      if (p.ciudad && ciudades.indexOf(p.ciudad) === -1) ciudades.push(p.ciudad);
    });
    ciudades.sort(function (a, b) { return a.localeCompare(b, 'es'); });
    $$('[data-ciudades]').forEach(function (select) {
      ciudades.forEach(function (c) {
        var o = document.createElement('option');
        o.value = c;
        o.textContent = c;
        select.appendChild(o);
      });
    });

    // Orden: disponibles primero, destacadas arriba, luego las más nuevas
    // (sort estable: mantiene el orden por fecha que trae la base de datos)
    propiedades.sort(function (a, b) {
      var ea = (a.estado && a.estado !== 'disponible') ? 1 : 0;
      var eb = (b.estado && b.estado !== 'disponible') ? 1 : 0;
      return (ea - eb) || ((b.destacada ? 1 : 0) - (a.destacada ? 1 : 0));
    });
  }

  // Tarjetas "fantasma" mientras cargan los datos
  function mostrarCargando() {
    var s = '<div class="card card--skeleton" aria-hidden="true"><div class="card__media"></div>' +
      '<div class="card__body"><span></span><span></span><span></span></div></div>';
    grid.innerHTML = s + s + s;
    count.textContent = 'Cargando propiedades…';
  }

  function mostrarError() {
    grid.innerHTML = '<p class="empty">No pudimos cargar las propiedades en este momento. ' +
      'Probá recargar la página o escribinos por <a href="' + esc(waLink('Hola, quisiera ver las propiedades disponibles.')) +
      '" target="_blank" rel="noopener">WhatsApp</a> y te pasamos la lista.</p>';
    count.textContent = '';
  }

  function badgesHTML(p) {
    var html = '<span class="badge badge--' + esc(p.operacion) + '">' + esc(OPERACIONES[p.operacion] || p.operacion) + '</span>';
    if (p.estado && p.estado !== 'disponible') {
      html += '<span class="badge badge--estado">' + esc(p.estado) + '</span>';
    }
    if (p.ejemplo) html += '<span class="badge badge--ejemplo">Ejemplo</span>';
    return html;
  }

  function featuresList(p) {
    var items = [];
    items.push(['home', TIPOS[p.tipo] || p.tipo]);
    if (p.superficie) items.push(['area', miles(p.superficie) + ' m²']);
    if (p.habitaciones) items.push(['bed', p.habitaciones + ' hab.']);
    if (p.banos) items.push(['bath', p.banos + (p.banos === 1 ? ' baño' : ' baños')]);
    return items;
  }

  function ubicacion(p) {
    return esc(p.zona ? p.zona + ', ' + p.ciudad : p.ciudad);
  }

  function cardHTML(p) {
    var fotos = p.fotos || [];
    var portada = fotos[0] || 'img/og-image.png';
    var feats = featuresList(p).map(function (f) {
      return '<li>' + icono(f[0]) + esc(f[1]) + '</li>';
    }).join('');

    return '' +
      '<article class="card reveal">' +
        '<div class="card__media">' +
          '<img src="' + esc(portada) + '" alt="' + esc(TIPOS[p.tipo] || 'Propiedad') + ' en ' + esc(p.ciudad) + ': ' + esc(p.titulo) + '" ' +
            'loading="lazy" decoding="async" width="800" height="600">' +
          '<div class="badges">' + badgesHTML(p) + '</div>' +
          (fotos.length > 1 ? '<span class="card__photos">' + icono('camera') + fotos.length + ' fotos</span>' : '') +
        '</div>' +
        '<div class="card__body">' +
          '<p class="card__price">' + precioHTML(p) + '</p>' +
          '<h3 class="card__title"><button type="button" class="card__open" data-id="' + esc(p.id) + '" ' +
            'aria-haspopup="dialog">' + esc(p.titulo) + '</button></h3>' +
          '<p class="card__location">' + icono('pin') + ubicacion(p) + '</p>' +
          '<ul class="features" aria-label="Características">' + feats + '</ul>' +
          '<a class="btn btn--wa card__cta" href="' + esc(waLink(waMensajePropiedad(p))) + '" target="_blank" rel="noopener" ' +
            'aria-label="Consultar por WhatsApp sobre ' + esc(p.titulo) + '">' +
            icono('whatsapp') + 'Consultar por WhatsApp</a>' +
        '</div>' +
      '</article>';
  }

  // Lee los filtros y devuelve las propiedades que cumplen todos
  function filtrar() {
    var ciudad = fCiudad.value;
    var tipo = fTipo.value;
    var operacion = fOperacion.value;
    var factor = fMoneda.value === 'USD' ? COTIZACION : 1;
    var min = soloNumeros(fMin.value);
    var max = soloNumeros(fMax.value);
    var minGs = min != null ? min * factor : null;
    var maxGs = max != null ? max * factor : null;

    return propiedades.filter(function (p) {
      if (ciudad && normalizar(p.ciudad) !== normalizar(ciudad)) return false;
      if (tipo && p.tipo !== tipo) return false;
      if (operacion && p.operacion !== operacion) return false;
      var gs = precioEnGs(p);
      if (minGs != null && gs < minGs) return false;
      if (maxGs != null && gs > maxGs) return false;
      return true;
    });
  }

  function render() {
    var lista = filtrar();
    grid.innerHTML = lista.map(cardHTML).join('');
    empty.hidden = lista.length > 0;
    grid.hidden = lista.length === 0;

    var total = propiedades.length;
    count.innerHTML = lista.length === total
      ? 'Mostrando <strong>' + total + '</strong> ' + (total === 1 ? 'propiedad' : 'propiedades')
      : '<strong>' + lista.length + '</strong> de ' + total + ' propiedades coinciden con tu búsqueda';

    observarReveal($$('.reveal', grid));
  }

  // Filtrado en tiempo real, sin recargar la página
  filtros.addEventListener('input', render);
  filtros.addEventListener('change', render);
  filtros.addEventListener('submit', function (e) { e.preventDefault(); });
  filtros.addEventListener('reset', function () { setTimeout(render, 0); });
  $('#empty-reset').addEventListener('click', function () { filtros.reset(); fCiudad.focus(); });

  // Formatea los precios con puntos al salir del campo (1500000 -> 1.500.000)
  [fMin, fMax].forEach(function (input) {
    input.addEventListener('blur', function () {
      var n = soloNumeros(input.value);
      input.value = n != null ? miles(n) : '';
    });
  });

  // Buscador del hero: copia sus valores a los filtros y baja a la grilla
  $('#hero-search').addEventListener('submit', function (e) {
    e.preventDefault();
    var form = e.target;
    fCiudad.value = form.ciudad.value;
    fTipo.value = form.tipo.value;
    fOperacion.value = form.operacion.value;
    render();
    $('#propiedades').scrollIntoView({ behavior: 'smooth' });
  });

  // Abrir detalle al tocar una tarjeta
  grid.addEventListener('click', function (e) {
    var btn = e.target.closest('.card__open');
    if (btn) abrirModal(btn.getAttribute('data-id'), btn);
  });

  /* ---------------------------------------------------------------
     5. MODAL DE DETALLE + GALERÍA
     --------------------------------------------------------------- */
  var modal = $('#modal');
  var modalBody = $('#modal-body');
  var gImg = $('#gallery-img');
  var gThumbs = $('#gallery-thumbs');
  var gCounter = $('#gallery-counter');
  var gPrev = $('#gallery-prev');
  var gNext = $('#gallery-next');
  var actual = null;     // propiedad abierta
  var fotoIdx = 0;
  var disparador = null; // elemento que abrió el modal (para devolverle el foco)

  function mostrarFoto(i) {
    var fotos = actual.fotos && actual.fotos.length ? actual.fotos : ['img/og-image.png'];
    fotoIdx = (i + fotos.length) % fotos.length;
    gImg.src = fotos[fotoIdx];
    gImg.alt = actual.titulo + ' — foto ' + (fotoIdx + 1) + ' de ' + fotos.length;
    gCounter.textContent = (fotoIdx + 1) + ' / ' + fotos.length;
    $$('.gallery__thumb', gThumbs).forEach(function (t, k) {
      t.setAttribute('aria-current', k === fotoIdx ? 'true' : 'false');
    });
    var activo = gThumbs.children[fotoIdx];
    if (activo && activo.scrollIntoView) activo.scrollIntoView({ block: 'nearest', inline: 'center' });
    // Precarga la siguiente foto
    if (fotos.length > 1) { var pre = new Image(); pre.src = fotos[(fotoIdx + 1) % fotos.length]; }
  }

  function abrirModal(id, origen) {
    var p = propiedades.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    actual = p;
    disparador = origen || null;

    var fotos = p.fotos || [];
    gThumbs.innerHTML = fotos.map(function (src, k) {
      return '<button type="button" class="gallery__thumb" data-idx="' + k + '" aria-label="Ver foto ' + (k + 1) + '">' +
        '<img src="' + esc(src) + '" alt="" loading="lazy" width="84" height="63"></button>';
    }).join('');
    gThumbs.hidden = fotos.length < 2;
    gPrev.hidden = gNext.hidden = fotos.length < 2;

    var feats = [];
    feats.push(['home', 'Tipo', TIPOS[p.tipo] || p.tipo]);
    if (p.superficie) feats.push(['area', 'Terreno', miles(p.superficie) + ' m²']);
    if (p.construida) feats.push(['area', 'Construidos', miles(p.construida) + ' m²']);
    if (p.habitaciones) feats.push(['bed', 'Dormitorios', p.habitaciones]);
    if (p.banos) feats.push(['bath', 'Baños', p.banos]);

    var caracteristicas = (p.caracteristicas || []).map(function (c) {
      return '<li>' + icono('check') + '<span>' + esc(c) + '</span></li>';
    }).join('');

    modalBody.innerHTML =
      '<div class="badges">' + badgesHTML(p) + '</div>' +
      '<h2 class="modal__title" id="modal-title">' + esc(p.titulo) + '</h2>' +
      '<p class="modal__price">' + precioHTML(p) + '</p>' +
      '<p class="card__location">' + icono('pin') + ubicacion(p) + '</p>' +
      '<ul class="modal__features">' + feats.map(function (f) {
        return '<li>' + icono(f[0]) + '<span>' + esc(f[1]) + '<strong>' + esc(f[2]) + '</strong></span></li>';
      }).join('') + '</ul>' +
      (p.descripcion ? '<h3>Descripción</h3><p class="modal__desc">' + esc(p.descripcion) + '</p>' : '') +
      (caracteristicas ? '<h3>Características</h3><ul class="checklist">' + caracteristicas + '</ul>' : '') +
      '<div class="modal__actions">' +
        '<a class="btn btn--wa btn--lg" href="' + esc(waLink(waMensajePropiedad(p))) + '" target="_blank" rel="noopener">' +
          icono('whatsapp') + 'Consultar por WhatsApp</a>' +
        '<button type="button" class="btn btn--ghost btn--lg" id="share-btn">' + icono('share') + 'Compartir</button>' +
      '</div>' +
      (p.ejemplo ? '<p class="modal__note">Esta es una propiedad de <strong>ejemplo</strong> para mostrar cómo se verá la web.</p>' : '');

    $('#share-btn').addEventListener('click', compartir);

    mostrarFoto(0);
    if (!modal.open) modal.showModal();
    document.body.classList.add('no-scroll');
    modalBody.scrollTop = 0;
    modal.scrollTop = 0;
    // Enlace directo a esta propiedad (se puede compartir)
    history.replaceState(null, '', '#p=' + encodeURIComponent(p.id));
  }

  function cerrarModal() {
    if (modal.open) modal.close();
  }

  modal.addEventListener('close', function () {
    document.body.classList.remove('no-scroll');
    history.replaceState(null, '', location.pathname + location.search + '#propiedades');
    if (disparador && document.body.contains(disparador)) disparador.focus();
    actual = null;
  });

  $('#modal-close').addEventListener('click', cerrarModal);
  // Cerrar al tocar fuera del contenido (el fondo oscuro)
  modal.addEventListener('click', function (e) { if (e.target === modal) cerrarModal(); });

  gPrev.addEventListener('click', function () { mostrarFoto(fotoIdx - 1); });
  gNext.addEventListener('click', function () { mostrarFoto(fotoIdx + 1); });
  gThumbs.addEventListener('click', function (e) {
    var t = e.target.closest('.gallery__thumb');
    if (t) mostrarFoto(Number(t.getAttribute('data-idx')));
  });

  // Flechas del teclado para cambiar de foto
  modal.addEventListener('keydown', function (e) {
    if (!actual || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); mostrarFoto(fotoIdx - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); mostrarFoto(fotoIdx + 1); }
  });

  // Deslizar con el dedo en el celular
  var touchX = null;
  var gMain = $('.gallery__main');
  gMain.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  gMain.addEventListener('touchend', function (e) {
    if (touchX == null || !actual) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 40) mostrarFoto(fotoIdx + (dx < 0 ? 1 : -1));
    touchX = null;
  }, { passive: true });

  // Compartir: menú nativo del celular, o copiar el enlace
  function compartir() {
    if (!actual) return;
    var url = location.origin + location.pathname + '#p=' + encodeURIComponent(actual.id);
    var btn = $('#share-btn');
    if (navigator.share) {
      navigator.share({ title: actual.titulo, text: actual.titulo + ' — ' + precioTexto(actual), url: url }).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(function () {
        btn.innerHTML = icono('check') + '¡Enlace copiado!';
        setTimeout(function () { if (btn) btn.innerHTML = icono('share') + 'Compartir'; }, 2200);
      });
    }
  }

  // Si se entra con un enlace directo (#p=id), abrir esa propiedad
  function abrirDesdeHash() {
    var m = location.hash.match(/^#p=(.+)$/);
    if (m) abrirModal(decodeURIComponent(m[1]));
  }

  /* ---------------------------------------------------------------
     6. ANIMACIONES AL HACER SCROLL
     --------------------------------------------------------------- */
  var revealObs = ('IntersectionObserver' in window)
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })
    : null;

  function observarReveal(elementos) {
    elementos.forEach(function (el, i) {
      if (!revealObs) { el.classList.add('is-visible'); return; }
      el.style.transitionDelay = Math.min(i % 3, 2) * 80 + 'ms'; // efecto escalonado
      revealObs.observe(el);
    });
  }

  /* ---------------------------------------------------------------
     INICIO
     --------------------------------------------------------------- */
  observarReveal($$('.reveal:not(.card)'));
  mostrarCargando();
  cargarDatos().then(function () {
    render();
    abrirDesdeHash();
    window.addEventListener('hashchange', abrirDesdeHash);
  }).catch(function (err) {
    console.error('Error al cargar propiedades:', err);
    mostrarError();
  });
})();
