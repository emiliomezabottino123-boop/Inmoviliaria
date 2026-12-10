# Puertas Abiertas Bienes Raíces: sitio web

Sitio web estático (HTML, CSS y JavaScript, sin instalar nada) para la inmobiliaria de Pilar, Ñeembucú.

```
inmobiliaria/
├── index.html          ← página principal (textos, secciones, SEO)
├── propiedades.js      ← ★ LISTA DE PROPIEDADES (el único archivo que hay que tocar)
├── css/styles.css      ← diseño (colores, tamaños)
├── js/main.js          ← funcionamiento (filtros, galería, WhatsApp)
├── img/
│   ├── logo.svg, favicon.svg
│   ├── og-image.png    ← imagen que aparece al compartir el enlace
│   └── propiedades/    ← fotos de las propiedades
├── sitemap.xml
└── robots.txt
```

## Cómo agregar una propiedad nueva

1. **Fotos:** guardá las fotos en `img/propiedades/`. Usá nombres simples, sin espacios ni tildes
   (ej.: `casa-centro-1.jpg`, `casa-centro-2.jpg`). Conviene que sean horizontales, de unos
   1200 px de ancho y menos de 300 KB (podés achicarlas gratis en https://squoosh.app).
2. **Datos:** abrí `propiedades.js` con cualquier editor de texto (Bloc de notas, VS Code).
   Copiá un bloque completo `{ ... },`, pegalo antes del `];` final y cambiá los datos:

```js
  {
    id: "casa-centro-pilar",            // único, sin espacios ni tildes
    titulo: "Casa de 3 dormitorios en zona centro",
    operacion: "venta",                 // "venta" o "alquiler"
    tipo: "casa",                       // "casa", "terreno" o "departamento"
    ciudad: "Pilar",
    zona: "Zona centro",
    precio: 650000000,                  // solo números, SIN puntos
    moneda: "Gs",                       // "Gs" o "USD"
    superficie: 360,                    // m² del terreno
    construida: 180,                    // m² construidos (0 si es terreno)
    habitaciones: 3,
    banos: 2,
    descripcion: "Texto descriptivo...",
    caracteristicas: ["Cochera", "Patio", "Título al día"],
    fotos: [
      "img/propiedades/casa-centro-1.jpg",   // la primera es la portada
      "img/propiedades/casa-centro-2.jpg"
    ],
    destacada: true,                    // opcional: aparece primero
    estado: "disponible"                // opcional: "reservada", "vendida", "alquilada"
  },
```

3. Guardá y volvé a publicar (ver abajo).

**Consejos**
- Cada bloque va separado por una coma. Si la web queda sin propiedades, casi siempre es
  una coma o comilla de más o de menos.
- Para **ocultar** una propiedad sin borrarla: agregá `publicada: false,`.
- Las **ciudades nuevas** aparecen solas en los filtros.
- **Antes de lanzar:** borrá las 6 propiedades marcadas `ejemplo: true` y sus fotos
  `img/propiedades/ejemplo-*.svg`.
- La `COTIZACION_USD` de arriba de `propiedades.js` solo se usa para comparar precios en Gs. y USD
  en el filtro de precio. Actualizala de vez en cuando.
- Cada propiedad tiene un enlace directo para compartir: `tudominio.com.py/#p=ID-de-la-propiedad`.

## Datos pendientes de completar

Buscá `[completar` en los archivos:

| Qué | Dónde |
|---|---|
| Calle y número de la oficina | `index.html` (sección Contacto y datos estructurados) |
| Dominio de la web (`https://www.tudominio.com.py`) | `index.html`, `sitemap.xml`, `robots.txt` |

El mapa ya apunta a la ubicación de la oficina (coordenadas -26.866915, -58.285933).

## Cómo ver la web en tu computadora

Hacé doble clic en `index.html`. Todo funciona sin conexión, salvo las tipografías y el mapa.

## Cómo publicarla

**Netlify (gratis, lo más fácil)**
1. Entrá a https://app.netlify.com/drop
2. Arrastrá la carpeta `inmobiliaria` completa a la página.
3. Listo: te da un enlace. Creando una cuenta podés conectar tu dominio
   (*Domain settings → Add custom domain*).
4. Para actualizar: en el sitio, *Deploys*, arrastrá de nuevo la carpeta.

**Vercel**
1. Entrá a https://vercel.com, creá una cuenta y elegí *Add New → Project*.
2. Subí la carpeta (o conectá un repositorio de GitHub). No hace falta configurar nada:
   es un sitio estático, sin "build".

**Hostinger**
1. En hPanel abrí *Archivos → Administrador de archivos* y entrá a `public_html`.
2. Subí **el contenido** de la carpeta (no la carpeta en sí): `index.html`, `propiedades.js`,
   `css/`, `js/`, `img/`, `sitemap.xml`, `robots.txt`.
3. Para actualizar propiedades, subí de nuevo `propiedades.js` y las fotos nuevas.

**Después de publicar**
- Reemplazá el dominio en `index.html`, `sitemap.xml` y `robots.txt`.
- Registrá la web en Google Search Console (https://search.google.com/search-console) y enviá
  `sitemap.xml`.
- Poné el enlace de la web en la biografía de Instagram.

## Cambiar colores o el número de WhatsApp

- **Colores:** al principio de `css/styles.css`, en `:root`.
- **WhatsApp:** en `js/main.js` (`CONFIG.whatsapp`) y en los enlaces `wa.me/...` y `tel:` de `index.html`.
