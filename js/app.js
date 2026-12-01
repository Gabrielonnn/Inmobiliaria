const estadoApp = {
    propiedades: [...PROPIEDADES_INICIALES],
    favoritos: JSON.parse(localStorage.getItem("sagi_favoritos") || "[]").map(Number),
    operacion: "Todos",
    moneda: "MXN",
    soloFavoritos: false,
    catalogos: [],
    asesores: [],
    gerentes: [],
    valuadores: [],
    financieras: [],
    personalAdmin: [],
    operaciones: [],
    avaluos: [],
    evaluaciones: []
};

const ASESORES_EQUIPO = [
    { nombre: "Usiel Garcia", iniciales: "UG" },
    { nombre: "Gabriel Romero", iniciales: "GR" },
    { nombre: "Mario Caro", iniciales: "MC" }
];

let filtroGerenciaActual = "todas";

function guardarEstadoLocal() {
    localStorage.setItem("sagi_favoritos", JSON.stringify(estadoApp.favoritos));
}

function escaparHtml(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, (caracter) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "\"": "&quot;",
        "'": "&#39;"
    })[caracter]);
}

function obtenerCategoriaGerencia(estado) {
    const estadoNormalizado = normalizarTexto(estado);
    if (estadoNormalizado.includes("rechaz")) return "rechazadas";
    if (estadoNormalizado.includes("disponible") || estadoNormalizado.includes("preventa")) {
        return "publicadas";
    }
    if (
        estadoNormalizado.includes("revision") ||
        estadoNormalizado.includes("pendiente") ||
        estadoNormalizado.includes("suspend")
    ) {
        return "revision";
    }
    return "otras";
}

function mostrarNotificacion(mensaje) {
    const toast = document.getElementById("notificacion");
    if (!toast) return;
    toast.textContent = mensaje;
    toast.classList.add("visible");
    clearTimeout(toast.temporizador);
    toast.temporizador = setTimeout(() => toast.classList.remove("visible"), 3800);
}

function formatearPrecio(mxn, esRenta = false, moneda = estadoApp.moneda) {
    const valor = moneda === "USD" ? Number(mxn) / TIPO_CAMBIO_USD : Number(mxn);
    const formato = valor.toLocaleString(moneda === "USD" ? "en-US" : "es-MX", {
        style: "currency",
        currency: moneda,
        maximumFractionDigits: 0
    });
    return esRenta ? `${formato} / mes` : `${formato} ${moneda}`;
}

function activarVista(idVista) {
    const vistaSolicitada = idVista || "vistaInicio";
    let vistaFinal = vistaSolicitada;

    if (typeof tienePermisoVista === "function" && !tienePermisoVista(vistaSolicitada)) {
        if (typeof mostrarNotificacion === "function") {
            mostrarNotificacion("Tu rol actual no tiene permisos para acceder a esa sección.");
        }
        vistaFinal = "vistaInicio";
    }

    document.querySelectorAll(".vista-pagina").forEach((seccion) => {
        seccion.classList.toggle("oculto", seccion.id !== vistaFinal);
    });

    document.querySelectorAll("#navegacionPrincipal a").forEach((enlace) => {
        enlace.classList.toggle("activo", enlace.dataset.irVista === vistaFinal);
    });

    if (typeof aplicarPermisosEnInterfaz === "function") {
        aplicarPermisosEnInterfaz();
    }

    if (vistaFinal === "vistaInicio" && typeof actualizarMapaEnVista === "function") {
        setTimeout(() => actualizarMapaEnVista(), 80);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function abrirModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    if (typeof modal.showModal === "function") {
        if (!modal.open) modal.showModal();
    } else {
        modal.setAttribute("open", "");
    }
}

function cerrarModales() {
    document.querySelectorAll("dialog.modal").forEach((modal) => {
        if (modal.open && typeof modal.close === "function") {
            modal.close();
        } else {
            modal.removeAttribute("open");
        }
    });
}

function actualizarContadores() {
    const totalFav = estadoApp.favoritos.length;
    ["contadorFavoritos", "contadorFavoritos2", "totalFavoritos"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = totalFav;
    });

    const opsCompra = estadoApp.operaciones.filter((o) => normalizarTexto(o.tipoOperacion) === "compra");
    const opsVenta = estadoApp.operaciones.filter((o) => normalizarTexto(o.tipoOperacion) === "venta");

    const citasEl = document.getElementById("totalCitas");
    const valEl = document.getElementById("totalValuaciones");
    if (citasEl) citasEl.textContent = opsCompra.length;
    if (valEl) valEl.textContent = opsVenta.length;
}

function llenarSelectPropiedades() {
    const select = document.getElementById("propiedadCita");
    if (!select) return;
    const disponibles = estadoApp.propiedades.filter((p) => {
        const est = normalizarTexto(p.estado);
        return est === "disponible" || est === "preventa";
    });
    select.innerHTML = `<option value="">Selecciona una propiedad disponible (${disponibles.length})</option>`;
    disponibles.forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = `#${p.id} · ${p.titulo} (${p.ciudad} - ${formatearPrecio(p.precioMXN)})`;
        select.appendChild(opt);
    });
}

function alternarFavorito(id) {
    const numId = Number(id);
    const existe = estadoApp.favoritos.includes(numId);
    estadoApp.favoritos = existe
        ? estadoApp.favoritos.filter((x) => x !== numId)
        : [...estadoApp.favoritos, numId];
    guardarEstadoLocal();
    actualizarContadores();
    if (typeof renderizarPropiedades === "function") renderizarPropiedades();
    mostrarNotificacion(existe ? "Propiedad quitada de favoritos." : "Propiedad guardada en favoritos.");
}

