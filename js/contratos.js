let contratosAsesor = [];
let idContratoSeleccionado = null;

async function cargarContratosDesdeSupabase() {
    if (typeof supabaseClient === "undefined" || !supabaseClient) return;

    try {
        const { data, error } = await supabaseClient
            .from("Contrato")
            .select(`
                idContrato,
                idOperacion,
                idPersonal,
                numeroContrato,
                fechaFirma,
                fechaVencimiento,
                terminos,
                PersonalAdministrativo ( idPersonal, nombre, departamento ),
                OperacionInmobiliaria (
                    idOperacion, folio, fechaInicio, tipoOperacion, estadoOperacion,
                    Cliente ( idCliente, nombre, telefono, correo ),
                    AsesorInmobiliario ( idAsesor, nombre ),
                    Propiedad ( idPropiedad, direccion, precio, estado )
                ),
                Pago ( idPago, monto, fecha, formaPago, comprobante )
            `)
            .order("idContrato", { ascending: false });

        if (error) {
            console.warn("No se pudo leer Contrato en Supabase:", error.message);
            return;
        }

        contratosAsesor = (data || []).map((fila) => {
            const op = extraerPrimerElemento(fila.OperacionInmobiliaria);
            const cliente = extraerPrimerElemento(op?.Cliente);
            const asesor = extraerPrimerElemento(op?.AsesorInmobiliario);
            const prop = extraerPrimerElemento(op?.Propiedad);
            const personal = extraerPrimerElemento(fila.PersonalAdministrativo);
            const pagos = Array.isArray(fila.Pago) ? fila.Pago : [];
            const totalCobrado = pagos.reduce((acc, p) => acc + Number(p.monto || 0), 0);

            return {
                id: fila.idContrato,
                numeroContrato: fila.numeroContrato,
                folioOperacion: op?.folio || "SIN-FOLIO",
                tipoOperacion: op?.tipoOperacion || "Compra",
                estadoOperacion: op?.estadoOperacion || "En Proceso",
                cliente: cliente?.nombre || "Cliente",
                telefono: cliente?.telefono || "",
                asesor: asesor?.nombre || "Usiel Garcia",
                personal: personal?.nombre || "Lic. Sofía Navarro",
                propiedad: prop?.direccion || "Inmueble",
                estadoPropiedad: prop?.estado || "Disponible",
                valorTotal: Number(prop?.precio || 0),
                cobrado: totalCobrado,
                fechaFirma: fila.fechaFirma || "Pendiente",
                fechaVencimiento: fila.fechaVencimiento || "Pendiente",
                terminos: fila.terminos || "",
                pagos
            };
        });

        if (!idContratoSeleccionado && contratosAsesor.length > 0) {
            idContratoSeleccionado = contratosAsesor[0].id;
        }
    } catch (err) {
        console.warn("Error de red al leer Contrato en Supabase:", err);
    }
}

function formatoMillones(valor) {
    const num = Number(valor || 0);
    if (num >= 1000000) return `$${(num / 1000000).toFixed(2)}M`;
    return `$${num.toLocaleString("es-MX")}`;
}

function actualizarKpisContratos() {
    const total = contratosAsesor.length;
    const cartera = contratosAsesor.reduce((acc, c) => acc + c.valorTotal, 0);
    const cobrado = contratosAsesor.reduce((acc, c) => acc + c.cobrado, 0);
    const porcentaje = cartera > 0 ? Math.min(100, Math.round((cobrado / cartera) * 100)) : 0;
    const opsActivas = (estadoApp?.operaciones || []).filter(
        (o) => !normalizarTexto(o.estadoOperacion).includes("cerrada")
    ).length;

    const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };

    set("conteoContratos", total);
    set("conteoRecordatorios", (estadoApp?.operaciones || []).length);
    set("kpiVigentes", total);
    set("kpiTotalesTexto", `en tabla Contrato`);
    set("kpiCartera", formatoMillones(cartera));
    set("kpiCobrado", formatoMillones(cobrado));
    set("porcentajeCobrado", `${porcentaje}%`);
    set("kpiPorVencer", opsActivas);

    const barra = document.getElementById("barraCobrado");
    if (barra) barra.style.width = `${porcentaje}%`;
}

