    const CONTRATOS_INICIALES = [];

    const RECORDATORIOS_INICIALES = [
    "Visita técnica agendada — Residencia Las Fuentes en San Pedro (UC1)",
    "Revisión de dictamen crediticio Credix SOFOM — Folio CRD-8841",
    "Validación notarial de libertad de gravamen — CTR-2026-001",
    "Entrega de avalúo comercial — Torre Providencia Inversión (UC2)",
    "Seguimiento de pago de enganche / depósito — CTR-2026-004",
    "Autorización regional de canon de renta — Local Paseo Cumbres (UC4)",
    "Carga de expediente legal — Departamento Reforma Skyline",
    "Confirmación de cita con propietario — Penthouse Vista Sierra",
    "Cierre de firma de escritura — Operación OP-2026-019"
    ];

    const estadoContratos = {
    lista: [...CONTRATOS_INICIALES],
    folioSeleccionado: null
    };

    async function cargarContratosDesdeSupabase() {
    if (typeof supabaseClient === "undefined" || !supabaseClient) return null;
    try {
        const { data, error } = await supabaseClient
        .from("Contrato")
        .select("*");

        if (error) {
        console.warn("Aviso al leer Contrato en Supabase:", error.message);
        return null;
        }

        if (!Array.isArray(data)) return [];
        if (data.length === 0) return [];

        return data.map((fila, idx) => ({
        folio: fila.folio || `CTR-2026-${String(idx + 1).padStart(3, "0")}`,
        tipo: fila.tipo || "COMPRAVENTA",
        estado: fila.estado || "VIGENTE",
        cliente: fila.cliente || "Cliente Sagi",
        rfc: fila.rfc || "XAXX010101000",
        propiedad: fila.propiedad || "Inmueble Sagi",
        idAsesor: fila.idAsesor || fila.id_asesor || "agent-1",
        asesor: fila.asesor || "Mariana Salgado",
        fechaFirma: fila.fechaFirma || fila.fecha_firma || "2026-09-15",
        fechaVencimiento: fila.fechaVencimiento || fila.fecha_vencimiento || "2027-03-15",
        valorTotal: Number(fila.valorTotal ?? fila.valor_total ?? 0),
        cobrado: Number(fila.cobrado ?? 0),
        pagosRealizados: Number(fila.pagosRealizados ?? fila.pagos_realizados ?? 1),
        notaria: fila.notaria || "Notaría Pública Asignada",
        ubicacionNotaria: fila.ubicacionNotaria || fila.ubicacion_notaria || "México"
        }));
    } catch (err) {
        console.warn("Error de red al leer Contrato:", err);
        return null;
    }
    }

    async function sincronizarContratoSupabase(contrato) {
    if (typeof supabaseClient === "undefined" || !supabaseClient) return;
    try {
        const { error } = await supabaseClient
        .from("Contrato")
        .upsert([
            {
            folio: contrato.folio,
            tipo: contrato.tipo,
            estado: contrato.estado,
            cliente: contrato.cliente,
            rfc: contrato.rfc,
            propiedad: contrato.propiedad,
            fechaFirma: contrato.fechaFirma,
            fechaVencimiento: contrato.fechaVencimiento,
            valorTotal: contrato.valorTotal,
            cobrado: contrato.cobrado,
            notaria: contrato.notaria
            }
        ], { onConflict: "folio" });

        if (error) {
        console.warn("Aviso al sincronizar Contrato en Supabase:", error.message);
        }
    } catch (err) {
        console.warn("Error de red al sincronizar Contrato:", err);
    }
    }

    function formatoMillones(valor) {
    return `$${(Number(valor) / 1000000).toFixed(2).replace(/\.00$/, "")}M`;
    }

    function formatoPesos(valor) {
    return `$${Number(valor).toLocaleString("es-MX")} MXN`;
    }

    function obtenerContratosFiltrados() {
    const texto = (document.getElementById("buscarContrato")?.value || "").trim().toLowerCase();
    const estado = document.getElementById("filtroEstadoContrato")?.value || "";
    const tipo = document.getElementById("filtroTipoContrato")?.value || "";

    return estadoContratos.lista.filter((c) => {
        if (estado && c.estado !== estado) return false;
        if (tipo && c.tipo !== tipo) return false;
        if (texto) {
        const cadena = `${c.folio} ${c.cliente} ${c.rfc} ${c.propiedad} ${c.asesor} ${c.idAsesor}`.toLowerCase();
        if (!cadena.includes(texto)) return false;
        }
        return true;
    });
    }

    function actualizarKpisContratos() {
    const total = estadoContratos.lista.length;
    const vigentes = estadoContratos.lista.filter((c) => c.estado === "VIGENTE").length;
    const porVencer = estadoContratos.lista.filter((c) => c.estado === "POR VENCER").length;
    const cartera = estadoContratos.lista.reduce((acc, c) => acc + Number(c.valorTotal || 0), 0);
    const cobrado = estadoContratos.lista.reduce((acc, c) => acc + Number(c.cobrado || 0), 0);
    const pct = cartera > 0 ? Math.round((cobrado / cartera) * 100) : 0;

    const setTexto = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };

    setTexto("conteoContratos", total);
    setTexto("conteoRecordatorios", RECORDATORIOS_INICIALES.length);
    setTexto("kpiVigentes", vigentes);
    setTexto("kpiTotalesTexto", `de ${total} totales`);
    setTexto("kpiCartera", formatoMillones(cartera));
    setTexto("kpiCobrado", formatoMillones(cobrado));
    setTexto("porcentajeCobrado", `${pct}%`);
    setTexto("kpiPorVencer", porVencer);

    const barra = document.getElementById("barraCobrado");
    if (barra) barra.style.width = `${pct}%`;
    }

    function renderizarDetalleContrato() {
    const contenedor = document.getElementById("detalleContrato");
    if (!contenedor) return;

    if (!estadoContratos.lista.length) {
        contenedor.innerHTML = `<p class="estado-vacio">No hay contratos registrados en la base de datos.</p>`;
        return;
    }

    const contrato = estadoContratos.lista.find((c) => c.folio === estadoContratos.folioSeleccionado) || estadoContratos.lista[0];
    estadoContratos.folioSeleccionado = contrato.folio;

    contenedor.innerHTML = `
        <div class="detalle-contrato-cabecera">
        <div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">
            <span class="folio-etiqueta">${contrato.folio}</span>
            <span class="tipo-etiqueta">${contrato.tipo}</span>
            <span class="estado-vigencia ${contrato.estado === "POR VENCER" ? "por-vencer" : ""}">${contrato.estado}</span>
            </div>
            <h3 style="margin:0;font-size:20px;">${contrato.propiedad}</h3>
        </div>
        <select id="selectorEstadoContrato" style="width:auto;min-width:165px;">
            <option value="VIGENTE" ${contrato.estado === "VIGENTE" ? "selected" : ""}>Marcar Vigente</option>
            <option value="POR VENCER" ${contrato.estado === "POR VENCER" ? "selected" : ""}>Marcar Por Vencer</option>
            <option value="CONCLUIDO" ${contrato.estado === "CONCLUIDO" ? "selected" : ""}>Marcar Concluido</option>
        </select>
        </div>

        <div class="rejilla-ficha-contrato">
        <div class="caja-dato-contrato">
            <span>ID DEL ASESOR RESPONSABLE</span>
            <strong>${contrato.idAsesor}</strong>
            <small>${contrato.asesor}</small>
        </div>
        <div class="caja-dato-contrato">
            <span>FECHA DE FIRMA</span>
            <strong>${contrato.fechaFirma}</strong>
            <small>Suscrito ante notario</small>
        </div>
        <div class="caja-dato-contrato">
            <span>FECHA DE VENCIMIENTO</span>
            <strong>${contrato.fechaVencimiento}</strong>
            <small>Plazo límite de vigencia</small>
        </div>
        <div class="caja-dato-contrato">
            <span>TITULAR / CONTRATANTE</span>
            <strong>${contrato.cliente}</strong>
            <small>RFC: ${contrato.rfc}</small>
        </div>
        <div class="caja-dato-contrato">
            <span>VALOR TOTAL CONTRACTUAL</span>
            <strong>${formatoPesos(contrato.valorTotal)}</strong>
            <small>Precio pactado en instrumento</small>
        </div>
        <div class="caja-dato-contrato">
            <span>PROTOCOLIZACIÓN NOTARIAL</span>
            <strong>${contrato.notaria}</strong>
            <small>${contrato.ubicacionNotaria}</small>
        </div>
        </div>
    `;

    document.getElementById("selectorEstadoContrato")?.addEventListener("change", async (e) => {
        contrato.estado = e.target.value;
        actualizarKpisContratos();
        renderizarListaContratos();
        renderizarDetalleContrato();
        await sincronizarContratoSupabase(contrato);
        if (typeof mostrarNotificacion === "function") {
        mostrarNotificacion(`Estado de ${contrato.folio} actualizado a ${contrato.estado}.`);
        }
    });
    }

    function renderizarListaContratos() {
    const lista = document.getElementById("listaContratos");
    if (!lista) return;

    if (!estadoContratos.lista.length) {
        lista.innerHTML = `<p class="estado-vacio">Sin contratos en la base de datos.</p>`;
        return;
    }

    const filtrados = obtenerContratosFiltrados();
    if (!filtrados.length) {
        lista.innerHTML = `<p class="estado-vacio">Sin coincidencias para ese filtro.</p>`;
        return;
    }

    if (!filtrados.some((c) => c.folio === estadoContratos.folioSeleccionado)) {
        estadoContratos.folioSeleccionado = filtrados[0].folio;
    }

    lista.innerHTML = filtrados.map((c) => {
        const pct = c.valorTotal > 0 ? Math.min(100, Math.round((c.cobrado / c.valorTotal) * 100)) : 0;
        const activa = c.folio === estadoContratos.folioSeleccionado ? "activa" : "";
        return `
        <div class="tarjeta-contrato-item ${activa}" data-folio="${c.folio}">
            <div class="encabezado-contrato-item">
            <div style="display:flex;gap:6px;align-items:center;">
                <span class="folio-etiqueta">${c.folio}</span>
                <span class="tipo-etiqueta">${c.tipo}</span>
            </div>
            <span class="estado-vigencia ${c.estado === "POR VENCER" ? "por-vencer" : ""}">${c.estado}</span>
            </div>
            <strong style="display:block;font-size:15px;margin-bottom:4px;">${c.cliente}</strong>
            <small style="display:block;color:var(--tenue);margin-bottom:10px;">${c.propiedad}</small>
            <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:8px;">
            <span style="color:var(--tenue);">ID Asesor: ${c.idAsesor} · ${c.asesor.split(" ").pop()}</span>
            <strong class="texto-dorado">${formatoMillones(c.valorTotal)}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--tenue);margin-bottom:5px;">
            <span>Cobrado: ${formatoPesos(c.cobrado)} (${c.pagosRealizados} pagos)</span>
            <span class="texto-verde">${pct}%</span>
            </div>
            <div class="barra-progreso"><span style="width:${pct}%;"></span></div>
        </div>
        `;
    }).join("");

    lista.querySelectorAll(".tarjeta-contrato-item").forEach((item) => {
        item.addEventListener("click", () => {
        estadoContratos.folioSeleccionado = item.dataset.folio;
        renderizarListaContratos();
        renderizarDetalleContrato();
        });
    });
    }

    function renderizarRecordatorios() {
    const cont = document.getElementById("listaRecordatorios");
    if (!cont) return;
    cont.innerHTML = RECORDATORIOS_INICIALES.map((r, i) => `• <b>#${i + 1}</b> — ${r}`).join("<br>");
    }

    document.addEventListener("DOMContentLoaded", async () => {
    const contratosBD = await cargarContratosDesdeSupabase();
    if (Array.isArray(contratosBD)) {
        estadoContratos.lista = contratosBD;
        estadoContratos.folioSeleccionado = contratosBD[0]?.folio || null;
    }

    actualizarKpisContratos();
    renderizarListaContratos();
    renderizarDetalleContrato();
    renderizarRecordatorios();

    ["buscarContrato", "filtroEstadoContrato", "filtroTipoContrato"].forEach((id) => {
        const el = document.getElementById(id);
        el?.addEventListener("input", () => {
        renderizarListaContratos();
        renderizarDetalleContrato();
        });
        el?.addEventListener("change", () => {
        renderizarListaContratos();
        renderizarDetalleContrato();
        });
    });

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
    });

    document.getElementById("botonNuevoContrato")?.addEventListener("click", async () => {
        const num = String(estadoContratos.lista.length + 1).padStart(3, "0");
        const nuevo = {
        folio: `CTR-2026-${num}`,
        tipo: "COMPRAVENTA",
        estado: "VIGENTE",
        cliente: "Nuevo Cliente Sagi",
        rfc: "XAXX010101000",
        propiedad: "Residencia Marina Dorada",
        idAsesor: "agent-1",
        asesor: "Mariana Salgado",
        fechaFirma: "2026-11-26",
        fechaVencimiento: "2027-05-26",
        valorTotal: 6800000,
        cobrado: 1360000,
        pagosRealizados: 1,
        notaria: "Notaría Pública 44 de Monterrey",
        ubicacionNotaria: "San Pedro Garza García, N.L."
        };
        estadoContratos.lista.unshift(nuevo);
        estadoContratos.folioSeleccionado = nuevo.folio;
        actualizarKpisContratos();
        renderizarListaContratos();
        renderizarDetalleContrato();
        await sincronizarContratoSupabase(nuevo);
        if (typeof mostrarNotificacion === "function") {
        mostrarNotificacion(`Contrato ${nuevo.folio} generado.`);
        }
    });
    });