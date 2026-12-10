/* =====================================================================
   PROPIEDADES — Puertas Abiertas Bienes Raíces
   ---------------------------------------------------------------------
   Este es el ÚNICO archivo que hay que tocar para agregar, editar o
   quitar propiedades. No hace falta modificar nada más del sitio.

   CÓMO AGREGAR UNA PROPIEDAD
   1. Subí las fotos a la carpeta  img/propiedades/
      (ideal: JPG o WEBP, 1200 px de ancho, menos de 300 KB cada una).
   2. Copiá uno de los bloques { ... } de abajo, pegalo al final de la
      lista (antes del corchete  ]  ) y cambiá los datos.
   3. Cuidá las comas: cada bloque termina en  },
   4. Guardá el archivo y volvé a subir la web.

   CAMPOS
   id              Texto único, sin espacios ni tildes (ej: "casa-centro-pilar").
                   Se usa para el enlace directo a la propiedad.
   titulo          Nombre que se ve en la tarjeta y en el mensaje de WhatsApp.
   operacion       "venta" o "alquiler".
   tipo            "casa", "terreno" o "departamento".
   ciudad          Ej: "Pilar", "San Ignacio". Las ciudades nuevas aparecen
                   solas en los filtros.
   zona            Barrio o referencia (opcional).
   precio          Solo números, SIN puntos (ej: 650000000).
   moneda          "Gs" o "USD".
   superficie      Superficie del terreno en m² (solo número).
   construida      Superficie construida en m² (opcional, 0 si no aplica).
   habitaciones    Cantidad (0 para terrenos).
   banos           Cantidad (0 para terrenos).
   descripcion     Texto libre.
   caracteristicas Lista de detalles: ["Patio", "Cochera", ...].
   fotos           Lista de rutas a las fotos. La PRIMERA es la portada.
   destacada       true para mostrarla primero (opcional).
   publicada       false para ocultarla sin borrarla (opcional).
   estado          "disponible", "reservada", "vendida" o "alquilada" (opcional).
   ejemplo         true SOLO en las propiedades de ejemplo. Borrá ese campo
                   (o las propiedades de ejemplo enteras) al cargar las reales.
   ===================================================================== */

/* Cotización usada SOLO para el filtro de precio (para comparar
   propiedades en Gs. y USD). Actualizala de vez en cuando. */
window.COTIZACION_USD = 7500;

