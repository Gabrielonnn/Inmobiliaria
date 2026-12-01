const CLAVE_SESION = "sagi_sesion_v1";
const CLAVE_USUARIOS_LOCAL = "sagi_usuarios_registrados_v1";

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

function normalizarCorreo(correo) {
  return String(correo || "").trim().toLowerCase();
}

function leerUsuariosLocales() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_USUARIOS_LOCAL) || "[]");
  } catch {
    return [];
  }
}

function guardarUsuarioLocal(nuevoUsuario) {
  const lista = leerUsuariosLocales().filter(
    (u) => normalizarCorreo(u.usuario) !== normalizarCorreo(nuevoUsuario.usuario)
  );
  lista.push(nuevoUsuario);
  localStorage.setItem(CLAVE_USUARIOS_LOCAL, JSON.stringify(lista));
}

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

function aplicarPermisosEnInterfaz() {
  const permisos = obtenerPermisosActuales();

  document.querySelectorAll("#navegacionPrincipal a[data-ir-vista]").forEach((enlace) => {
    const vistaDestino = enlace.dataset.irVista;
    enlace.classList.toggle("oculto", !permisos.vistas.includes(vistaDestino));
  });

  const btnLogin = document.getElementById("botonAbrirLogin");
  if (btnLogin) {
    if (sesionActual.autenticado) {
      btnLogin.textContent = `👤 ${permisos.etiqueta} (Salir)`;
      btnLogin.title = `Sesión iniciada como ${sesionActual.usuario} (${permisos.etiqueta}). Clic para cerrar sesión.`;
    } else {
      btnLogin.textContent = "Iniciar Sesión";
      btnLogin.title = "Iniciar sesión o registrarse";
    }
  }

  document.querySelectorAll('[data-abrir="modalCita"]').forEach((btn) => {
    const esCredito = btn.textContent.toLowerCase().includes("crédito");
    const permitido = esCredito ? permisos.puedePedirCredito : permisos.puedeAgendarCita;
    btn.classList.toggle("oculto", !permitido);
  });

  const btnNuevoContrato = document.getElementById("botonNuevoContrato");
  if (btnNuevoContrato) {
    btnNuevoContrato.classList.toggle("oculto", !permisos.puedeGestionarContratos);
  }

  const filtroEstadoContrato = document.getElementById("filtroEstadoContrato");
  if (filtroEstadoContrato) {
    filtroEstadoContrato.disabled = !permisos.puedeGestionarContratos;
  }

  const vistaActiva = document.querySelector(".vista-pagina:not(.oculto)");
  if (vistaActiva && !tienePermisoVista(vistaActiva.id) && typeof activarVista === "function") {
    activarVista("vistaBienvenida");
  }
}

function alternarPestanaAuth(modo) {
  const esRegistro = modo === "registro";
  document.getElementById("tabLogin")?.classList.toggle("activa", !esRegistro);
  document.getElementById("tabRegistro")?.classList.toggle("activa", esRegistro);
  document.getElementById("formularioLogin")?.classList.toggle("oculto", esRegistro);
  document.getElementById("formularioRegistro")?.classList.toggle("oculto", !esRegistro);

  const titulo = document.getElementById("tituloModalAuth");
  if (titulo) {
    titulo.textContent = esRegistro ? "Crear cuenta" : "Iniciar sesión";
  }
}

function activarSesionEnApp(correo, rol) {
  sesionActual.autenticado = true;
  sesionActual.usuario = correo;
  sesionActual.rol = PERMISOS_POR_ROL[rol] ? rol : "cliente";
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesionActual));

  aplicarPermisosEnInterfaz();
  document.getElementById("modalLogin")?.close();

  if (typeof activarVista === "function") {
    activarVista("vistaInicio");
  }
  if (typeof mostrarNotificacion === "function") {
    mostrarNotificacion(`Bienvenido ${correo} · Rol: ${PERMISOS_POR_ROL[sesionActual.rol].etiqueta}`);
  }
}