function abrirDetallePropiedad(id) {
    const prop = estadoApp.propiedades.find((p) => Number(p.id) === Number(id));
    if (!prop) return;
    const esRenta = normalizarTexto(prop.operacion) === "renta";
    const contenedor = document.getElementById("detallePropiedad");
    if (contenedor) {
        contenedor.innerHTML = `
            <img class="imagen-modal" src="${prop.imagen}" alt="${prop.titulo}">
            <p class="antetitulo">${prop.operacion} · ${prop.estado} · ${prop.ciudad}</p>
            <h2>${prop.titulo}</h2>
            <p class="precio">${formatearPrecio(prop.precioMXN, esRenta)}</p>
            <p>📍 ${formatearUbicacionPropiedad(prop)}</p>
            <p>${prop.descripcion}</p>
            <div class="caracteristicas">
                <span>${prop.tipo}</span>
                <span>${prop.recamaras} recámaras</span>
                <span>${prop.banos} baños</span>
                <span>${prop.superficie} m²</span>
            </div>
            <p>Asesor responsable: <b>${prop.asesor}</b>${prop.valuadorNombre ? ` · Valuador: <b>${prop.valuadorNombre}</b>` : ""}</p>
            <div class="acciones-modal">
                <button class="boton boton-dorado" onclick="iniciarCitaPropiedad(${prop.id})">Iniciar Compra / Solicitar Crédito SOFOM</button>
                <button class="boton boton-contorno" onclick="alternarFavorito(${prop.id})">♡ Favorito</button>
            </div>
        `;
    }
    abrirModal("modalPropiedad");
}

function iniciarCitaPropiedad(idPropiedad) {
    cerrarModales();
    llenarSelectPropiedades();
    const select = document.getElementById("propiedadCita");
    if (select) select.value = String(idPropiedad);
    abrirModal("modalCita");
}

async function subirImagenPropiedadASupabase(archivo) {
    if (!archivo) {
        return "imagenes/id_1_2.jpg";
    }

    if (typeof supabaseClient === "undefined" || !supabaseClient?.storage) {
        throw new Error("Supabase Storage no está disponible.");
    }

    const blobComprimido = await new Promise((resolve) => {
        const lector = new FileReader();
        lector.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
                const maxAncho = 900;
                const escala = img.width > maxAncho ? maxAncho / img.width : 1;
                const canvas = document.createElement("canvas");
                canvas.width = Math.round(img.width * escala);
                canvas.height = Math.round(img.height * escala);
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                canvas.toBlob((blob) => resolve(blob || archivo), "image/jpeg", 0.8);
            };
            img.onerror = () => resolve(archivo);
            img.src = String(ev.target?.result || "");
        };
        lector.onerror = () => resolve(archivo);
        lector.readAsDataURL(archivo);
    });

    const nombreUnico = `uc2_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.jpg`;

    const { error: errUpload } = await supabaseClient
        .storage
        .from("propiedades")
        .upload(nombreUnico, blobComprimido, {
            contentType: "image/jpeg",
            upsert: false
        });

    if (errUpload) {
        throw new Error(`Error al subir foto a Storage: ${errUpload.message}`);
    }

    const { data: publicData } = supabaseClient
        .storage
        .from("propiedades")
        .getPublicUrl(nombreUnico);

    return publicData?.publicUrl || "imagenes/id_1_2.jpg";
}

async function subirPdfDocumentacionASupabase(archivo) {
    if (!archivo) {
        throw new Error("Adjunta el PDF con la documentación de la casa.");
    }
    if (archivo.type !== "application/pdf" && !archivo.name.toLowerCase().endsWith(".pdf")) {
        throw new Error("El archivo de documentación debe estar en formato PDF.");
    }
    if (archivo.size > 10 * 1024 * 1024) {
        throw new Error("El PDF de documentación no puede exceder 10 MB.");
    }
    if (typeof supabaseClient === "undefined" || !supabaseClient?.storage) {
        throw new Error("Supabase Storage no está disponible.");
    }

    const nombreLimpio = archivo.name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9._-]/g, "_");
    const nombreUnico = `uc2/documentacion_${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${nombreLimpio}`;

    const { error: errUpload } = await supabaseClient
        .storage
        .from("propiedades")
        .upload(nombreUnico, archivo, {
            contentType: "application/pdf",
            upsert: false
        });

    if (errUpload) {
        throw new Error(`Error al subir el PDF: ${errUpload.message}`);
    }

    return nombreUnico;
}