function renderizarContratos() {
    actualizarKpisContratos();
    const listaEl = document.getElementById("listaContratos");
    const detalleEl = document.getElementById("detalleContrato");
    if (!listaEl || !detalleEl) return;

    const texto = normalizarTexto(document.getElementById("buscarContrato")?.value || "");
    const estadoFiltro = normalizarTexto(document.getElementById("filtroEstadoContrato")?.value || "");
    const tipoFiltro = normalizarTexto(document.getElementById("filtroTipoContrato")?.value || "");

    const filtrados = contratosAsesor.filter((c) => {
        if (estadoFiltro && !normalizarTexto(c.estadoOperacion).includes(estadoFiltro)) return false;
        if (tipoFiltro && normalizarTexto(c.tipoOperacion) !== tipoFiltro) return false;
        if (texto) {
            const combo = normalizarTexto(`${c.numeroContrato} ${c.folioOperacion} ${c.cliente} ${c.propiedad} ${c.asesor}`);
            if (!combo.includes(texto)) return false;
        }
        return true;
    });

    if (!filtrados.length) {
        listaEl.innerHTML = `<p class="texto-tenue">No hay contratos formalizados aún. Usa "+ Generar Contrato / Pago (UC1)" para cerrar o suspender una operación.</p>`;
        detalleEl.innerHTML = `
            <p class="antetitulo">EXPEDIENTE CONTRACTUAL Y NOTARIAL</p>
            <h3>Sin contrato seleccionado</h3>
            <p>Cuando formalices una operación de compra (UC1), aquí verás el número de contrato, términos notariales, pagos registrados y el estado final de la propiedad.</p>
        `;
        return;
    }

    if (!filtrados.some((c) => c.id === idContratoSeleccionado)) {
        idContratoSeleccionado = filtrados[0].id;
    }

    listaEl.innerHTML = filtrados.map((c) => {
        const activo = c.id === idContratoSeleccionado;
        return `
            <article class="tarjeta-contrato ${activo ? "activa" : ""}" onclick="seleccionarContrato(${c.id})">
                <div class="fila-superior-contrato">
                    <strong>${c.numeroContrato}</strong>
                    <span class="insignia-estado">${c.estadoPropiedad.toUpperCase()}</span>
                </div>
                <p><b>${c.cliente}</b> · ${c.propiedad}</p>
                <small>Operación: ${c.folioOperacion} · Cobrado: ${formatoMillones(c.cobrado)} / ${formatoMillones(c.valorTotal)}</small>
            </article>
        `;
    }).join("");

    const sel = filtrados.find((c) => c.id === idContratoSeleccionado) || filtrados[0];
    const historialPagos = sel.pagos.length
        ? sel.pagos.map((p) => `<li><b>${p.fecha}</b> · ${formatearPrecio(p.monto)} (${p.formaPago}) · Comp: <code>${p.comprobante || "N/A"}</code></li>`).join("")
        : `<li>Sin pagos validados (operación detenida o pendiente de validación).</li>`;

    detalleEl.innerHTML = `
        <p class="antetitulo">${sel.folioOperacion} · ${sel.tipoOperacion.toUpperCase()}</p>
        <h3>Contrato ${sel.numeroContrato}</h3>
        <p>Comprador: <b>${sel.cliente}</b> (${sel.telefono}) · Asesor: <b>${sel.asesor}</b></p>
        <p>Inmueble: <b>${sel.propiedad}</b> · Estado en catálogo: <b>${sel.estadoPropiedad}</b></p>
        <p>Estado Operación: <b>${sel.estadoOperacion}</b></p>
        <p>Firma: <b>${sel.fechaFirma}</b> · Vencimiento: <b>${sel.fechaVencimiento}</b> · Admin/Notaría: <b>${sel.personal}</b></p>
        <p>Términos: ${sel.terminos}</p>
        <h4>Pagos registrados en Supabase</h4>
        <ul>${historialPagos}</ul>
    `;
}

function seleccionarContrato(id) {
    idContratoSeleccionado = Number(id);
    renderizarContratos();
}