async function registrarUsuarioConRol({ correo, password, rol }) {
  const correoNorm = normalizarCorreo(correo);
  const clave = String(password || "").trim();

  if (!correoNorm || !clave) {
    mostrarNotificacion?.("Completa tu correo y contraseña.");
    return;
  }
  if (!PERMISOS_POR_ROL[rol]) {
    mostrarNotificacion?.("Selecciona un rol válido.");
    return;
  }

  let guardadoEnSupabase = false;

  if (typeof supabaseClient !== "undefined" && supabaseClient) {
    try {
      const { data: existente } = await supabaseClient
        .from("Usuario")
        .select("usuario")
        .eq("usuario", correoNorm)
        .limit(1);

      if (Array.isArray(existente) && existente.length > 0) {
        mostrarNotificacion?.("Ese correo ya está registrado. Inicia sesión con tu contraseña.");
        alternarPestanaAuth("login");
        return;
      }

      const { error } = await supabaseClient.from("Usuario").insert([{
        usuario: correoNorm,
        password: clave,
        rol,
        ultimoAcceso: new Date().toISOString()
      }]);

      if (!error) {
        guardadoEnSupabase = true;
      } else {
        console.warn("No se pudo guardar en tabla Usuario de Supabase:", error.message);
      }
    } catch (err) {
      console.warn("Error de conexión al registrar usuario:", err);
    }
  }

  // Verificar duplicado en respaldo local si no respondió Supabase
  if (!guardadoEnSupabase) {
    const yaLocal = leerUsuariosLocales().some((u) => normalizarCorreo(u.usuario) === correoNorm);
    if (yaLocal) {
      mostrarNotificacion?.("Ese correo ya está registrado. Inicia sesión con tu contraseña.");
      alternarPestanaAuth("login");
      return;
    }
  }

  guardarUsuarioLocal({ usuario: correoNorm, password: clave, rol });
  activarSesionEnApp(correoNorm, rol);
}

async function iniciarSesionConCredenciales({ correo, password }) {
  const correoNorm = normalizarCorreo(correo);
  const clave = String(password || "").trim();

  if (!correoNorm || !clave) {
    mostrarNotificacion?.("Ingresa tu correo y contraseña.");
    return;
  }

  let usuarioEncontrado = null;

  // 1. Buscar primero en Supabase
  if (typeof supabaseClient !== "undefined" && supabaseClient) {
    try {
      const { data, error } = await supabaseClient
        .from("Usuario")
        .select("usuario, password, rol")
        .eq("usuario", correoNorm)
        .limit(1);

      if (!error && Array.isArray(data) && data.length > 0) {
        usuarioEncontrado = data[0];
      }
    } catch (err) {
      console.warn("Error consultando Usuario en Supabase:", err);
    }
  }

  // 2. Respaldo en localStorage si no estaba en Supabase
  if (!usuarioEncontrado) {
    usuarioEncontrado = leerUsuariosLocales().find(
      (u) => normalizarCorreo(u.usuario) === correoNorm
    ) || null;
  }

  if (!usuarioEncontrado) {
    mostrarNotificacion?.("No existe una cuenta con ese correo. Regístrate primero.");
    alternarPestanaAuth("registro");
    const inputReg = document.querySelector('#formularioRegistro input[name="correo"]');
    if (inputReg) inputReg.value = correoNorm;
    return;
  }

  if (String(usuarioEncontrado.password) !== clave) {
    mostrarNotificacion?.("Contraseña incorrecta. Intenta de nuevo.");
    return;
  }

  // Actualizar último acceso en Supabase si existe
  if (typeof supabaseClient !== "undefined" && supabaseClient) {
    supabaseClient
      .from("Usuario")
      .update({ ultimoAcceso: new Date().toISOString() })
      .eq("usuario", correoNorm)
      .then(() => {});
  }

  activarSesionEnApp(correoNorm, usuarioEncontrado.rol);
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

  document.getElementById("tabLogin")?.addEventListener("click", () => {
    alternarPestanaAuth("login");
  });

  document.getElementById("tabRegistro")?.addEventListener("click", () => {
    alternarPestanaAuth("registro");
  });

  document.getElementById("botonAbrirLogin")?.addEventListener("click", () => {
    if (sesionActual.autenticado) {
      cerrarSesionRol();
      return;
    }
    alternarPestanaAuth("login");
    document.getElementById("modalLogin")?.showModal();
  });

  document.getElementById("formularioLogin")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const datos = new FormData(e.target);
    await iniciarSesionConCredenciales({
      correo: datos.get("correo"),
      password: datos.get("password")
    });
    e.target.reset();
  });

  document.getElementById("formularioRegistro")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const datos = new FormData(e.target);
    await registrarUsuarioConRol({
      correo: datos.get("correo"),
      password: datos.get("password"),
      rol: datos.get("rol")
    });
    e.target.reset();
  });
});