async function cargarCatalogosYActoresDesdeSupabase() {
    if (typeof supabaseClient === "undefined" || !supabaseClient) return;
    try {
        const [
            resCat,
            resAse,
            resGer,
            resVal,
            resFin,
            resPer,
            resOps,
            resAva,
            resEva
        ] = await Promise.all([
            supabaseClient.from("CatalogoDePropiedades").select("*"),
            supabaseClient.from("AsesorInmobiliario").select("*"),
            supabaseClient.from("GerenteRegional").select("*"),
            supabaseClient.from("Valuador").select("*"),
            supabaseClient.from("FinancieraCredix").select("*"),
            supabaseClient.from("PersonalAdministrativo").select("*"),
            supabaseClient.from("OperacionInmobiliaria").select(`
                idOperacion, folio, fechaInicio, tipoOperacion, estadoOperacion,
                idCliente, idAsesor, idGerente, idPropiedad, idEvaluacion,
                Cliente ( idCliente, nombre, telefono, correo, direccion ),
                AsesorInmobiliario ( idAsesor, nombre ),
                GerenteRegional ( idGerente, nombre, zonaAsignada ),
                Propiedad ( idPropiedad, direccion, precio, estado, idValuador ),
                EvaluacionCrediticia ( idEvaluacion, folioEvaluacion, dictamen, montoAutorizado )
            `).order("idOperacion", { ascending: false }),
            supabaseClient.from("Avaluo").select(`
                idAvaluo, idPropiedad, idValuador, folioAvaluo, fechaAvaluo, valorComercial, observaciones,
                Valuador ( idValuador, nombre, cedulaProfesional )
            `).order("idAvaluo", { ascending: false }),
            supabaseClient.from("EvaluacionCrediticia").select("*").order("idEvaluacion", { ascending: false })
        ]);

        if (resCat.data) estadoApp.catalogos = resCat.data;
        if (resAse.data) estadoApp.asesores = resAse.data;
        if (resGer.data) estadoApp.gerentes = resGer.data;
        if (resVal.data) estadoApp.valuadores = resVal.data;
        if (resFin.data) estadoApp.financieras = resFin.data;
        if (resPer.data) estadoApp.personalAdmin = resPer.data;
        if (resOps.data) estadoApp.operaciones = resOps.data;
        if (resAva.data) estadoApp.avaluos = resAva.data;
        if (resEva.data) estadoApp.evaluaciones = resEva.data;
    } catch (err) {
        console.warn("Error al sincronizar catálogos y operaciones:", err);
    }
}

async function recargarTodoDesdeSupabase() {
    const propsRemotas = await cargarPropiedadesDesdeSupabase();
    if (Array.isArray(propsRemotas) && propsRemotas.length > 0) {
        estadoApp.propiedades = propsRemotas;
    }
    await cargarCatalogosYActoresDesdeSupabase();
    if (typeof cargarContratosDesdeSupabase === "function") {
        await cargarContratosDesdeSupabase();
    }
    actualizarContadores();
    llenarSelectPropiedades();
    if (typeof renderizarPropiedades === "function") renderizarPropiedades();
    renderizarPanelSofom();
    renderizarPanelGerencia();
    renderizarAsesores();
    if (typeof renderizarRecordatorios === "function") renderizarRecordatorios();
    if (typeof renderizarContratos === "function") renderizarContratos();
}

function renderizarAsesores() {
    const contenedor = document.getElementById("listaAsesores");
    if (!contenedor) return;

    const tarjetas = ASESORES_EQUIPO.map((asesor, indice) => {
        const propiedades = estadoApp.propiedades.filter(
            (prop) => normalizarTexto(prop.asesor) === normalizarTexto(asesor.nombre)
        );
        const ciudades = [...new Set(propiedades.map((prop) => prop.ciudad).filter(Boolean))]
            .sort((a, b) => a.localeCompare(b, "es"));

        const tarjeta = document.createElement("article");
        tarjeta.className = "tarjeta-asesor-detalle";

        const ficha = document.createElement("div");
        ficha.className = "ficha-asesor";

        const avatar = document.createElement("span");
        avatar.className = `avatar retrato-asesor-${indice + 1}`;
        avatar.textContent = asesor.iniciales;

        const info = document.createElement("span");
        const nombre = document.createElement("b");
        nombre.textContent = asesor.nombre;
        const puesto = document.createElement("small");
        puesto.textContent = ciudades.length ? `Asesor inmobiliario · ${ciudades.join(" y ")}` : "Asesor inmobiliario";
        info.append(nombre, puesto);
        ficha.append(avatar, info);

        const descripcion = document.createElement("p");
        descripcion.className = "descripcion";
        descripcion.textContent = `Acompañamiento en visitas, avalúos, crédito Credix SOFOM y cierre (${propiedades.length} ${propiedades.length === 1 ? "inmueble" : "inmuebles"} asignados).`;

        const pie = document.createElement("div");
        pie.className = "pie-asesor-tarjeta";

        const etiqueta = document.createElement("span");
        etiqueta.className = "tipo-etiqueta";
        etiqueta.textContent = "Equipo Sagi";

        const boton = document.createElement("button");
        boton.className = "boton-pequeno";
        boton.type = "button";
        boton.textContent = "Agendar cita";
        boton.addEventListener("click", () => abrirModal("modalCita"));

        pie.append(etiqueta, boton);
        tarjeta.append(ficha, descripcion, pie);
        return tarjeta;
    });

    contenedor.replaceChildren(...tarjetas);
}

async function obtenerOCrearCliente({ nombre, telefono, correo, direccion }) {
    if (correo) {
        const { data: existentes } = await supabaseClient
            .from("Cliente")
            .select("*")
            .eq("correo", correo)
            .limit(1);
        if (Array.isArray(existentes) && existentes.length > 0) {
            return existentes[0];
        }
    }

    const { data, error } = await supabaseClient
        .from("Cliente")
        .insert([{
            nombre,
            telefono: telefono || null,
            correo: correo || null,
            direccion: direccion || "Sin dirección especificada"
        }])
        .select()
        .single();

    if (error) throw error;
    return data;
}

