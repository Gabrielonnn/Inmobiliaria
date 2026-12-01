const CLAVE_SESION = "sagi_sesion_v1";

const PERMISOS_POR_ROL = {
  cliente: {
    etiqueta: "Cliente",
    vistas: ["vistaBienvenida", "vistaInicio", "vistaPreventas", "vistaSimulador", "vistaValuar", "vistaAsesores"],
    puedeAgendarCita: true,
    puedePedirCredito: true,
    puedeSolicitarValuacion: true,
    puedeGestionarContratos: false
  },
  asesor: {
    etiqueta: "Asesor",
    vistas: [
      "vistaBienvenida",
      "vistaInicio",
      "vistaPreventas",
      "vistaSimulador",
      "vistaValuar",
      "vistaAsesores",
      "vistaPanelAsesor",
      "vistaSofomAsesor"
    ],
    puedeAgendarCita: true,
    puedePedirCredito: true,
    puedeSolicitarValuacion: true,
    puedeGestionarContratos: true
  },
  valuador: {
    etiqueta: "Valuador",
    vistas: ["vistaBienvenida", "vistaInicio", "vistaValuar", "vistaPanelAsesor"],
    puedeAgendarCita: false,
    puedePedirCredito: false,
    puedeSolicitarValuacion: true,
    puedeGestionarContratos: false
  },
  credix_sofom: {
    etiqueta: "Credix SOFOM",
    vistas: ["vistaBienvenida", "vistaInicio", "vistaSimulador", "vistaSofomAsesor"],
    puedeAgendarCita: false,
    puedePedirCredito: true,
    puedeSolicitarValuacion: false,
    puedeGestionarContratos: false
  },
  gerente: {
    etiqueta: "Gerente",
    vistas: [
      "vistaBienvenida",
      "vistaInicio",
      "vistaPreventas",
      "vistaSimulador",
      "vistaValuar",
      "vistaAsesores",
      "vistaPanelAsesor",
      "vistaSofomAsesor",
      "vistaGerencia"
    ],
    puedeAgendarCita: true,
    puedePedirCredito: true,
    puedeSolicitarValuacion: true,
    puedeGestionarContratos: true
  }
};

const sesionActual = {
  autenticado: false,
  usuario: "",
  rol: "cliente"
};

function cargarSesionGuardada() {
  try {
    const raw = localStorage.getItem(CLAVE_SESION);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && PERMISOS_POR_ROL[parsed.rol]) {
      sesionActual.autenticado = Boolean(parsed.autenticado);
      sesionActual.usuario = parsed.usuario || "";
      sesionActual.rol = parsed.rol;
    }
  } catch (err) {
    console.warn("No se pudo leer la sesión guardada:", err);
  }
}

function obtenerPermisosActuales() {
  return PERMISOS_POR_ROL[sesionActual.rol] || PERMISOS_POR_ROL.cliente;
}

function tienePermisoVista(idVista) {
  const permisos = obtenerPermisosActuales();
  return permisos.vistas.includes(idVista);
}

async function registrarAccesoEnSupabase(usuario, rol) {
  if (typeof supabaseClient === "undefined" || !supabaseClient) return;
  try {
    await supabaseClient.from("Usuario").upsert(
      [{ usuario, rol, ultimoAcceso: new Date().toISOString() }],
      { onConflict: "usuario" }
    );
  } catch (err) {
    // Opcional si la tabla Usuario aún no existe en Supabase
  }
}

function aplicarPermisosEnInterfaz() {
  const permisos = obtenerPermisosActuales();

  // Ocultar o mostrar enlaces del menú según rol
  document.querySelectorAll("#navegacionPrincipal a[data-ir-vista]").forEach((enlace) => {
    const vistaDestino = enlace.dataset.irVista;
    enlace.classList.toggle("oculto", !permisos.vistas.includes(vistaDestino));
  });

  // Botón de login / sesión activa
  const btnLogin = document.getElementById("botonAbrirLogin");
  if (btnLogin) {
    if (sesionActual.autenticado) {
      btnLogin.textContent = `👤 ${permisos.etiqueta} (Salir)`;
      btnLogin.title = `Sesión iniciada como ${sesionActual.usuario || permisos.etiqueta}. Clic para cerrar sesión.`;
    } else {
      btnLogin.textContent = "Iniciar Sesión";
      btnLogin.title = "Iniciar sesión por rol";
    }
  }

  // Controles de acción según permisos
  document.querySelectorAll('[data-abrir="modalCita"]').forEach((btn) => {
    const esCredito = btn.textContent.toLowerCase().includes("crédito");
    const permitido = esCredito ? permisos.puedePedirCredito : permisos.puedeAgendarCita;
    btn.classList.toggle("oculto", !permitido);
  });

  const btnNuevoContrato = document.getElementById("botonNuevoContrato");
  if (btnNuevoContrato) {
    btnNuevoContrato.classList.toggle("oculto", !permisos.puedeGestionarContratos);
  }

  const selectorEstadoContrato = document.getElementById("selectorEstadoContrato");
  if (selectorEstadoContrato) {
    selectorEstadoContrato.disabled = !permisos.puedeGestionarContratos;
  }

  // Si la vista actual ya no está permitida, volver a la bienvenida
  const vistaActiva = document.querySelector(".vista-pagina:not(.oculto)");
  if (vistaActiva && !tienePermisoVista(vistaActiva.id) && typeof activarVista === "function") {
    activarVista("vistaBienvenida");
  }
}

async function iniciarSesionRol({ usuario, rol }) {
  if (!PERMISOS_POR_ROL[rol]) return;
  sesionActual.autenticado = true;
  sesionActual.usuario = usuario.trim();
  sesionActual.rol = rol;
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesionActual));

  await registrarAccesoEnSupabase(sesionActual.usuario, sesionActual.rol);
  aplicarPermisosEnInterfaz();

  document.getElementById("modalLogin")?.close();
  if (typeof activarVista === "function") {
    activarVista("vistaInicio");
  }
  if (typeof mostrarNotificacion === "function") {
    mostrarNotificacion(`Sesión iniciada como ${PERMISOS_POR_ROL[rol].etiqueta}.`);
  }
}

function cerrarSesionRol() {
  sesionActual.autenticado = false;
  sesionActual.usuario = "";
  sesionActual.rol = "cliente";
  localStorage.removeItem(CLAVE_SESION);
  aplicarPermisosEnInterfaz();
  if (typeof activarVista === "function") {
    activarVista("vistaInicio");
  }
  if (typeof mostrarNotificacion === "function") {
    mostrarNotificacion("Sesión cerrada. Modo público/cliente activo.");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  cargarSesionGuardada();
  aplicarPermisosEnInterfaz();

  document.getElementById("botonAbrirLogin")?.addEventListener("click", () => {
    if (sesionActual.autenticado) {
      cerrarSesionRol();
      return;
    }
    const selectRol = document.getElementById("selectRolLogin");
    if (selectRol) selectRol.value = sesionActual.rol;
    document.getElementById("modalLogin")?.showModal();
  });

  document.getElementById("formularioLogin")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const datos = new FormData(e.target);
    await iniciarSesionRol({
      usuario: datos.get("usuario") || "",
      rol: datos.get("rol") || "cliente"
    });
    e.target.reset();
  });
});