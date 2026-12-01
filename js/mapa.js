let mapaSagi = null;
let capaMarcadores = null;
let vistaMapaActiva = false;
let ultimaListaMapa = [];

const COORDENADAS_CIUDADES = {
  "culiacan": [24.8091, -107.3940],
  "mazatlan": [23.2494, -106.4111],
  "ciudad de mexico": [19.4326, -99.1332],
  "cdmx": [19.4326, -99.1332],
  "guadalajara": [20.6597, -103.3496],
  "monterrey": [25.6866, -100.3161],
  "san pedro garza garcia": [25.6573, -100.4027]
};

function normalizarClaveCiudad(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function obtenerCoordenadasPropiedad(prop, indice) {
  if (prop.latitud && prop.longitud) {
    return [Number(prop.latitud), Number(prop.longitud)];
  }

  const clave = normalizarClaveCiudad(prop.ciudad);
  const base = COORDENADAS_CIUDADES[clave] || [24.8091, -107.3940];

  const angulo = (indice * 137.5) * (Math.PI / 180);
  const radio = 0.012 + (indice % 4) * 0.004;
  return [
    base[0] + Math.cos(angulo) * radio,
    base[1] + Math.sin(angulo) * radio
  ];
}

function renderizarMapaRespaldo(lista) {
  const contenedor = document.getElementById("contenedorMapa");
  if (!contenedor) return;

  if (!lista.length) {
    contenedor.innerHTML = `
      <div style="padding:28px;text-align:center;color:var(--tenue);">
        <p class="antetitulo">MAPA INTERACTIVO (MODO SIN CONEXIÓN A CDN)</p>
        <p>No hay propiedades que coincidan con los filtros actuales.</p>
      </div>
    `;
    return;
  }

  const tarjetasPines = lista.map((prop, idx) => {
    const coords = obtenerCoordenadasPropiedad(prop, idx);
    const esRenta = normalizarClaveCiudad(prop.operacion) === "renta";
    return `
      <article style="background:#101a30;border:1px solid #263650;border-radius:12px;padding:14px;display:grid;gap:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span class="folio-etiqueta">PIN #${idx + 1} · ${prop.ciudad}</span>
          <span class="tipo-etiqueta">${coords[0].toFixed(4)}, ${coords[1].toFixed(4)}</span>
        </div>
        <strong style="font-size:14px;color:#fff;">${prop.titulo}</strong>
        <span style="font-size:12px;color:var(--tenue);">📍 ${formatearUbicacionPropiedad(prop)}</span>
        <span style="font-size:15px;font-weight:800;color:var(--dorado);">${formatearPrecio(prop.precioMXN, esRenta)}</span>
        <button class="boton boton-dorado" style="padding:8px 12px;" onclick="abrirDetallePropiedad(${prop.id})">Ver detalle</button>
      </article>
    `;
  }).join("");

  contenedor.innerHTML = `
    <div style="height:100%;overflow:auto;padding:20px;background:radial-gradient(circle at top,#111d35,#060c1a);">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:16px;border-bottom:1px solid #1d2a43;padding-bottom:12px;">
        <div>
          <p class="antetitulo" style="margin:0 0 4px;">VISTA GEOGRÁFICA DE INMUEBLES (${lista.length})</p>
          <strong style="font-size:15px;">Ubicaciones de propiedades filtradas</strong>
        </div>
        <small style="color:var(--tenue);">Respaldo local activo (Leaflet CDN no disponible)</small>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;">
        ${tarjetasPines}
      </div>
    </div>
  `;
}

function inicializarMapaSiEsNecesario() {
  const contenedor = document.getElementById("contenedorMapa");
  if (!contenedor) return false;

  if (typeof L === "undefined") {
    return false;
  }

  if (!mapaSagi) {
    mapaSagi = L.map("contenedorMapa").setView([24.8091, -107.3940], 5);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19
    }).addTo(mapaSagi);

    capaMarcadores = L.layerGroup().addTo(mapaSagi);
  }

  return true;
}

function actualizarMarcadoresMapa(listaPropiedades) {
  const lista = Array.isArray(listaPropiedades)
    ? listaPropiedades
    : (typeof obtenerPropiedadesFiltradas === "function"
        ? obtenerPropiedadesFiltradas()
        : (estadoApp?.propiedades || []));

  ultimaListaMapa = lista;

  if (!vistaMapaActiva) return;

  if (!inicializarMapaSiEsNecesario()) {
    renderizarMapaRespaldo(lista);
    return;
  }

  capaMarcadores.clearLayers();
  const bounds = [];

  lista.forEach((prop, idx) => {
    const coords = obtenerCoordenadasPropiedad(prop, idx);
    bounds.push(coords);

    const esRenta = normalizarClaveCiudad(prop.operacion) === "renta";
    const marcador = L.circleMarker(coords, {
      radius: 9,
      fillColor: "#ffa000",
      color: "#ffffff",
      weight: 2,
      opacity: 1,
      fillOpacity: 0.9
    });

    marcador.bindPopup(`
      <div class="popup-mapa">
        <img src="${prop.imagen}" alt="${prop.titulo}">
        <h4>${prop.titulo}</h4>
        <p class="precio-popup">${formatearPrecio(prop.precioMXN, esRenta)}</p>
        <small>📍 ${formatearUbicacionPropiedad(prop)} · ${prop.operacion}</small>
        <button class="boton boton-dorado" style="width:100%;padding:8px;" onclick="abrirDetallePropiedad(${prop.id})">
          Ver propiedad
        </button>
      </div>
    `);

    marcador.addTo(capaMarcadores);
  });

  requestAnimationFrame(() => {
    setTimeout(() => {
      mapaSagi.invalidateSize(true);
      if (bounds.length === 1) {
        mapaSagi.setView(bounds[0], 13);
      } else if (bounds.length > 1) {
        mapaSagi.fitBounds(bounds, { padding: [45, 45] });
      } else {
        mapaSagi.setView([24.8091, -107.3940], 5);
      }
    }, 120);
  });
}

function alternarVistaCatalogo(modo) {
  const cuadricula = document.getElementById("cuadriculaPropiedades");
  const mapa = document.getElementById("contenedorMapa");
  const btnCuadricula = document.getElementById("vistaCuadricula");
  const btnMapa = document.getElementById("avisoMapa");

  vistaMapaActiva = modo === "mapa";

  cuadricula?.classList.toggle("oculto", vistaMapaActiva);
  mapa?.classList.toggle("oculto", !vistaMapaActiva);
  btnCuadricula?.classList.toggle("seleccionada", !vistaMapaActiva);
  btnMapa?.classList.toggle("seleccionada", vistaMapaActiva);

  if (vistaMapaActiva) {
    actualizarMarcadoresMapa(ultimaListaMapa.length ? ultimaListaMapa : undefined);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("vistaCuadricula")?.addEventListener("click", () => {
    alternarVistaCatalogo("cuadricula");
  });

  document.getElementById("avisoMapa")?.addEventListener("click", () => {
    alternarVistaCatalogo("mapa");
  });
});