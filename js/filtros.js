function esVisibleEnCatalogoPublico(prop) {
    if (!prop || !prop.titulo) return false;
    const estadoNorm = normalizarTexto(prop.estado);
    // Solo se muestran propiedades activas para clientes (UC1 / catálogo).
    // Inmuebles "En Revision", "Rechazada", "Suspendida" o "Vendida" no salen en la vitrina pública.
    return estadoNorm === "disponible" || estadoNorm === "preventa";
}

function obtenerPropiedadesFiltradas() {
    const ciudad = document.getElementById("filtroCiudad")?.value || "";
    const tipo = document.getElementById("filtroTipo")?.value || "";
    const recamarasMin = Number(document.getElementById("filtroRecamaras")?.value || 0);
    const palabra = normalizarTexto(document.getElementById("filtroPalabraClave")?.value || "");

    return estadoApp.propiedades.filter((prop) => {
        if (!esVisibleEnCatalogoPublico(prop)) {
            return false;
        }
        if (estadoApp.soloFavoritos && !estadoApp.favoritos.includes(Number(prop.id))) {
            return false;
        }
        if (estadoApp.operacion !== "Todos" && normalizarTexto(prop.operacion) !== normalizarTexto(estadoApp.operacion)) {
            return false;
        }
        if (ciudad && normalizarTexto(prop.ciudad) !== normalizarTexto(ciudad)) {
            return false;
        }
        if (tipo && normalizarTexto(prop.tipo) !== normalizarTexto(tipo)) {
            return false;
        }
        if (recamarasMin > 0 && Number(prop.recamaras) < recamarasMin) {
            return false;
        }
        if (palabra) {
            const texto = normalizarTexto(
                `${prop.titulo} ${prop.ciudad} ${prop.zona} ${prop.tipo} ${prop.descripcion} ${prop.estado}`
            );
            if (!texto.includes(palabra)) {
                return false;
            }
        }
        return true;
    });
}

function renderizarPropiedades() {
    const grid = document.getElementById("cuadriculaPropiedades");
    const emptyState = document.getElementById("estadoVacio");
    const conteo = document.getElementById("conteoResultados");
    if (!grid) return;

    const lista = obtenerPropiedadesFiltradas();
    grid.innerHTML = "";

    if (!lista.length) {
        emptyState?.classList.remove("oculto");
        if (conteo) {
            conteo.textContent = "0 propiedades coinciden - puedes guardar una alerta desde Agendar Cita";
        }
        if (typeof actualizarMarcadoresMapa === "function") {
            actualizarMarcadoresMapa([]);
        }
        return;
    }

    emptyState?.classList.add("oculto");
    if (conteo) {
        const etiquetaOperacion = estadoApp.operacion === "Todos" ? "todas las modalidades" : estadoApp.operacion;
        conteo.textContent = `Mostrando ${lista.length} ${lista.length === 1 ? "propiedad" : "propiedades"} (${etiquetaOperacion})`;
    }

    lista.forEach((prop) => {
        const esFavorito = estadoApp.favoritos.includes(Number(prop.id));
        const esRenta = normalizarTexto(prop.operacion) === "renta";
        const card = document.createElement("article");
        card.className = "tarjeta-propiedad";

        card.innerHTML = `
            <div class="imagen-propiedad">
                <img src="${prop.imagen}" alt="${prop.titulo}" loading="lazy">
                <span class="etiqueta-propiedad">${String(prop.operacion).toUpperCase()} · ${String(prop.estado).toUpperCase()}</span>
                <button class="corazon ${esFavorito ? "favorito" : ""}" title="Guardar en favoritos" onclick="alternarFavorito(${prop.id})">
                    ${esFavorito ? "♥" : "♡"}
                </button>
            </div>
            <div class="cuerpo-propiedad">
                <p class="precio">${formatearPrecio(prop.precioMXN, esRenta)}</p>
                <p class="ubicacion"> ${prop.zona}, ${prop.ciudad}</p>
                <h3 class="titulo-propiedad">${prop.titulo}</h3>
                <div class="caracteristicas">
                    <span>${prop.tipo}</span>
                    <span>${prop.recamaras} rec.</span>
                    <span>${prop.banos} baños</span>
                    <span>${prop.superficie} m²</span>
                </div>
                <p class="descripcion">${prop.descripcion}</p>
            </div>
            <div class="pie-propiedad">
                <div class="asesor">
                    <span class="avatar">${prop.iniciales}</span>
                    <span><b>${prop.asesor}</b><small>Asesor asignado</small></span>
                </div>
                <button class="boton-pequeno" onclick="abrirDetallePropiedad(${prop.id})">Ver detalle</button>
            </div>
        `;
        grid.appendChild(card);
    });

    if (typeof actualizarMarcadoresMapa === "function") {
        actualizarMarcadoresMapa(lista);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    renderizarPropiedades();

    document.querySelectorAll("#pestanasOperacion .pestana").forEach((pestana) => {
        pestana.addEventListener("click", () => {
            document.querySelectorAll("#pestanasOperacion .pestana").forEach((p) => p.classList.remove("activa"));
            pestana.classList.add("activa");
            estadoApp.operacion = pestana.dataset.operacion || "Todos";
            estadoApp.soloFavoritos = false;
            document.getElementById("mostrarFavoritos")?.classList.remove("seleccionada");
            renderizarPropiedades();
        });
    });

    document.querySelectorAll(".selector-moneda .moneda").forEach((btn) => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".selector-moneda .moneda").forEach((m) => m.classList.remove("activa"));
            btn.classList.add("activa");
            estadoApp.moneda = btn.dataset.moneda || "MXN";
            renderizarPropiedades();
        });
    });

    ["filtroCiudad", "filtroTipo", "filtroRecamaras", "filtroPalabraClave"].forEach((id) => {
        const el = document.getElementById(id);
        el?.addEventListener("input", renderizarPropiedades);
        el?.addEventListener("change", renderizarPropiedades);
    });

    document.getElementById("limpiarFiltros")?.addEventListener("click", () => {
        ["filtroCiudad", "filtroTipo", "filtroPalabraClave"].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.value = "";
        });
        const rec = document.getElementById("filtroRecamaras");
        if (rec) rec.value = "0";
        estadoApp.operacion = "Todos";
        estadoApp.soloFavoritos = false;
        document.querySelectorAll("#pestanasOperacion .pestana").forEach((p, idx) => {
            p.classList.toggle("activa", idx === 0);
        });
        document.getElementById("mostrarFavoritos")?.classList.remove("seleccionada");
        renderizarPropiedades();
        if (typeof mostrarNotificacion === "function") {
            mostrarNotificacion("Filtros restablecidos.");
        }
    });

    const activarVistaFavoritos = () => {
        estadoApp.soloFavoritos = !estadoApp.soloFavoritos;
        document.getElementById("mostrarFavoritos")?.classList.toggle("seleccionada", estadoApp.soloFavoritos);
        renderizarPropiedades();
        document.getElementById("propiedades")?.scrollIntoView({ behavior: "smooth" });
    };

    document.getElementById("mostrarFavoritos")?.addEventListener("click", activarVistaFavoritos);
    document.getElementById("atajoFavoritos")?.addEventListener("click", activarVistaFavoritos);

    document.getElementById("avisoMapa")?.addEventListener("click", () => {
        if (typeof mostrarNotificacion === "function") {
            mostrarNotificacion("Vista de mapa disponible próximamente con el catálogo de zonas.");
        }
    });
});