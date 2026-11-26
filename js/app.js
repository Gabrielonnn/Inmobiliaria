    const CLAVES_ALMACEN = {
        favoritos: "sagi_favoritos_v1",
        citas: "sagi_citas_v1",
        valuaciones: "sagi_valuaciones_v1"
    };

    const estadoApp = {
        propiedades: [...PROPIEDADES_INICIALES],
        moneda: "MXN",
        operacion: "Todos",
        soloFavoritos: false,
        favoritos: JSON.parse(localStorage.getItem(CLAVES_ALMACEN.favoritos) || "[]"),
        citas: JSON.parse(localStorage.getItem(CLAVES_ALMACEN.citas) || "[]"),
        valuaciones: JSON.parse(localStorage.getItem(CLAVES_ALMACEN.valuaciones) || "[]"),
        clientesBD: []
    };

    function mostrarNotificacion(mensaje) {
        const toast = document.getElementById("notificacion");
        if (!toast) return;
        toast.textContent = mensaje;
        toast.classList.add("visible");
        clearTimeout(mostrarNotificacion._timer);
        mostrarNotificacion._timer = setTimeout(() => {
            toast.classList.remove("visible");
        }, 3000);
    }

    function formatearPrecio(montoMXN, esRenta = false) {
        if (estadoApp.moneda === "USD") {
            const usd = Math.round(montoMXN / TIPO_CAMBIO_USD);
            return `$${usd.toLocaleString("en-US")} USD${esRenta ? " / mes" : ""}`;
        }
        return `$${Number(montoMXN).toLocaleString("es-MX")} MXN${esRenta ? " / mes" : ""}`;
    }

    function guardarEstado() {
        localStorage.setItem(CLAVES_ALMACEN.favoritos, JSON.stringify(estadoApp.favoritos));
        localStorage.setItem(CLAVES_ALMACEN.citas, JSON.stringify(estadoApp.citas));
        localStorage.setItem(CLAVES_ALMACEN.valuaciones, JSON.stringify(estadoApp.valuaciones));
        actualizarContadoresYPanel();
    }

    async function sincronizarFavoritoSupabase(idPropiedad, agregar) {
        if (typeof supabaseClient === "undefined" || !supabaseClient) return;
        try {
            if (agregar) {
            await supabaseClient.from("Favorito").insert([{ idPropiedad: Number(idPropiedad) }]);
            } else {
            await supabaseClient.from("Favorito").delete().eq("idPropiedad", Number(idPropiedad));
            }
        } catch (err) {
            // Opcional si aún no existe la tabla Favorito en BD
        }
    }

    async function cargarFavoritosDesdeSupabase() {
        if (typeof supabaseClient === "undefined" || !supabaseClient) return null;
        try {
            const { data, error } = await supabaseClient.from("Favorito").select("*");
            if (error || !Array.isArray(data)) return null;
            return data
            .map((f) => Number(f.idPropiedad ?? f.id_propiedad ?? f.propiedad_id))
            .filter((n) => !Number.isNaN(n));
        } catch (err) {
            return null;
        }
    }

    async function alternarFavorito(idPropiedad) {
        const id = Number(idPropiedad);
        const indice = estadoApp.favoritos.indexOf(id);
        const agregar = indice === -1;

        if (agregar) {
            estadoApp.favoritos.push(id);
            mostrarNotificacion("Propiedad agregada a favoritos.");
        } else {
            estadoApp.favoritos.splice(indice, 1);
            mostrarNotificacion("Propiedad eliminada de favoritos.");
        }
        guardarEstado();
        await sincronizarFavoritoSupabase(id, agregar);
        if (typeof renderizarPropiedades === "function") renderizarPropiedades();
    }

    function prepararCitaConPropiedad(tituloPropiedad, tipoSolicitud) {
        const modalDetalle = document.getElementById("modalPropiedad");
        const modalCita = document.getElementById("modalCita");
        const selectProp = document.getElementById("propiedadCita");
        const formCita = document.getElementById("formularioCita");

        if (modalDetalle?.open) modalDetalle.close();
        if (selectProp) selectProp.value = tituloPropiedad;
        if (formCita?.elements["tipoSolicitud"]) {
            formCita.elements["tipoSolicitud"].value = tipoSolicitud;
        }
        if (modalCita) modalCita.showModal();
    }

    function abrirDetallePropiedad(idPropiedad) {
    const prop = estadoApp.propiedades.find((p) => Number(p.id) === Number(idPropiedad));
    const modal = document.getElementById("modalPropiedad");
    const contenedor = document.getElementById("detallePropiedad");
    if (!prop || !modal || !contenedor) return;

    const esRenta = prop.operacion === "Renta";
    const tituloEscapado = String(prop.titulo).replace(/'/g, "\\'");

    contenedor.innerHTML = `
        <p class="antetitulo">${prop.operacion.toUpperCase()} · ESTADO: ${prop.estado.toUpperCase()}</p>
        <h2>${prop.titulo}</h2>
        <img class="imagen-detalle" src="${prop.imagen}" alt="${prop.titulo}">
        <p class="precio" style="margin-top:14px;">${formatearPrecio(prop.precioMXN, esRenta)}</p>
        <p class="ubicacion">📍 ${prop.zona}, ${prop.ciudad}</p>
        <div class="caracteristicas">
        <span> ${prop.recamaras} recámaras</span>
        <span> ${prop.banos} baños</span>
        <span> ${prop.superficie} m²</span>
        </div>
        <p class="descripcion">${prop.descripcion}</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;">
        <button class="boton boton-dorado" onclick="prepararCitaConPropiedad('${tituloEscapado}', '${esRenta ? "Solicitud de renta" : "Visita y compra"}')">
            ${esRenta ? "Solicitar arrendamiento (UC3)" : "Agendar visita / Compra (UC1)"}
        </button>
        <button class="boton boton-contorno" onclick="alternarFavorito(${prop.id})">
            ${estadoApp.favoritos.includes(prop.id) ? "♥ En favoritos" : "♡ Guardar favorito"}
        </button>
        </div>
    `;
    modal.showModal();
    }

    function poblarSelectPropiedades() {
    const selectProp = document.getElementById("propiedadCita");
    if (!selectProp) return;
    const actual = selectProp.value;
    selectProp.innerHTML = `<option value="">Selecciona una propiedad (opcional)</option>`;
    estadoApp.propiedades.forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p.titulo;
        opt.textContent = `${p.titulo} (${p.operacion} · ${p.ciudad})`;
        selectProp.appendChild(opt);
    });
    selectProp.value = actual;
    }

    function actualizarContadoresYPanel() {
    const totalFav = estadoApp.favoritos.length;
    ["contadorFavoritos", "contadorFavoritos2", "totalFavoritos"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = totalFav;
    });

    const elCitas = document.getElementById("totalCitas");
    const elVal = document.getElementById("totalValuaciones");
    if (elCitas) elCitas.textContent = estadoApp.citas.length;
    if (elVal) elVal.textContent = estadoApp.valuaciones.length;

    const lista = document.getElementById("listaSolicitudes");
    if (!lista) return;

    if (!estadoApp.citas.length && !estadoApp.valuaciones.length) {
        lista.textContent = "Aún no hay solicitudes registradas en la base de datos.";
        return;
    }

    const items = [];
    estadoApp.citas.forEach((c, i) => {
        items.push(
        `• <b>[Cita / ${c.tipoSolicitud}]</b> #${i + 1} — ${c.nombre || "Cliente"} (${c.telefono || "S/T"})` +
        `${c.propiedad ? ` · Inmueble: <i>${c.propiedad}</i>` : ""}` +
        `${c.presupuesto ? ` · Presupuesto: $${Number(c.presupuesto).toLocaleString("es-MX")} MXN` : ""}` +
        ` · Estado: <b>${c.estado || "Pendiente de asesor / Credix SOFOM"}</b>`
        );
    });

    estadoApp.valuaciones.forEach((v, i) => {
        items.push(
        `• <b>[Consignación / ${v.modalidad}]</b> #${i + 1} — ${v.propietario} (${v.tipoInmueble} en ${v.direccion})` +
        `${v.precioPretendido ? ` · Pretendido: $${Number(v.precioPretendido).toLocaleString("es-MX")} MXN` : ""}` +
        ` · Estado: <b>${v.estado || "En revisión / Avalúo y Gerente Regional"}</b>`
        );
    });

    lista.innerHTML = items.join("<br>");
    }

    async function cargarClientesDesdeSupabase() {
    if (typeof supabaseClient === "undefined" || !supabaseClient) return [];
    try {
        const { data, error } = await supabaseClient.from("Cliente").select("*");
        if (error) {
        console.warn("Aviso al leer Cliente en Supabase:", error.message);
        return [];
        }
        return Array.isArray(data) ? data : [];
    } catch (err) {
        console.warn("Error de red al leer Cliente en Supabase:", err);
        return [];
    }
    }

    async function guardarClienteEnSupabase({ nombre, telefono, correo, direccion }) {
    if (typeof supabaseClient === "undefined" || !supabaseClient) return null;
    try {
        const { data, error } = await supabaseClient
        .from("Cliente")
        .insert([
            {
            nombre,
            telefono: telefono || null,
            correo: correo || null,
            direccion: direccion || null
            }
        ])
        .select();

        if (error) {
        console.warn("Aviso al guardar en Cliente:", error.message);
        return null;
        }
        return data?.[0] || null;
    } catch (err) {
        console.warn("Error de red al guardar en Cliente:", err);
        return null;
    }
    }

    async function cargarCitasDesdeSupabase() {
    if (typeof supabaseClient === "undefined" || !supabaseClient) return null;
    try {
        const { data, error } = await supabaseClient
        .from("OperacionInmobiliaria")
        .select("*");

        if (error || !Array.isArray(data) || data.length === 0) {
        if (error) console.warn("Aviso al leer OperacionInmobiliaria:", error.message);
        return null;
        }

        return data.map((fila, idx) => ({
        nombre: fila.nombre || fila.cliente || fila.nombreCliente || `Solicitante #${idx + 1}`,
        telefono: fila.telefono || "Sin teléfono",
        correo: fila.correo || "",
        tipoSolicitud: fila.tipoOperacion || fila.tipo_operacion || fila.tipoSolicitud || "Visita y compra",
        propiedad: fila.propiedad || fila.inmueble || "",
        presupuesto: fila.monto ?? fila.presupuesto ?? "",
        fecha: fila.fechaSolicitud || fila.fecha_solicitud || fila.fecha || "",
        estado: fila.estadoOperacion || fila.estado_operacion || fila.estado || "Pendiente de asesor / Credix SOFOM"
        }));
    } catch (err) {
        console.warn("Error de red al leer OperacionInmobiliaria:", err);
        return null;
    }
    }

    async function guardarCitaEnSupabase(cita) {
    if (typeof supabaseClient === "undefined" || !supabaseClient) return;
    try {
        const { error } = await supabaseClient
        .from("OperacionInmobiliaria")
        .insert([
            {
            tipoOperacion: cita.tipoSolicitud,
            estadoOperacion: "Pendiente",
            monto: cita.presupuesto ? Number(cita.presupuesto) : null,
            fechaSolicitud: cita.fecha || new Date().toISOString()
            }
        ]);
        if (error) {
        console.warn("Aviso al guardar en OperacionInmobiliaria:", error.message);
        }
    } catch (err) {
        console.warn("Error de red al guardar en OperacionInmobiliaria:", err);
    }
    }

    async function cargarValuacionesDesdeSupabase() {
    if (typeof supabaseClient === "undefined" || !supabaseClient) return null;
    try {
        const { data, error } = await supabaseClient
        .from("Avaluo")
        .select("*");

        if (error || !Array.isArray(data) || data.length === 0) {
        if (error) console.warn("Aviso al leer Avaluo:", error.message);
        return null;
        }

        return data.map((fila, idx) => ({
        propietario: fila.propietario || fila.cliente || `Propietario #${idx + 1}`,
        telefono: fila.telefono || "Sin teléfono",
        correo: fila.correo || "",
        direccion: fila.direccion || `Inmueble #${idx + 1}`,
        modalidad: fila.modalidad || "Venta",
        tipoInmueble: fila.tipoInmueble || fila.tipo_inmueble || fila.tipo || "Casa",
        precioPretendido: fila.valorEstimado ?? fila.valor_estimado ?? fila.precioPretendido ?? "",
        estado: fila.estado || "En revisión / Avalúo y Gerente Regional"
        }));
    } catch (err) {
        console.warn("Error de red al leer Avaluo:", err);
        return null;
    }
    }

    async function guardarValuacionEnSupabase(valuacion) {
    if (typeof supabaseClient === "undefined" || !supabaseClient) return;
    try {
        const { error } = await supabaseClient
        .from("Avaluo")
        .insert([
            {
            direccion: valuacion.direccion,
            tipoInmueble: valuacion.tipoInmueble,
            modalidad: valuacion.modalidad,
            valorEstimado: valuacion.precioPretendido ? Number(valuacion.precioPretendido) : null,
            estado: "En revisión"
            }
        ]);
        if (error) {
        console.warn("Aviso al guardar en Avaluo:", error.message);
        }
    } catch (err) {
        console.warn("Error de red al guardar en Avaluo:", err);
    }
    }

    function calcularMensualidad() {
    const precio = Number(document.getElementById("precioCredito")?.value || 0);
    const enganchePct = Number(document.getElementById("enganchePorcentaje")?.value || 0);
    const tasaAnual = Number(document.getElementById("tasaAnual")?.value || 0);
    const anios = Number(document.getElementById("plazoAnios")?.value || 15);
    const resultadoEl = document.getElementById("resultadoCredito");

    if (!resultadoEl) return;
    if (precio <= 0 || anios <= 0) {
        resultadoEl.textContent = "Ingresa un precio y plazo válidos.";
        return;
    }

    const engancheMonto = precio * (enganchePct / 100);
    const montoFinanciar = Math.max(precio - engancheMonto, 0);
    const meses = anios * 12;
    const tasaMensual = tasaAnual / 100 / 12;

    let mensualidad = 0;
    if (tasaMensual === 0) {
        mensualidad = montoFinanciar / meses;
    } else {
        const factor = Math.pow(1 + tasaMensual, meses);
        mensualidad = (montoFinanciar * (tasaMensual * factor)) / (factor - 1);
    }

    resultadoEl.textContent =
        `Mensualidad estimada: $${mensualidad.toLocaleString("es-MX", { maximumFractionDigits: 0 })} MXN ` +
        `(Enganche: $${engancheMonto.toLocaleString("es-MX", { maximumFractionDigits: 0 })} MXN · Crédito: $${montoFinanciar.toLocaleString("es-MX", { maximumFractionDigits: 0 })} MXN a ${anios} años).`;
    }

    function activarVista(idVista) {
    document.querySelectorAll(".vista-pagina").forEach((seccion) => {
        seccion.classList.toggle("oculto", seccion.id !== idVista);
    });

    document.querySelectorAll("#navegacionPrincipal a").forEach((enlace) => {
        enlace.classList.toggle("activo", enlace.dataset.irVista === idVista);
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
    }

    document.addEventListener("DOMContentLoaded", async () => {
    const botonMenu = document.getElementById("botonMenu");
    const nav = document.getElementById("navegacionPrincipal");

    if (typeof cargarPropiedadesDesdeSupabase === "function") {
        const propiedadesBD = await cargarPropiedadesDesdeSupabase();
        if (propiedadesBD && propiedadesBD.length > 0) {
        estadoApp.propiedades = propiedadesBD;
        if (typeof renderizarPropiedades === "function") {
            renderizarPropiedades();
        }
        }
    }

    estadoApp.clientesBD = await cargarClientesDesdeSupabase();

    const favoritosBD = await cargarFavoritosDesdeSupabase();
    if (favoritosBD && favoritosBD.length > 0) {
        estadoApp.favoritos = favoritosBD;
        localStorage.setItem(CLAVES_ALMACEN.favoritos, JSON.stringify(estadoApp.favoritos));
        if (typeof renderizarPropiedades === "function") {
        renderizarPropiedades();
        }
    }

    const citasBD = await cargarCitasDesdeSupabase();
    if (citasBD && citasBD.length > 0) {
        estadoApp.citas = citasBD;
        localStorage.setItem(CLAVES_ALMACEN.citas, JSON.stringify(estadoApp.citas));
    }

    const valuacionesBD = await cargarValuacionesDesdeSupabase();
    if (valuacionesBD && valuacionesBD.length > 0) {
        estadoApp.valuaciones = valuacionesBD;
        localStorage.setItem(CLAVES_ALMACEN.valuaciones, JSON.stringify(estadoApp.valuaciones));
    }

    poblarSelectPropiedades();
    actualizarContadoresYPanel();
    activarVista("vistaInicio");

    botonMenu?.addEventListener("click", () => nav?.classList.toggle("abierto"));

    document.querySelectorAll("[data-ir-vista]").forEach((elemento) => {
        elemento.addEventListener("click", (e) => {
        e.preventDefault();
        nav?.classList.remove("abierto");
        activarVista(elemento.dataset.irVista);
        });
    });

    document.querySelectorAll("[data-abrir]").forEach((btn) => {
        btn.addEventListener("click", () => {
        const modal = document.getElementById(btn.dataset.abrir);
        if (modal?.showModal) modal.showModal();
        });
    });

    document.querySelectorAll("[data-cerrar]").forEach((btn) => {
        btn.addEventListener("click", () => {
        const modal = btn.closest("dialog");
        if (modal?.close) modal.close();
        });
    });

    document.querySelectorAll("dialog.modal").forEach((modal) => {
        modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.close();
        });
    });

    document.getElementById("calcularCredito")?.addEventListener("click", calcularMensualidad);

    document.getElementById("formularioCita")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const datos = new FormData(e.target);
        const cita = {
        nombre: datos.get("nombre"),
        telefono: datos.get("telefono"),
        correo: datos.get("correo"),
        tipoSolicitud: datos.get("tipoSolicitud") || "Visita y compra",
        propiedad: datos.get("propiedad"),
        presupuesto: datos.get("presupuesto"),
        fecha: datos.get("fecha"),
        estado: "Pendiente de asesor / Credix SOFOM"
        };
        estadoApp.citas.push(cita);
        guardarEstado();
        await guardarClienteEnSupabase({
        nombre: cita.nombre,
        telefono: cita.telefono,
        correo: cita.correo,
        direccion: cita.propiedad || null
        });
        await guardarCitaEnSupabase(cita);
        e.target.reset();
        document.getElementById("modalCita")?.close();
        mostrarNotificacion("Solicitud registrada en Supabase y asignada a asesoría.");
    });

    document.getElementById("formularioValuacion")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const datos = new FormData(e.target);
        const valuacion = {
        propietario: datos.get("propietario"),
        telefono: datos.get("telefono"),
        correo: datos.get("correo"),
        direccion: datos.get("direccion"),
        modalidad: datos.get("modalidad") || "Venta",
        tipoInmueble: datos.get("tipoInmueble"),
        precioPretendido: datos.get("precioPretendido"),
        estado: "En revisión / Avalúo y Gerente Regional"
        };
        estadoApp.valuaciones.push(valuacion);
        guardarEstado();
        await guardarClienteEnSupabase({
        nombre: valuacion.propietario,
        telefono: valuacion.telefono,
        correo: valuacion.correo,
        direccion: valuacion.direccion
        });
        await guardarValuacionEnSupabase(valuacion);
        e.target.reset();
        mostrarNotificacion("Consignación enviada a Supabase para avalúo y revisión del Gerente Regional.");
    });
});