async function registrarConsignacionUC2(datosForm) {
    const cliente = await obtenerOCrearCliente({
        nombre: datosForm.propietario,
        telefono: datosForm.telefono,
        correo: datosForm.correo,
        direccion: datosForm.direccion
    });

    const catEncontrado = estadoApp.catalogos.find(
        (c) => normalizarTexto(c.nombreRegion) === normalizarTexto(datosForm.ciudad)
    ) || estadoApp.catalogos[0];

    const idCatalogo = catEncontrado?.idCatalogo || 1;
    const idAsesor = estadoApp.asesores[0]?.idAsesor || 1;
    const idGerente = estadoApp.gerentes[0]?.idGerente || 1;
    const idValuador = estadoApp.valuadores[0]?.idValuador || 1;

    const { data: espec, error: errEspec } = await supabaseClient
        .from("EspecificacionInmueble")
        .insert([{
            tipoInmueble: datosForm.tipoInmueble,
            superficie: Number(datosForm.superficie || 180),
            habitaciones: Number(datosForm.habitaciones || 3),
            banos: Number(datosForm.banos || 2),
            descripcion: datosForm.descripcion
        }])
        .select()
        .single();
    if (errEspec) throw errEspec;

    const direccionCompleta = `${datosForm.direccion} · ${datosForm.ciudad}`;
    const { data: propNueva, error: errProp } = await supabaseClient
        .from("Propiedad")
        .insert([{
            idCatalogo,
            idEspecificacion: espec.idEspecificacion,
            idValuador,
            direccion: direccionCompleta,
            precio: Number(datosForm.precioPretendido || 0),
            estado: "En Revision"
        }])
        .select()
        .single();
    if (errProp) throw errProp;

    const { error: errDocumento } = await supabaseClient
        .from("DocumentacionPropiedad")
        .insert([{
            idPropiedad: propNueva.idPropiedad,
            nombreArchivo: datosForm.archivoPdf.name,
            rutaArchivo: datosForm.documentacionPdf,
            tamanoBytes: datosForm.archivoPdf.size
        }]);
    if (errDocumento) throw errDocumento;

    const { error: errFoto } = await supabaseClient.from("FotografiaPropiedad").insert([{
        idPropiedad: propNueva.idPropiedad,
        urlFotografia: datosForm.imagen || "imagenes/id_1_2.jpg"
    }]);
    if (errFoto) throw errFoto;

    const folio = `VTA-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
    const hoy = new Date().toISOString().slice(0, 10);

    const { error: errOp } = await supabaseClient
        .from("OperacionInmobiliaria")
        .insert([{
            folio,
            fechaInicio: hoy,
            tipoOperacion: "Venta",
            estadoOperacion: "Pendiente de Avalúo (UC2)",
            idCliente: cliente.idCliente,
            idAsesor,
            idGerente,
            idPropiedad: propNueva.idPropiedad,
            idEvaluacion: null
        }]);
    if (errOp) throw errOp;

    return { folio, idPropiedad: propNueva.idPropiedad };
}

async function registrarSolicitudCompraUC1(datosForm) {
    const cliente = await obtenerOCrearCliente({
        nombre: datosForm.nombre,
        telefono: datosForm.telefono,
        correo: datosForm.correo,
        direccion: datosForm.direccion
    });

    const idPropiedad = Number(datosForm.propiedad) || estadoApp.propiedades[0]?.id || 1;
    const idAsesor = estadoApp.asesores[0]?.idAsesor || 1;
    const idGerente = estadoApp.gerentes[0]?.idGerente || 1;
    const folio = `CMP-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
    const fechaInicio = datosForm.fecha || new Date().toISOString().slice(0, 10);

    const estadoInicial = datosForm.tipoSolicitud.includes("SOFOM")
        ? "En Evaluación Crediticia Credix SOFOM"
        : "Visita Agendada / Intención de Compra";

    const { error } = await supabaseClient
        .from("OperacionInmobiliaria")
        .insert([{
            folio,
            fechaInicio,
            tipoOperacion: "Compra",
            estadoOperacion: estadoInicial,
            idCliente: cliente.idCliente,
            idAsesor,
            idGerente,
            idPropiedad,
            idEvaluacion: null
        }]);

    if (error) throw error;
    return { folio };
}

function abrirModalAvaluo(idPropiedad, idOperacion) {
    const prop = estadoApp.propiedades.find((p) => Number(p.id) === Number(idPropiedad));
    const form = document.getElementById("formularioAvaluoModal");
    if (!form || !prop) return;

    form.idPropiedad.value = prop.id;
    form.idOperacion.value = idOperacion || "";
    form.folioAvaluo.value = `AVL-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
    form.valorComercial.value = prop.precioMXN;

    const info = document.getElementById("infoPropiedadAvaluo");
    if (info) {
        info.textContent = `Inmueble #${prop.id}: ${prop.titulo} (${prop.ciudad}) · Precio pretendido: ${formatearPrecio(prop.precioMXN)}`;
    }

    const selectVal = document.getElementById("selectValuadorAvaluo");
    if (selectVal) {
        selectVal.innerHTML = estadoApp.valuadores.map(
            (v) => `<option value="${v.idValuador}">${v.nombre} (${v.cedulaProfesional})</option>`
        ).join("") || `<option value="1">Arq. Héctor Solís</option>`;
    }

    abrirModal("modalAvaluo");
}

function abrirModalEdicionPropiedad(idPropiedad) {
    const propiedad = estadoApp.propiedades.find((prop) => Number(prop.id) === Number(idPropiedad));
    const formulario = document.getElementById("formularioEditarPropiedad");
    if (!propiedad || !formulario) return;

    if (!propiedad.idEspecificacion) {
        mostrarNotificacion("Esta propiedad de demostración no está guardada en Supabase y no se puede editar.");
        return;
    }

    const campos = formulario.elements;
    campos.namedItem("idPropiedad").value = propiedad.id;
    campos.namedItem("idEspecificacion").value = propiedad.idEspecificacion;
    campos.namedItem("titulo").value = propiedad.titulo || "";
    campos.namedItem("zona").value = propiedad.zona || "";
    campos.namedItem("ciudad").value = propiedad.ciudad || "";
    campos.namedItem("tipoInmueble").value = propiedad.tipo || "Casa";
    campos.namedItem("precio").value = propiedad.precioMXN || "";
    campos.namedItem("superficie").value = propiedad.superficie || "";
    campos.namedItem("habitaciones").value = propiedad.recamaras ?? 0;
    campos.namedItem("banos").value = propiedad.banos || "";
    campos.namedItem("descripcion").value = propiedad.descripcion || "";
    campos.namedItem("archivoImagen").value = "";

    const preview = document.getElementById("previewImagenEdicion");
    if (preview) {
        preview.src = propiedad.imagen || "";
        preview.classList.toggle("oculto", !propiedad.imagen);
    }

    abrirModal("modalEditarPropiedad");
}