function renderizarRecordatorios() {
    const cont = document.getElementById("listaRecordatorios");
    if (!cont) return;

    const operaciones = estadoApp?.operaciones || [];
    if (!operaciones.length) {
        cont.innerHTML = `<p>No hay operaciones registradas en OperacionInmobiliaria.</p>`;
        return;
    }

    cont.innerHTML = operaciones.map((op) => {
        const cliente = extraerPrimerElemento(op.Cliente);
        const prop = extraerPrimerElemento(op.Propiedad);
        const esCompra = normalizarTexto(op.tipoOperacion) === "compra";
        const idProp = prop?.idPropiedad ?? op.idPropiedad ?? "";

        return `
            <article class="tarjeta-solicitud" data-id="${idProp}">
                <div>
                    <p class="antetitulo">${op.folio} · ${op.tipoOperacion.toUpperCase()} · ${op.fechaInicio}</p>
                    <h4>${cliente?.nombre || "Cliente"} — ${prop?.direccion || "Propiedad"}</h4>
                    <p>Estado: <b>${op.estadoOperacion}</b> · Estado Propiedad: <b>${prop?.estado || ""}</b></p>
                </div>
                <div class="acciones-modal">
                    ${idProp ? `<button type="button" class="boton boton-contorno" onclick="abrirModalEditarInmueblePorId(${idProp})">Editar inmueble</button>` : ""}
                    ${esCompra
                        ? `<button type="button" class="boton boton-contorno" onclick="abrirModalSofom(${op.idOperacion})">SOFOM Credix</button>
                           <button type="button" class="boton boton-dorado" onclick="abrirModalContratoDesdeOperacion(${op.idOperacion})">Notaría / Contrato / Pago</button>`
                        : `<button type="button" class="boton boton-contorno" onclick="abrirModalAvaluo(${idProp}, ${op.idOperacion})">Avalúo (Valuador)</button>
                           <button type="button" class="boton boton-dorado" onclick="dictaminarGerenciaUC2(${idProp}, ${op.idOperacion}, true)">Aprobar Gerencia</button>`
                    }
                </div>
            </article>
        `;
    }).join("");
}