window.PROPIEDADES = [
  /* ---------- EJEMPLO 1 ---------- */
  {
    id: "ejemplo-casa-centro-pilar",
    ejemplo: true,
    titulo: "Casa de 3 dormitorios en zona centro (EJEMPLO)",
    operacion: "venta",
    tipo: "casa",
    ciudad: "Pilar",
    zona: "Zona centro",
    precio: 650000000,
    moneda: "Gs",
    superficie: 360,
    construida: 180,
    habitaciones: 3,
    banos: 2,
    descripcion:
      "PROPIEDAD DE EJEMPLO. Casa amplia y luminosa a pocas cuadras del centro, ideal para familia. Living-comedor, cocina con despensa, patio con parrillero y cochera techada.",
    caracteristicas: ["Cochera techada", "Patio con parrillero", "Título al día", "ANDE y ESSAP"],
    fotos: [
      "img/propiedades/ejemplo-1-1.svg",
      "img/propiedades/ejemplo-1-2.svg",
      "img/propiedades/ejemplo-1-3.svg"
    ],
    destacada: true,
    estado: "disponible"
  },

  /* ---------- EJEMPLO 2 ---------- */
  {
    id: "ejemplo-casa-alquiler-costanera",
    ejemplo: true,
    titulo: "Casa en alquiler cerca de la costanera (EJEMPLO)",
    operacion: "alquiler",
    tipo: "casa",
    ciudad: "Pilar",
    zona: "Cerca de la costanera",
    precio: 2500000,
    moneda: "Gs",
    superficie: 220,
    construida: 110,
    habitaciones: 2,
    banos: 1,
    descripcion:
      "PROPIEDAD DE EJEMPLO. Casa cómoda y fresca, con patio y lugar para un vehículo. Contrato mínimo de 12 meses con garantía.",
    caracteristicas: ["Patio", "Lugar para 1 vehículo", "Aire acondicionado", "Contrato 12 meses"],
    fotos: [
      "img/propiedades/ejemplo-2-1.svg",
      "img/propiedades/ejemplo-2-2.svg",
      "img/propiedades/ejemplo-2-3.svg"
    ],
    estado: "disponible"
  },

  /* ---------- EJEMPLO 3 ---------- */
  {
    id: "ejemplo-terreno-pilar",
    ejemplo: true,
    titulo: "Terreno de 12 x 30 m listo para construir (EJEMPLO)",
    operacion: "venta",
    tipo: "terreno",
    ciudad: "Pilar",
    zona: "Acceso a la ciudad",
    precio: 18000,
    moneda: "USD",
    superficie: 360,
    construida: 0,
    habitaciones: 0,
    banos: 0,
    descripcion:
      "PROPIEDAD DE EJEMPLO. Terreno plano sobre calle de tierra compactada, con servicios de agua y luz en la cuadra. Ideal para vivienda.",
    caracteristicas: ["12 x 30 m", "Terreno plano", "Agua y luz en la cuadra", "Título listo para escriturar"],
    fotos: [
      "img/propiedades/ejemplo-3-1.svg",
      "img/propiedades/ejemplo-3-2.svg",
      "img/propiedades/ejemplo-3-3.svg"
    ],
    destacada: true,
    estado: "disponible"
  },

  /* ---------- EJEMPLO 4 ---------- */
  {
    id: "ejemplo-departamento-centro",
    ejemplo: true,
    titulo: "Departamento de 1 dormitorio en el centro (EJEMPLO)",
    operacion: "alquiler",
    tipo: "departamento",
    ciudad: "Pilar",
    zona: "Zona centro",
    precio: 1800000,
    moneda: "Gs",
    superficie: 45,
    construida: 45,
    habitaciones: 1,
    banos: 1,
    descripcion:
      "PROPIEDAD DE EJEMPLO. Departamento práctico, ideal para una persona o pareja. Cocina integrada, balcón y estacionamiento para moto.",
    caracteristicas: ["Balcón", "Estacionamiento para moto", "Agua incluida", "Cerca de comercios"],
    fotos: [
      "img/propiedades/ejemplo-4-1.svg",
      "img/propiedades/ejemplo-4-2.svg",
      "img/propiedades/ejemplo-4-3.svg"
    ],
    estado: "disponible"
  },

  /* ---------- EJEMPLO 5 ---------- */
  {
    id: "ejemplo-casa-san-ignacio",
    ejemplo: true,
    titulo: "Casa quinta de 4 dormitorios (EJEMPLO)",
    operacion: "venta",
    tipo: "casa",
    ciudad: "San Ignacio",
    zona: "Zona residencial",
    precio: 75000,
    moneda: "USD",
    superficie: 600,
    construida: 240,
    habitaciones: 4,
    banos: 3,
    descripcion:
      "PROPIEDAD DE EJEMPLO. Amplia casa con quincho, piscina y gran patio arbolado. Excelente para familia numerosa o casa de fin de semana.",
    caracteristicas: ["Piscina", "Quincho", "Patio arbolado", "Cochera para 2 vehículos"],
    fotos: [
      "img/propiedades/ejemplo-5-1.svg",
      "img/propiedades/ejemplo-5-2.svg",
      "img/propiedades/ejemplo-5-3.svg"
    ],
    estado: "disponible"
  },

  /* ---------- EJEMPLO 6 ---------- */
  {
    id: "ejemplo-terreno-san-ignacio",
    ejemplo: true,
    titulo: "Terreno amplio sobre calle empedrada (EJEMPLO)",
    operacion: "venta",
    tipo: "terreno",
    ciudad: "San Ignacio",
    zona: "Barrio en crecimiento",
    precio: 120000000,
    moneda: "Gs",
    superficie: 450,
    construida: 0,
    habitaciones: 0,
    banos: 0,
    descripcion:
      "PROPIEDAD DE EJEMPLO. Terreno de 15 x 30 m sobre calle empedrada, en zona en crecimiento. Posibilidad de financiación.",
    caracteristicas: ["15 x 30 m", "Calle empedrada", "Financiación disponible"],
    fotos: [
      "img/propiedades/ejemplo-6-1.svg",
      "img/propiedades/ejemplo-6-2.svg",
      "img/propiedades/ejemplo-6-3.svg"
    ],
    estado: "disponible"
  }
];
