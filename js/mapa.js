let mapaSagi = null;
let capaMarcadores = null;
let vistaMapaActiva = false;
let ultimaListaMapa = [];

// Variables para el selector de ubicación exacta en el formulario de registro
let mapaSelectorFormulario = null;
let marcadorSelectorFormulario = null;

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

/**
 * Obtiene las coordenadas exactas (latitud y longitud) de una dirección usando OpenStreetMap (Nominatim).
 */
async function geocodificarDireccionExacta(direccion, ciudad) {
  const dirLimpia = String(direccion || "").trim();
  const ciudadLimpia = String(ciudad || "").trim();

  if (!dirLimpia) return null;

  // Limpia prefijos como "Casa Sol · Col. Las Quintas" si el usuario escribió nombre + dirección
  const direccionBuscable = dirLimpia.includes("·")
    ? dirLimpia.split("·").pop().trim()
    : dirLimpia;

  const consulta = `${direccionBuscable}, ${ciudadLimpia}, Mexico`;
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(consulta)}`;

  try {
    const respuesta = await fetch(url, {
      headers: {
        "Accept-Language": "es"
      }
    });

    if (!respuesta.ok) return null;

    const resultados = await respuesta.json();
    if (Array.isArray(resultados) && resultados.length > 0) {
      return {
        latitud: parseFloat(resultados[0].lat),
        longitud: parseFloat(resultados[0].lon)
      };
    }
  } catch (error) {
    console.warn("No se pudo geocodificar la direccion exacta:", error);
  }

  return null;
}

/**
 * Resuelve y asigna latitud/longitud exactas a un objeto propiedad antes de guardarlo.
 */
async function asignarCoordenadasExactasAPropiedad(propiedad) {
  if (!propiedad) return propiedad;

  if (propiedad.latitud && propiedad.longitud) {
    propiedad.latitud = Number(propiedad.latitud);
    propiedad.longitud = Number(propiedad.longitud);
    return propiedad;
  }

  const direccion = propiedad.ubicacion || propiedad.direccion || propiedad.titulo || "";
  const ciudad = propiedad.ciudad || "";
  const coords = await geocodificarDireccionExacta(direccion, ciudad);

  if (coords) {
    propiedad.latitud = coords.latitud;
    propiedad.longitud = coords.longitud;
  }

  return propiedad;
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
          <span class="tipo-etiqueta">${coords[0].toFixed(5)}, ${coords[1].toFixed(5)}</span>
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

async function actualizarMarcadoresMapa(listaPropiedades) {
  const lista = Array.isArray(listaPropiedades)
    ? listaPropiedades
    : (typeof obtenerPropiedadesFiltradas === "function"
        ? obtenerPropiedadesFiltradas()
        : (estadoApp?.propiedades || []));

  ultimaListaMapa = lista;

  if (!vistaMapaActiva) return;

  // Geocodifica en segundo plano cualquier propiedad registrada que aún no tenga latitud/longitud
  let huboNuevasCoords = false;
  for (const prop of lista) {
    if (!prop.latitud || !prop.longitud) {
      const antes = prop.latitud;
      await asignarCoordenadasExactasAPropiedad(prop);
      if (prop.latitud && prop.latitud !== antes) {
        huboNuevasCoords = true;
      }
    }
  }

  if (huboNuevasCoords && typeof guardarEstado === "function") {
    guardarEstado();
  }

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
        mapaSagi.setView(bounds[0], 16);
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

/**
 * Inicializa un mini-mapa interactivo en el formulario de venta (si existen los IDs en el HTML)
 * para que el pin se posicione al escribir la dirección y pueda arrastrarse sobre la casa exacta.
 */
function inicializarSelectorUbicacionFormulario({
  idMapa = "mapaSelectorVenta",
  idInputDireccion = "direccionInmueble",
  idSelectCiudad = "ciudadInmueble",
  idInputLat = "latitudInmueble",
  idInputLng = "longitudInmueble"
} = {}) {
  const contenedor = document.getElementById(idMapa);
  if (!contenedor || typeof L === "undefined") return;

  const coordsIniciales = COORDENADAS_CIUDADES["culiacan"];
  mapaSelectorFormulario = L.map(idMapa).setView(coordsIniciales, 14);

  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 19
  }).addTo(mapaSelectorFormulario);

  marcadorSelectorFormulario = L.marker(coordsIniciales, { draggable: true }).addTo(mapaSelectorFormulario);

  const actualizarInputsCoordenadas = (lat, lng) => {
    const inputLat = document.getElementById(idInputLat);
    const inputLng = document.getElementById(idInputLng);
    if (inputLat) inputLat.value = lat.toFixed(6);
    if (inputLng) inputLng.value = lng.toFixed(6);
  };

  marcadorSelectorFormulario.on("dragend", () => {
    const pos = marcadorSelectorFormulario.getLatLng();
    actualizarInputsCoordenadas(pos.lat, pos.lng);
  });

  const buscarYCentrar = async () => {
    const direccion = document.getElementById(idInputDireccion)?.value || "";
    const ciudad = document.getElementById(idSelectCiudad)?.value || "";
    const coords = await geocodificarDireccionExacta(direccion, ciudad);

    if (coords) {
      const punto = [coords.latitud, coords.longitud];
      mapaSelectorFormulario.setView(punto, 17);
      marcadorSelectorFormulario.setLatLng(punto);
      actualizarInputsCoordenadas(coords.latitud, coords.longitud);
    } else if (ciudad) {
      const base = COORDENADAS_CIUDADES[normalizarClaveCiudad(ciudad)];
      if (base) {
        mapaSelectorFormulario.setView(base, 14);
        marcadorSelectorFormulario.setLatLng(base);
        actualizarInputsCoordenadas(base[0], base[1]);
      }
    }
  };

  document.getElementById(idInputDireccion)?.addEventListener("blur", buscarYCentrar);
  document.getElementById(idSelectCiudad)?.addEventListener("change", buscarYCentrar);
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("vistaCuadricula")?.addEventListener("click", () => {
    alternarVistaCatalogo("cuadricula");
  });

  document.getElementById("avisoMapa")?.addEventListener("click", () => {
    alternarVistaCatalogo("mapa");
  });

  inicializarSelectorUbicacionFormulario();
});