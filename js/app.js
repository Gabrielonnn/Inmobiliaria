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

function guardarEstadoLocal() {
    localStorage.setItem("sagi_favoritos", JSON.stringify(estadoApp.favoritos));
}

function mostrarNotificacion(mensaje) {
    const toast = document.getElementById("notificacion");
    if (!toast) return;
    toast.textContent = mensaje;
    toast.classList.add("visible");
    clearTimeout(toast.temporizador);
    toast.temporizador = setTimeout(() => toast.classList.remove("visible"), 3800);
}

function formatearPrecio(mxn, esRenta = false) {
    const valor = estadoApp.moneda === "USD" ? Number(mxn) / TIPO_CAMBIO_USD : Number(mxn);
    const formato = valor.toLocaleString(estadoApp.moneda === "USD" ? "en-US" : "es-MX", {
        style: "currency",
        currency: estadoApp.moneda,
        maximumFractionDigits: 0
    });
    return esRenta ? `${formato} / mes` : `${formato} ${estadoApp.moneda}`;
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

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function abrirModal(id) {
    const modal = document.getElementById(id);
    if (modal && typeof modal.showModal === "function") {
        modal.showModal();
    }
}

function cerrarModales() {
    document.querySelectorAll("dialog.modal").forEach((modal) => {
        if (modal.open) modal.close();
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
            <p>📍 ${prop.zona}, ${prop.ciudad}</p>
            <p>${prop.descripcion}</p>
            <div class="caracteristicas">
                <span>${prop.tipo}</span>
                <span>${prop.recamaras} recámaras</span>
                <span>${prop.banos} baños</span>
                <span>${prop.superficie} m²</span>
            </div>
            <p>Asesor responsable: <b>${prop.asesor}</b>${prop.valuadorNombre ? ` · Valuador: <b>${prop.valuadorNombre}</b>` : ""}</p>
            <div class="acciones-modal">
                <button class="boton boton-dorado" onclick="iniciarCitaPropiedad(${prop.id})">Iniciar Compra / Solicitar Crédito SOFOM (UC1)</button>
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

// =========================================================================
// SUBIDA DE IMAGEN A SUPABASE STORAGE (UC2) -> URL CORTA PARA VARCHAR(500)
// =========================================================================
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

// =========================================================================
// SINCRONIZACIÓN CON LAS 15 TABLAS DE SUPABASE
// =========================================================================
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
    if (typeof renderizarRecordatorios === "function") renderizarRecordatorios();
    if (typeof renderizarContratos === "function") renderizarContratos();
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

// =========================================================================
// UC2: REGISTRAR NUEVA PROPIEDAD EN VENTA (PROPIETARIO)
// =========================================================================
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

// =========================================================================
// UC1: REGISTRAR SOLICITUD DE COMPRA / VISITA / CRÉDITO (COMPRADOR)
// =========================================================================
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

// =========================================================================
// ACCIONES DE ACTORES: VALUADOR, GERENTE REGIONAL Y CREDIX SOFOM
// =========================================================================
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

// =========================================================================
// RENDERIZADO DE BANDEJAS: CREDIX SOFOM Y GERENCIA REGIONAL
// =========================================================================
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

    if (!estadoApp.propiedades.length && !opsVenta.length) {
        contenedor.innerHTML = `<p>No hay propiedades registradas en Gerencia.</p>`;
        return;
    }

    contenedor.innerHTML = estadoApp.propiedades.map((prop) => {
        const opAsociada = opsVenta.find((o) => Number(o.idPropiedad) === Number(prop.id));
        const avaluo = estadoApp.avaluos.find((a) => Number(a.idPropiedad) === Number(prop.id));
        const cliente = extraerPrimerElemento(opAsociada?.Cliente);

        return `
            <article class="tarjeta-solicitud">
                <div>
                    <p class="antetitulo">PROPIEDAD #${prop.id} · ESTADO ACTUAL: ${prop.estado.toUpperCase()}</p>
                    <h4>${prop.titulo} (${prop.ciudad})</h4>
                    <p>Precio pretendido: <b>${formatearPrecio(prop.precioMXN)}</b>${cliente ? ` · Propietario: <b>${cliente.nombre}</b>` : ""}</p>
                    ${avaluo
                        ? `<p>Avalúo <b>${avaluo.folioAvaluo}</b>: Valor comercial <b>${formatearPrecio(avaluo.valorComercial)}</b> (${avaluo.observaciones || "Dictaminado"})</p>`
                        : `<p class="texto-naranja">Pendiente de dictamen del Valuador.</p>`
                    }
                    ${opAsociada ? `<p>Operación ${opAsociada.folio}: <b>${opAsociada.estadoOperacion}</b></p>` : ""}
                </div>
                <div class="acciones-modal">
                    <button class="boton boton-contorno" onclick="abrirModalAvaluo(${prop.id}, ${opAsociada?.idOperacion || "null"})">Registrar Avalúo</button>
                    <button class="boton boton-dorado" onclick="dictaminarGerenciaUC2(${prop.id}, ${opAsociada?.idOperacion || "null"}, true)">Aprobar y Publicar</button>
                    <button class="boton boton-contorno" onclick="dictaminarGerenciaUC2(${prop.id}, ${opAsociada?.idOperacion || "null"}, false)">Rechazar</button>
                </div>
            </article>
        `;
    }).join("");
}

// =========================================================================
// INICIALIZACIÓN DE EVENTOS
// =========================================================================
document.addEventListener("DOMContentLoaded", async () => {
    document.getElementById("botonMenu")?.addEventListener("click", () => {
        document.getElementById("navegacionPrincipal")?.classList.toggle("abierto");
    });

    document.querySelectorAll("[data-ir-vista]").forEach((elemento) => {
        elemento.addEventListener("click", (evento) => {
            evento.preventDefault();
            activarVista(elemento.dataset.irVista);
        });
    });

    document.querySelectorAll("[data-abrir]").forEach((btn) => {
        btn.addEventListener("click", () => {
            llenarSelectPropiedades();
            abrirModal(btn.dataset.abrir);
        });
    });

    document.querySelectorAll("[data-cerrar]").forEach((btn) => {
        btn.addEventListener("click", cerrarModales);
    });

    // Simulador hipotecario
    document.getElementById("calcularCredito")?.addEventListener("click", () => {
        const precio = Number(document.getElementById("precioCredito")?.value || 0);
        const enganche = Number(document.getElementById("enganchePorcentaje")?.value || 0);
        const tasa = Number(document.getElementById("tasaAnual")?.value || 0) / 100 / 12;
        const meses = Number(document.getElementById("plazoAnios")?.value || 15) * 12;
        const montoFinanciar = precio * (1 - enganche / 100);
        const salida = document.getElementById("resultadoCredito");
        if (!salida) return;
        if (montoFinanciar <= 0 || meses <= 0) {
            salida.textContent = "Ingresa valores válidos mayores a cero.";
            return;
        }
        const mensualidad = tasa === 0
            ? montoFinanciar / meses
            : (montoFinanciar * tasa) / (1 - Math.pow(1 + tasa, -meses));
        salida.textContent = `Monto a financiar: ${formatearPrecio(montoFinanciar)} · Mensualidad estimada: ${formatearPrecio(mensualidad)}`;
    });

    // Submit UC1: Compra de Casa / Cita
    document.getElementById("formularioCita")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const datos = Object.fromEntries(new FormData(e.target).entries());
        try {
            const { folio } = await registrarSolicitudCompraUC1(datos);
            e.target.reset();
            cerrarModales();
            await recargarTodoDesdeSupabase();
            mostrarNotificacion(`Operación UC1 registrada en Supabase con folio ${folio}.`);
        } catch (err) {
            console.error(err);
            mostrarNotificacion("Error al registrar solicitud de compra en Supabase.");
        }
    });

    // Vista previa al elegir imagen en UC2
    document.getElementById("inputImagenValuacion")?.addEventListener("change", (e) => {
        const archivo = e.target.files?.[0];
        const preview = document.getElementById("previewImagenValuacion");
        if (!archivo || !preview) return;
        const lector = new FileReader();
        lector.onload = () => {
            preview.src = String(lector.result || "");
            preview.classList.remove("oculto");
        };
        lector.readAsDataURL(archivo);
    });

    // Submit UC2: Venta de Casa / Consignación con subida a Supabase Storage
    document.getElementById("formularioValuacion")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const form = e.target;
        const datos = Object.fromEntries(new FormData(form).entries());
        const archivoImagen = document.getElementById("inputImagenValuacion")?.files?.[0];

        try {
            const urlFotografia = await subirImagenPropiedadASupabase(archivoImagen);
            const { folio, idPropiedad } = await registrarConsignacionUC2({
                ...datos,
                imagen: urlFotografia
            });
            form.reset();
            const preview = document.getElementById("previewImagenValuacion");
            if (preview) {
                preview.src = "";
                preview.classList.add("oculto");
            }
            await recargarTodoDesdeSupabase();
            mostrarNotificacion(`Propiedad #${idPropiedad} (${folio}) guardada con su foto en estado "En Revision".`);
            activarVista("vistaGerencia");
        } catch (err) {
            console.error(err);
            mostrarNotificacion(err.message || "Error al registrar propiedad en Supabase.");
        }
    });

    // Submit Valuador (UC2)
    document.getElementById("formularioAvaluoModal")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const datos = Object.fromEntries(new FormData(e.target).entries());
        try {
            const hoy = new Date().toISOString().slice(0, 10);
            const { error } = await supabaseClient.from("Avaluo").insert([{
                idPropiedad: Number(datos.idPropiedad),
                idValuador: Number(datos.idValuador),
                folioAvaluo: datos.folioAvaluo,
                fechaAvaluo: hoy,
                valorComercial: Number(datos.valorComercial),
                observaciones: `[${datos.resultadoAvaluo}] ${datos.observaciones}`
            }]);
            if (error) throw error;

            await supabaseClient
                .from("Propiedad")
                .update({ idValuador: Number(datos.idValuador) })
                .eq("idPropiedad", Number(datos.idPropiedad));

            if (datos.idOperacion) {
                const estadoOp = datos.resultadoAvaluo === "Conforme"
                    ? "Avalúo Conforme · Pendiente Aprobación Gerencia"
                    : "Discrepancia en Avalúo · Requiere Ajuste de Precio";
                await supabaseClient
                    .from("OperacionInmobiliaria")
                    .update({ estadoOperacion: estadoOp })
                    .eq("idOperacion", Number(datos.idOperacion));
            }

            cerrarModales();
            await recargarTodoDesdeSupabase();
            mostrarNotificacion(`Avalúo ${datos.folioAvaluo} guardado en Supabase.`);
        } catch (err) {
            console.error(err);
            mostrarNotificacion("Error al guardar avalúo en Supabase.");
        }
    });

    // Submit Credix SOFOM (UC1)
    document.getElementById("formularioSofomModal")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const datos = Object.fromEntries(new FormData(e.target).entries());
        try {
            const idFinanciera = estadoApp.financieras[0]?.idFinanciera || 1;
            const { data: evalCreada, error } = await supabaseClient
                .from("EvaluacionCrediticia")
                .insert([{
                    idFinanciera,
                    folioEvaluacion: datos.folioEvaluacion,
                    dictamen: datos.dictamen,
                    montoAutorizado: Number(datos.montoAutorizado)
                }])
                .select()
                .single();
            if (error) throw error;

            const nuevoEstadoOp = datos.dictamen === "Aprobado"
                ? "Crédito SOFOM Aprobado · Listo para Notaría y Contrato"
                : `Crédito SOFOM: ${datos.dictamen}`;

            await supabaseClient
                .from("OperacionInmobiliaria")
                .update({
                    idEvaluacion: evalCreada.idEvaluacion,
                    estadoOperacion: nuevoEstadoOp
                })
                .eq("idOperacion", Number(datos.idOperacion));

            cerrarModales();
            await recargarTodoDesdeSupabase();
            mostrarNotificacion(`Dictamen Credix SOFOM (${datos.dictamen}) guardado en Supabase.`);
        } catch (err) {
            console.error(err);
            mostrarNotificacion("Error al guardar dictamen SOFOM en Supabase.");
        }
    });

    await recargarTodoDesdeSupabase();
});