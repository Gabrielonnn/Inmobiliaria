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
                <p class="ubicacion"> ${formatearUbicacionPropiedad(prop)}</p>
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

function buscarPropiedadPorId(id) {
    const idNum = Number(id);
    if (Array.isArray(estadoApp?.propiedades)) {
        const encontrada = estadoApp.propiedades.find((p) => Number(p.id) === idNum);
        if (encontrada) return encontrada;
    }
    if (Array.isArray(typeof PROPIEDADES_INICIALES !== "undefined" ? PROPIEDADES_INICIALES : null)) {
        return PROPIEDADES_INICIALES.find((p) => Number(p.id) === idNum) || null;
    }
    return null;
}

function abrirModalEditarInmueblePorId(id) {
    const prop = buscarPropiedadPorId(id);
    const modal = document.getElementById("modalEditarInmueble");
    if (!modal || !prop) {
        if (typeof mostrarNotificacion === "function") {
            mostrarNotificacion("No se encontró el inmueble para editar.");
        }
        return;
    }

    const setValor = (elId, val) => {
        const el = document.getElementById(elId);
        if (el) el.value = val ?? "";
    };

    setValor("editarIdInmueble", prop.id);
    setValor("editarTituloInmueble", prop.titulo);
    setValor("editarCiudadInmueble", prop.ciudad);
    setValor("editarTipoInmueble", prop.tipo);
    setValor("editarUbicacionInmueble", prop.zona || prop.ciudad);
    setValor("editarPrecioInmueble", prop.precioMXN);
    setValor("editarEstadoInmueble", prop.estado);
    setValor("editarSuperficieInmueble", prop.superficie);
    setValor("editarHabitacionesInmueble", prop.recamaras);
    setValor("editarBanosInmueble", prop.banos);
    setValor("editarOperacionInmueble", prop.operacion);
    setValor("editarDescripcionInmueble", prop.descripcion);

    modal.dataset.idEspecificacion = prop.idEspecificacion ?? "";
    modal.showModal();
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
        activarVista("vistaInicio");
        estadoApp.soloFavoritos = !estadoApp.soloFavoritos;
        document.getElementById("mostrarFavoritos")?.classList.toggle("seleccionada", estadoApp.soloFavoritos);
        renderizarPropiedades();
        document.getElementById("propiedades")?.scrollIntoView({ behavior: "smooth" });
    };

    document.getElementById("mostrarFavoritos")?.addEventListener("click", activarVistaFavoritos);
    document.getElementById("atajoFavoritos")?.addEventListener("click", activarVistaFavoritos);

    // Delegación por si el botón "Editar inmueble" en #listaGerencia tiene data-id o data-editar-inmueble
    document.getElementById("listaGerencia")?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-editar-inmueble], [data-editar-id], .btn-editar-inmueble");
        if (!btn) return;
        const id = btn.dataset.editarInmueble || btn.dataset.editarId || btn.dataset.id || btn.closest("[data-id]")?.dataset.id;
        if (id) abrirModalEditarInmueblePorId(id);
    });

    // Guardar cambios al enviar #formularioEditarInmueble
    document.getElementById("formularioEditarInmueble")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const modal = document.getElementById("modalEditarInmueble");
        const datos = new FormData(e.target);

        const id = Number(datos.get("idInmueble"));
        const titulo = String(datos.get("titulo") || "").trim();
        const ciudad = String(datos.get("ciudad") || "").trim();
        const tipo = String(datos.get("tipoInmueble") || "Casa").trim();
        const zona = String(datos.get("ubicacion") || "").trim();
        const precioMXN = Number(datos.get("precio") || 0);
        const estado = String(datos.get("estado") || "Disponible").trim();
        const superficie = Number(datos.get("superficie") || 0);
        const recamaras = Number(datos.get("habitaciones") || 0);
        const banos = Number(datos.get("banos") || 1);
        const operacion = String(datos.get("operacion") || "Venta").trim();
        const descripcion = String(datos.get("descripcion") || "").trim();
        const idEspecificacion = modal?.dataset.idEspecificacion ? Number(modal.dataset.idEspecificacion) : null;

        if (!id || !titulo || precioMXN <= 0) {
            if (typeof mostrarNotificacion === "function") {
                mostrarNotificacion("Verifica el título y el precio del inmueble.");
            }
            return;
        }

        const direccionGuardar = zona && !normalizarTexto(titulo).includes(normalizarTexto(zona))
            ? `${titulo} · ${zona}`
            : titulo;

        if (typeof supabaseClient !== "undefined" && supabaseClient) {
            const { error: errorProp } = await supabaseClient
                .from("Propiedad")
                .update({
                    direccion: direccionGuardar,
                    precio: precioMXN,
                    estado
                })
                .eq("idPropiedad", id);

            if (errorProp) {
                console.error("Error al actualizar Propiedad:", errorProp);
                if (typeof mostrarNotificacion === "function") {
                    mostrarNotificacion(`Error al guardar inmueble: ${errorProp.message}`);
                }
                return;
            }

            if (idEspecificacion) {
                const { error: errorEspec } = await supabaseClient
                    .from("EspecificacionInmueble")
                    .update({
                        tipoInmueble: tipo,
                        superficie,
                        habitaciones: recamaras,
                        banos,
                        descripcion
                    })
                    .eq("idEspecificacion", idEspecificacion);

                if (errorEspec) {
                    console.error("Error al actualizar EspecificacionInmueble:", errorEspec);
                    if (typeof mostrarNotificacion === "function") {
                        mostrarNotificacion(`Error al guardar especificaciones: ${errorEspec.message}`);
                    }
                    return;
                }
            }
        }

        if (Array.isArray(estadoApp?.propiedades)) {
            estadoApp.propiedades = estadoApp.propiedades.map((p) => {
                if (Number(p.id) !== id) return p;
                return {
                    ...p,
                    titulo,
                    ciudad: ciudad || p.ciudad,
                    tipo,
                    zona: quitarCiudadDeZona(zona, ciudad || p.ciudad),
                    precioMXN,
                    estado,
                    superficie,
                    recamaras,
                    banos,
                    operacion,
                    descripcion
                };
            });
        }

        modal?.close();
        renderizarPropiedades();

        if (typeof cargarGerencia === "function") cargarGerencia();
        if (typeof mostrarNotificacion === "function") {
            mostrarNotificacion("Inmueble actualizado correctamente.");
        }
    });
});