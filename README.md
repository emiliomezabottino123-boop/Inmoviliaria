# Puertas Abiertas Bienes Raíces: sitio web

Sitio web estático (HTML, CSS y JavaScript, sin instalar nada) para la inmobiliaria de Pilar, Ñeembucú.

```
inmobiliaria/
├── index.html          ← página principal (textos, secciones, SEO)
├── admin/              ← ★ PANEL DE ADMINISTRACIÓN (tudominio/admin)
├── css/styles.css      ← diseño (colores, tamaños)
├── js/main.js          ← funcionamiento (filtros, galería, WhatsApp)
├── js/config.js        ← conexión con la base de datos (valores públicos)
├── supabase/schema.sql ← estructura y reglas de seguridad de la base de datos
├── img/                ← logo, favicon, og-image.png y fotos de ejemplo
├── sitemap.xml
└── robots.txt
```

Las propiedades, las fotos y la cotización del dólar se guardan en una base de datos
(**Supabase**, conectada al proyecto de Vercel). Se administran desde el panel, sin tocar código.

## Cómo cargar una propiedad

1. Entrá a **`https://tudominio/admin`** (hoy: https://inmobiliaria-dun-ten.vercel.app/admin)
   e ingresá con tu email y contraseña.
2. Tocá **+ Nueva propiedad**.
3. **Fotos:** tocá *Agregar fotos* (desde el celular podés sacarlas en el momento). La primera
   es la portada; ordenalas con las flechas. Se achican solas antes de subirse.
4. Completá título, operación, tipo, ciudad, precio (vacío = "Consultar precio"), medidas,
   descripción y características (una por línea).
5. **Guardar.** Aparece en la web al instante.

Desde la lista también podés **Editar**, **Ocultar/Publicar** (sacarla de la web sin borrarla),
marcarla como *Reservada / Vendida / Alquilada* y **Eliminar**.

En *Ajustes* se actualiza la cotización del dólar (solo se usa en el filtro de precio) y se
pueden eliminar las propiedades de ejemplo antes de lanzar.

## Usuarios del panel

Por seguridad, no cualquiera puede registrarse: un usuario solo puede editar si está en la
tabla `admins` de la base de datos.

1. **Crear el usuario** (lo hace el dueño de la cuenta, con su propia contraseña): en Vercel →
   *Storage* → `inmobiliaria-db` → *Open in Supabase* → **Authentication → Users → Add user →
   Create new user**, con email, contraseña y *Auto Confirm User* marcado.
2. **Darle permiso** en Supabase → *SQL Editor*:
   ```sql
   insert into public.admins (user_id, email, nombre, rol)
   select id, email, 'Nombre', 'cliente'   -- 'gestor' = desarrollador, 'cliente' = inmobiliaria
   from auth.users where email = 'correo@ejemplo.com';
   ```
3. Recomendado: en *Authentication → Sign In / Providers* desactivá **Allow new users to sign up**.

## Datos pendientes de completar

Buscá `[completar` en los archivos:

| Qué | Dónde |
|---|---|
| Calle y número de la oficina | `index.html` (sección Contacto y datos estructurados) |
| Dominio de la web (`https://www.tudominio.com.py`) | `index.html`, `sitemap.xml`, `robots.txt` |

El mapa ya apunta a la ubicación de la oficina (coordenadas -26.866915, -58.285933).

## Cómo ver la web en tu computadora

Las propiedades vienen de la base de datos, así que hace falta un servidor local:
en la carpeta, ejecutá `python -m http.server` y abrí http://localhost:8000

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
2. Subí **el contenido** de la carpeta (no la carpeta en sí): `index.html`, `admin/`,
   `css/`, `js/`, `img/`, `sitemap.xml`, `robots.txt`.
3. Las propiedades se cargan desde el panel `/admin`; no hace falta volver a subir archivos.

**Después de publicar**
- Reemplazá el dominio en `index.html`, `sitemap.xml` y `robots.txt`.
- Registrá la web en Google Search Console (https://search.google.com/search-console) y enviá
  `sitemap.xml`.
- Poné el enlace de la web en la biografía de Instagram.

## Cambiar colores o el número de WhatsApp

- **Colores:** al principio de `css/styles.css`, en `:root`.
- **WhatsApp:** en `js/main.js` (`CONFIG.whatsapp`) y en los enlaces `wa.me/...` y `tel:` de `index.html`.
- **Plan 1 (propiedades incluidas por mes y precio extra):** al principio de `admin/admin.js`.