function abrirModalContratoDesdeOperacion(idOperacionPreseleccionada = null) {
    const selectOp = document.getElementById("selectOperacionContrato");
    const selectPer = document.getElementById("selectPersonalContrato");
    const form = document.getElementById("formularioContratoModal");
    if (!selectOp || !selectPer || !form) return;

    const compras = (estadoApp?.operaciones || []).filter((o) => normalizarTexto(o.tipoOperacion) === "compra");
    selectOp.innerHTML = compras.map((op) => {
        const cliente = extraerPrimerElemento(op.Cliente);
        const prop = extraerPrimerElemento(op.Propiedad);
        return `<option value="${op.idOperacion}">${op.folio} · ${cliente?.nombre || "Cliente"} · ${prop?.direccion || "Propiedad"}</option>`;
    }).join("") || `<option value="">No hay operaciones de compra registradas</option>`;

    if (idOperacionPreseleccionada) {
        selectOp.value = String(idOperacionPreseleccionada);
    }

    selectPer.innerHTML = (estadoApp?.personalAdmin || []).map(
        (p) => `<option value="${p.idPersonal}">${p.nombre} (${p.departamento})</option>`
    ).join("") || `<option value="1">Lic. Sofía Navarro</option>`;

    const hoy = new Date().toISOString().slice(0, 10);
    form.numeroContrato.value = `CTR-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
    form.fechaFirma.value = hoy;
    form.fechaVencimiento.value = hoy;

    if (typeof abrirModal === "function") {
        abrirModal("modalContrato");
    } else {
        document.getElementById("modalContrato")?.showModal();
    }
}

document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("pestanaContratos")?.addEventListener("click", () => {
        document.getElementById("pestanaContratos")?.classList.add("activa");
        document.getElementById("pestanaRecordatorios")?.classList.remove("activa");
        document.getElementById("vistaContratosAsesor")?.classList.remove("oculto");
        document.getElementById("vistaRecordatoriosAsesor")?.classList.add("oculto");
    });

    document.getElementById("pestanaRecordatorios")?.addEventListener("click", () => {
        document.getElementById("pestanaRecordatorios")?.classList.add("activa");
        document.getElementById("pestanaContratos")?.classList.remove("activa");
        document.getElementById("vistaRecordatoriosAsesor")?.classList.remove("oculto");
        document.getElementById("vistaContratosAsesor")?.classList.add("oculto");
        renderizarRecordatorios();
    });

    document.getElementById("botonNuevoContrato")?.addEventListener("click", () => {
        abrirModalContratoDesdeOperacion();
    });

    ["buscarContrato", "filtroEstadoContrato", "filtroTipoContrato"].forEach((id) => {
        const el = document.getElementById(id);
        el?.addEventListener("input", renderizarContratos);
        el?.addEventListener("change", renderizarContratos);
    });

    // Submit Formalización: Notario + Contrato + Pago + Cambio de estado de Propiedad a "Vendida"
    document.getElementById("formularioContratoModal")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const datos = Object.fromEntries(new FormData(e.target).entries());
        const idOp = Number(datos.idOperacion);
        const op = (estadoApp?.operaciones || []).find((o) => Number(o.idOperacion) === idOp);

        if (!op) {
            mostrarNotificacion("Primero registra una operación de compra (UC1).");
            return;
        }

        try {
            const tieneGravamen = datos.estadoNotarial === "Gravamen Detectado";
            const pagoInvalido = datos.estadoComprobante === "Invalido";
            const bloqueado = tieneGravamen || pagoInvalido;

            const notaBloqueo = tieneGravamen
                ? " [BLOQUEADO POR NOTARÍA: GRAVAMEN DETECTADO]"
                : pagoInvalido
                    ? " [SUSPENDIDO: COMPROBANTE DE PAGO INVÁLIDO]"
                    : " [VALIDADO NOTARIALMENTE]";

            const { data: contratoCreado, error: errCtr } = await supabaseClient
                .from("Contrato")
                .insert([{
                    idOperacion: idOp,
                    idPersonal: Number(datos.idPersonal),
                    numeroContrato: datos.numeroContrato,
                    fechaFirma: datos.fechaFirma,
                    fechaVencimiento: datos.fechaVencimiento,
                    terminos: `${datos.terminos}${notaBloqueo}`
                }])
                .select()
                .single();
            if (errCtr) throw errCtr;

            if (!bloqueado && Number(datos.montoPago) > 0) {
                const { error: errPago } = await supabaseClient
                    .from("Pago")
                    .insert([{
                        idContrato: contratoCreado.idContrato,
                        monto: Number(datos.montoPago),
                        fecha: datos.fechaFirma,
                        formaPago: datos.formaPago,
                        comprobante: datos.comprobante
                    }]);
                if (errPago) throw errPago;
            }

            const estadoOpFinal = tieneGravamen
                ? "Suspendida por Gravamen Notarial"
                : pagoInvalido
                    ? "Suspendida por Comprobante de Pago Inválido"
                    : "Cerrada · Compraventa Concluida";

            await supabaseClient
                .from("OperacionInmobiliaria")
                .update({ estadoOperacion: estadoOpFinal })
                .eq("idOperacion", idOp);

            if (!bloqueado && op.idPropiedad) {
                await supabaseClient
                    .from("Propiedad")
                    .update({ estado: "Vendida" })
                    .eq("idPropiedad", Number(op.idPropiedad));
            }

            if (typeof cerrarModales === "function") {
                cerrarModales();
            } else {
                document.getElementById("modalContrato")?.close();
            }

            if (typeof recargarTodoDesdeSupabase === "function") {
                await recargarTodoDesdeSupabase();
            }

            mostrarNotificacion(
                bloqueado
                    ? `Operación detenida: ${estadoOpFinal}. La propiedad NO se marcó como vendida.`
                    : `Contrato ${datos.numeroContrato} y pago registrados. Propiedad marcada como VENDIDA y retirada del catálogo.`
            );
        } catch (err) {
            console.error(err);
            mostrarNotificacion("Error al formalizar contrato o pago en Supabase.");
        }
    });
});