async function dictaminarGerenciaUC2(idPropiedad, idOperacion, aprobar) {
    try {
        const nuevoEstadoProp = aprobar ? "Disponible" : "Rechazada";
        const nuevoEstadoOp = aprobar
            ? "Publicada en Catálogo (Aprobada por Gerencia)"
            : "Rechazada por Gerencia Regional";

        const { error: errProp } = await supabaseClient
            .from("Propiedad")
            .update({ estado: nuevoEstadoProp })
            .eq("idPropiedad", Number(idPropiedad));
        if (errProp) throw errProp;

        if (idOperacion) {
            await supabaseClient
                .from("OperacionInmobiliaria")
                .update({ estadoOperacion: nuevoEstadoOp })
                .eq("idOperacion", Number(idOperacion));
        }

        await recargarTodoDesdeSupabase();
        mostrarNotificacion(
            aprobar
                ? "Gerencia aprobó el inmueble: ya está PUBLICADO como Disponible en el catálogo."
                : "Gerencia rechazó la publicación: el inmueble permanece fuera del catálogo."
        );
    } catch (err) {
        console.error(err);
        mostrarNotificacion("Error al actualizar dictamen de Gerencia en Supabase.");
    }
}

function abrirModalSofom(idOperacion) {
    const op = estadoApp.operaciones.find((o) => Number(o.idOperacion) === Number(idOperacion));
    const form = document.getElementById("formularioSofomModal");
    if (!form || !op) return;

    const cliente = extraerPrimerElemento(op.Cliente);
    const prop = extraerPrimerElemento(op.Propiedad);

    form.idOperacion.value = op.idOperacion;
    form.folioEvaluacion.value = `CRX-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
    form.montoAutorizado.value = Math.round(Number(prop?.precio || 2500000) * 0.8);

    const info = document.getElementById("infoOperacionSofom");
    if (info) {
        info.textContent = `Folio ${op.folio} · Comprador: ${cliente?.nombre || "Cliente"} · Propiedad: ${prop?.direccion || "Inmueble"}`;
    }

    abrirModal("modalSofom");
}

function renderizarPanelSofom() {
    const contenedor = document.getElementById("listaSolicitudes");
    if (!contenedor) return;

    const compras = estadoApp.operaciones.filter(
        (o) => normalizarTexto(o.tipoOperacion) === "compra"
    );

    if (!compras.length) {
        contenedor.innerHTML = `<p>No hay solicitudes de compra (UC1) registradas todavía. Usa "Agendar Cita (UC1)" para crear una.</p>`;
        return;
    }

    contenedor.innerHTML = compras.map((op) => {
        const cliente = extraerPrimerElemento(op.Cliente);
        const prop = extraerPrimerElemento(op.Propiedad);
        const evalCred = extraerPrimerElemento(op.EvaluacionCrediticia);
        const asesor = extraerPrimerElemento(op.AsesorInmobiliario);

        return `
            <article class="tarjeta-solicitud">
                <div>
                    <p class="antetitulo">${op.folio} · INICIO: ${op.fechaInicio}</p>
                    <h4>${cliente?.nombre || "Comprador"} — ${prop?.direccion || "Propiedad"}</h4>
                    <p>Precio inmueble: <b>${formatearPrecio(prop?.precio || 0)}</b> · Asesor: ${asesor?.nombre || "Usiel Garcia"}</p>
                    <p>Estado operación: <b>${op.estadoOperacion}</b></p>
                    ${evalCred
                        ? `<p>Dictamen Credix SOFOM (<b>${evalCred.folioEvaluacion}</b>): <b>${evalCred.dictamen}</b> · Monto autorizado: <b>${formatearPrecio(evalCred.montoAutorizado)}</b></p>`
                        : `<p class="texto-tenue">Sin dictamen de Financiera Credix SOFOM emitido aún.</p>`
                    }
                </div>
                <div class="acciones-modal">
                    <button class="boton boton-dorado" onclick="abrirModalSofom(${op.idOperacion})">Dictaminar Crédito SOFOM</button>
                    <button class="boton boton-contorno" onclick="abrirModalContratoDesdeOperacion(${op.idOperacion})">Notaría / Contrato / Pago</button>
                </div>
            </article>
        `;
    }).join("");
}

function renderizarPanelGerencia() {
    const contenedor = document.getElementById("listaGerencia");
    if (!contenedor) return;

    const opsVenta = estadoApp.operaciones.filter(
        (o) => normalizarTexto(o.tipoOperacion) === "venta"
    );
    const conteos = {
        todas: estadoApp.propiedades.length,
        revision: estadoApp.propiedades.filter((prop) => obtenerCategoriaGerencia(prop.estado) === "revision").length,
        publicadas: estadoApp.propiedades.filter((prop) => obtenerCategoriaGerencia(prop.estado) === "publicadas").length,
        rechazadas: estadoApp.propiedades.filter((prop) => obtenerCategoriaGerencia(prop.estado) === "rechazadas").length
    };
    const elementoPendientes = document.getElementById("gerenciaPendientes");
    const elementoTotal = document.getElementById("gerenciaTotalPropiedades");
    if (elementoPendientes) elementoPendientes.textContent = conteos.revision;
    if (elementoTotal) elementoTotal.textContent = estadoApp.propiedades.length;

    Object.entries(conteos).forEach(([categoria, total]) => {
        const contador = document.getElementById(`gerenciaCount${categoria[0].toUpperCase()}${categoria.slice(1)}`);
        if (contador) contador.textContent = total;
    });
    document.querySelectorAll("[data-filtro-gerencia]").forEach((boton) => {
        const activo = boton.dataset.filtroGerencia === filtroGerenciaActual;
        boton.classList.toggle("activo", activo);
        boton.setAttribute("aria-pressed", String(activo));
    });

    const propiedadesVisibles = estadoApp.propiedades.filter(
        (prop) => filtroGerenciaActual === "todas" ||
            obtenerCategoriaGerencia(prop.estado) === filtroGerenciaActual
    );
    if (!propiedadesVisibles.length) {
        const mensajes = {
            todas: "No hay propiedades registradas en Gerencia.",
            revision: "No hay inmuebles pendientes de revisión.",
            publicadas: "Todavía no hay inmuebles publicados.",
            rechazadas: "No hay inmuebles rechazados."
        };
        contenedor.innerHTML = `<p class="estado-vacio">${mensajes[filtroGerenciaActual] || mensajes.todas}</p>`;
        return;
    }

    contenedor.innerHTML = propiedadesVisibles.map((prop) => {
        const opAsociada = opsVenta.find((o) => Number(o.idPropiedad) === Number(prop.id));
        const avaluo = estadoApp.avaluos.find((a) => Number(a.idPropiedad) === Number(prop.id));
        const cliente = extraerPrimerElemento(opAsociada?.Cliente);
        const estado = String(prop.estado || "Sin estado");
        const estadoNormalizado = normalizarTexto(estado);
        const claseEstado = estadoNormalizado.includes("revision")
            || estadoNormalizado.includes("suspend")
            ? "pendiente"
            : estadoNormalizado.includes("rechaz")
                ? "rechazada"
                : estadoNormalizado.includes("disponible") || estadoNormalizado.includes("preventa")
                ? "publicada"
                : estadoNormalizado.includes("vendida")
                    ? "cerrada"
                    : "neutral";
        const idOperacion = Number(opAsociada?.idOperacion);
        const argumentoOperacion = Number.isFinite(idOperacion) ? idOperacion : "null";
        const botonEditar = prop.idEspecificacion
            ? `<button type="button" class="boton boton-contorno" onclick="abrirModalEdicionPropiedad(${Number(prop.id)})">Editar inmueble</button>`
            : "";

        return `
            <article class="tarjeta-solicitud tarjeta-gerencia">
                <div class="contenido-solicitud-gerencia">
                    <div class="cabecera-solicitud-gerencia">
                        <span class="folio-gerencia">INMUEBLE #${escaparHtml(prop.id)}</span>
                        <span class="estado-gerencia estado-gerencia-${claseEstado}">${escaparHtml(estado)}</span>
                    </div>
                    <h4>${escaparHtml(prop.titulo)} <span>· ${escaparHtml(prop.ciudad)}</span></h4>
                    <p class="ubicacion-gerencia">${escaparHtml(prop.zona || "Zona por confirmar")}</p>
                    <div class="datos-solicitud-gerencia">
                        <div><small>Precio pretendido</small><strong>${formatearPrecio(prop.precioMXN, false, "MXN")}</strong></div>
                        <div><small>Propietario</small><strong>${escaparHtml(cliente?.nombre || "Sin asignar")}</strong></div>
                    </div>
                    ${avaluo
                        ? `<p class="detalle-avaluo">Avalúo <b>${escaparHtml(avaluo.folioAvaluo)}</b> · Valor comercial <b>${formatearPrecio(avaluo.valorComercial, false, "MXN")}</b><br><small>${escaparHtml(avaluo.observaciones || "")}</small></p>`
                        : `<p class="texto-tenue">Avalúo pendiente o no registrado.</p>`
                    }
                    <div class="acciones-modal">
                        ${botonEditar}
                        <button type="button" class="boton boton-contorno" onclick="abrirModalAvaluo(${Number(prop.id)}, ${argumentoOperacion})">Registrar Avalúo</button>
                        <button type="button" class="boton boton-dorado" onclick="dictaminarGerenciaUC2(${Number(prop.id)}, ${argumentoOperacion}, true)">Aprobar y Publicar</button>
                        <button type="button" class="boton boton-contorno" onclick="dictaminarGerenciaUC2(${Number(prop.id)}, ${argumentoOperacion}, false)">Rechazar</button>
                    </div>
                </div>
            </article>
        `;
    }).join("");
}

function calcularSimuladorCredito() {
    const precio = Number(document.getElementById("precioCredito")?.value || 0);
    const enganchePct = Number(document.getElementById("enganchePorcentaje")?.value || 0);
    const tasaAnual = Number(document.getElementById("tasaAnual")?.value || 0);
    const anios = Number(document.getElementById("plazoAnios")?.value || 15);
    const salida = document.getElementById("resultadoCredito");
    if (!salida) return;

    if (precio <= 0 || anios <= 0) {
        salida.textContent = "Ingresa un precio y plazo válidos.";
        return;
    }

    const montoCredito = precio * (1 - Math.min(Math.max(enganchePct, 0), 99) / 100);
    const meses = anios * 12;
    const tasaMensual = tasaAnual / 100 / 12;

    const mensualidad = tasaMensual > 0
        ? (montoCredito * tasaMensual) / (1 - Math.pow(1 + tasaMensual, -meses))
        : montoCredito / meses;

    const formato = (n) => n.toLocaleString("es-MX", {
        style: "currency",
        currency: "MXN",
        maximumFractionDigits: 0
    });

    salida.textContent = `Mensualidad estimada: ${formato(mensualidad)} · Financiamiento: ${formato(montoCredito)}`;
}

document.addEventListener("DOMContentLoaded", async () => {
    document.getElementById("botonMenu")?.addEventListener("click", () => {
        document.getElementById("navegacionPrincipal")?.classList.toggle("abierto");
    });

    document.querySelectorAll("[data-ir-vista]").forEach((el) => {
        el.addEventListener("click", (e) => {
            e.preventDefault();
            activarVista(el.dataset.irVista);
        });
    });

    document.querySelectorAll("[data-abrir]").forEach((btn) => {
        btn.addEventListener("click", () => {
            abrirModal(btn.dataset.abrir);
        });
    });

    document.querySelectorAll("[data-cerrar]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const modal = btn.closest("dialog");
            if (modal && typeof modal.close === "function" && modal.open) {
                modal.close();
            } else if (modal) {
                modal.removeAttribute("open");
            }
        });
    });

    document.querySelectorAll("[data-filtro-gerencia]").forEach((boton) => {
        boton.addEventListener("click", () => {
            filtroGerenciaActual = boton.dataset.filtroGerencia || "todas";
            renderizarPanelGerencia();
        });
    });

    document.getElementById("calcularCredito")?.addEventListener("click", calcularSimuladorCredito);
    calcularSimuladorCredito();

    document.getElementById("inputImagenValuacion")?.addEventListener("change", (e) => {
        const archivo = e.target.files?.[0];
        const preview = document.getElementById("previewImagenValuacion");
        if (!preview) return;
        if (!archivo) {
            preview.classList.add("oculto");
            preview.removeAttribute("src");
            return;
        }
        preview.src = URL.createObjectURL(archivo);
        preview.classList.remove("oculto");
    });

    document.getElementById("inputPdfValuacion")?.addEventListener("change", (e) => {
        const archivo = e.target.files?.[0];
        const mensaje = document.getElementById("nombrePdfValuacion");
        if (!mensaje) return;
        if (!archivo) {
            mensaje.classList.add("oculto");
            mensaje.textContent = "";
            return;
        }
        const esPdf = archivo.type === "application/pdf" || archivo.name.toLowerCase().endsWith(".pdf");
        if (!esPdf) {
            e.target.value = "";
            mensaje.textContent = "Selecciona un archivo PDF válido.";
            mensaje.classList.remove("oculto");
            return;
        }
        if (archivo.size > 10 * 1024 * 1024) {
            e.target.value = "";
            mensaje.textContent = "El PDF no puede exceder 10 MB.";
            mensaje.classList.remove("oculto");
            return;
        }
        mensaje.textContent = `PDF seleccionado: ${archivo.name}`;
        mensaje.classList.remove("oculto");
    });

    document.getElementById("inputImagenEdicion")?.addEventListener("change", (e) => {
        const archivo = e.target.files?.[0];
        const preview = document.getElementById("previewImagenEdicion");
        if (!preview) return;
        if (!archivo) {
            preview.classList.add("oculto");
            preview.removeAttribute("src");
            return;
        }
        preview.src = URL.createObjectURL(archivo);
        preview.classList.remove("oculto");
    });

    document.getElementById("formularioEditarPropiedad")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const form = e.target;
        const datos = Object.fromEntries(new FormData(form).entries());

        const idPropiedad = Number(datos.idPropiedad);
        const idEspecificacion = Number(datos.idEspecificacion);
        const propActual = estadoApp.propiedades.find((p) => Number(p.id) === idPropiedad);

        if (!idPropiedad) {
            mostrarNotificacion("No se encontró el ID de la propiedad.");
            return;
        }

        try {
            const titulo = String(datos.titulo || "").trim();
            const zona = String(datos.zona || "").trim();
            const ciudad = String(datos.ciudad || propActual?.ciudad || "Mazatlán").trim();
            const precio = Number(datos.precio || 0);
            const tipoInmueble = String(datos.tipoInmueble || "Casa").trim();
            const superficie = Number(datos.superficie || 0);
            const habitaciones = Number(datos.habitaciones || 0);
            const banos = Number(datos.banos || 1);
            const descripcion = String(datos.descripcion || "").trim();

            const direccionCompleta = zona ? `${titulo} · ${zona}` : titulo;
            const actualizacionPropiedad = {
                direccion: direccionCompleta,
                precio
            };

            const catalogoSeleccionado = estadoApp.catalogos.find(
                (c) => normalizarTexto(c.nombreRegion) === normalizarTexto(ciudad)
            );
            if (catalogoSeleccionado?.idCatalogo) {
                actualizacionPropiedad.idCatalogo = catalogoSeleccionado.idCatalogo;
            }

            const { error: errProp } = await supabaseClient
                .from("Propiedad")
                .update(actualizacionPropiedad)
                .eq("idPropiedad", idPropiedad);
            if (errProp) throw errProp;

            if (idEspecificacion) {
                const { error: errEspec } = await supabaseClient
                    .from("EspecificacionInmueble")
                    .update({
                        tipoInmueble,
                        superficie,
                        habitaciones,
                        banos,
                        descripcion
                    })
                    .eq("idEspecificacion", idEspecificacion);
                if (errEspec) throw errEspec;
            }

            const archivoNuevaFoto = form.elements.namedItem("archivoImagen")?.files?.[0];
            if (archivoNuevaFoto) {
                const urlFoto = await subirImagenPropiedadASupabase(archivoNuevaFoto);
                if (propActual?.idFotografia) {
                    const { error: errFoto } = await supabaseClient
                        .from("FotografiaPropiedad")
                        .update({ urlFotografia: urlFoto })
                        .eq("idFotografia", Number(propActual.idFotografia));
                    if (errFoto) throw errFoto;
                } else {
                    const { error: errFotoIns } = await supabaseClient
                        .from("FotografiaPropiedad")
                        .insert([{
                            idPropiedad,
                            urlFotografia: urlFoto
                        }]);
                    if (errFotoIns) throw errFotoIns;
                }
            }

            cerrarModales();
            await recargarTodoDesdeSupabase();
            mostrarNotificacion("Inmueble actualizado correctamente en Supabase.");
        } catch (err) {
            console.error("Error al editar inmueble:", err);
            mostrarNotificacion(err.message || "Error al guardar los cambios del inmueble.");
        }
    });

    document.getElementById("formularioValuacion")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const form = e.target;
        const datos = Object.fromEntries(new FormData(form).entries());
        const archivo = form.elements.namedItem("archivoImagen")?.files?.[0];
        const archivoPdf = form.elements.namedItem("archivoPdf")?.files?.[0];

        try {
            const urlImagen = await subirImagenPropiedadASupabase(archivo);
            const urlPdf = await subirPdfDocumentacionASupabase(archivoPdf);
            const resultado = await registrarConsignacionUC2({
                ...datos,
                imagen: urlImagen,
                documentacionPdf: urlPdf
            });
            form.reset();
            const preview = document.getElementById("previewImagenValuacion");
            if (preview) {
                preview.classList.add("oculto");
                preview.removeAttribute("src");
            }
            const nombrePdf = document.getElementById("nombrePdfValuacion");
            if (nombrePdf) {
                nombrePdf.classList.add("oculto");
                nombrePdf.textContent = "";
            }
            await recargarTodoDesdeSupabase();
            mostrarNotificacion(`Consignación registrada con folio ${resultado.folio}. En revisión para avalúo.`);
        } catch (err) {
            console.error(err);
            mostrarNotificacion(err.message || "Error al registrar la propiedad en Supabase.");
        }
    });

    document.getElementById("formularioCita")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const form = e.target;
        const datos = Object.fromEntries(new FormData(form).entries());

        try {
            const resultado = await registrarSolicitudCompraUC1(datos);
            form.reset();
            cerrarModales();
            await recargarTodoDesdeSupabase();
            mostrarNotificacion(`Solicitud registrada con folio ${resultado.folio}.`);
        } catch (err) {
            console.error(err);
            mostrarNotificacion(err.message || "Error al registrar la solicitud en Supabase.");
        }
    });

    document.getElementById("formularioAvaluoModal")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const datos = Object.fromEntries(new FormData(e.target).entries());
        try {
            const { error } = await supabaseClient
                .from("Avaluo")
                .insert([{
                    idPropiedad: Number(datos.idPropiedad),
                    idValuador: Number(datos.idValuador || 1),
                    folioAvaluo: datos.folioAvaluo,
                    fechaAvaluo: new Date().toISOString().slice(0, 10),
                    valorComercial: Number(datos.valorComercial || 0),
                    observaciones: `[${datos.resultadoAvaluo}] ${datos.observaciones}`
                }]);
            if (error) throw error;

            if (datos.idOperacion) {
                await supabaseClient
                    .from("OperacionInmobiliaria")
                    .update({ estadoOperacion: `Avalúo ${datos.resultadoAvaluo} · Pendiente Gerencia` })
                    .eq("idOperacion", Number(datos.idOperacion));
            }

            cerrarModales();
            await recargarTodoDesdeSupabase();
            mostrarNotificacion("Avalúo registrado en Supabase.");
        } catch (err) {
            console.error(err);
            mostrarNotificacion("Error al guardar el avalúo en Supabase.");
        }
    });

    document.getElementById("formularioSofomModal")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const datos = Object.fromEntries(new FormData(e.target).entries());
        const idFinanciera = estadoApp.financieras[0]?.idFinanciera || 1;
        const idOp = Number(datos.idOperacion);

        try {
            const { data: evalCreada, error } = await supabaseClient
                .from("EvaluacionCrediticia")
                .insert([{
                    idFinanciera,
                    folioEvaluacion: datos.folioEvaluacion,
                    fechaEvaluacion: new Date().toISOString().slice(0, 10),
                    dictamen: datos.dictamen,
                    montoAutorizado: Number(datos.montoAutorizado || 0)
                }])
                .select()
                .single();
            if (error) throw error;

            if (idOp && evalCreada?.idEvaluacion) {
                await supabaseClient
                    .from("OperacionInmobiliaria")
                    .update({
                        idEvaluacion: evalCreada.idEvaluacion,
                        estadoOperacion: `Dictamen SOFOM: ${datos.dictamen}`
                    })
                    .eq("idOperacion", idOp);
            }

            cerrarModales();
            await recargarTodoDesdeSupabase();
            mostrarNotificacion("Dictamen de Credix SOFOM guardado en Supabase.");
        } catch (err) {
            console.error(err);
            mostrarNotificacion("Error al guardar dictamen crediticio.");
        }
    });

    await recargarTodoDesdeSupabase();
    activarVista("vistaInicio");
});