const TIPO_CAMBIO_USD = 18.5;

const PROPIEDADES_INICIALES = [
    {
        id: 1,
        titulo: "Residencia Maria Dorado",
        operacion: "Venta",
        estado: "Disponible",
        ciudad: "Mazatlán",
        zona: "Cerritos",
        tipo: "Casa",
        precioMXN: 6800000.00,
        recamaras: 4,
        banos: 4,
        superficie: 310,
        asesor: "Usiel Garcia",
        iniciales: "UG",
        imagen: "imagenes/id_1_2.jpg",
        descripcion: "Residencia moderna con alberca, terraza, acabados de lujo y opcion a financiamiento hipotecario con Credix SOFOM."
    },
    {
        id: 2,
        titulo: "Departamento Vista Pacifico",
        operacion: "Renta",
        estado: "Disponible",
        ciudad: "Mazatlán",
        zona: "Zona Dorada",
        tipo: "Departamento",
        precioMXN: 24500.00,
        recamaras: 2,
        banos: 2,
        superficie: 115,
        asesor: "Gabriel Romero",
        iniciales: "GR",
        imagen: "imagenes/id_2.png",
        descripcion: "Departamento amueblado con vista al mar, balcon, amenidades y acceso controlado en Zona Dorada."
    },
    {
        id: 3,
        titulo: "Casa Residencial Tres Rios",
        operacion: "Venta",
        estado: "Disponible",
        ciudad: "Culiacán",
        zona: "Tres Rios",
        tipo: "Casa",
        precioMXN: 4250000.00,
        recamaras: 3,
        banos: 3,
        superficie: 210,
        asesor: "Mario Caro",
        iniciales: "MC",
        imagen: "imagenes/id_3.png",
        descripcion: "Casa moderna en privada con seguridad 24/7, cocina integral y opcion a credito hipotecario con Credix SOFOM."
    },
    {
        id: 4,
        titulo: "Casa Contemporanea La Primavera",
        operacion: "Venta",
        estado: "Disponible",
        ciudad: "Culiacán",
        zona: "La Primavera",
        tipo: "Casa",
        precioMXN: 5400000.00,
        recamaras: 3,
        banos: 4,
        superficie: 245,
        asesor: "Usiel Garcia",
        iniciales: "UG",
        imagen: "imagenes/id_4.png",
        descripcion: "Residencia contemporanea con jardin amplio, cochera techada para dos autos y opcion a credito hipotecario con Credix SOFOM."
    },
    {
        id: 5,
        titulo: "Casa Equipada Chapultepec",
        operacion: "Renta",
        estado: "Disponible",
        ciudad: "Culiacán",
        zona: "Chapultepec",
        tipo: "Casa",
        precioMXN: 22000.00,
        recamaras: 3,
        banos: 3,
        superficie: 185,
        asesor: "Usiel Garcia",
        iniciales: "UG",
        imagen: "imagenes/id_5.png",
        descripcion: "Casa totalmente equipada y climatizada cerca del parque, ideal para familias o ejecutivos, con patio y cuarto de lavado."
    },
    {
        id: 6,
        titulo: "Torre Marina Preventa",
        operacion: "Preventa",
        estado: "Disponible",
        ciudad: "Mazatlán",
        zona: "Sabalo Country",
        tipo: "Departamento",
        precioMXN: 3650000.00,
        recamaras: 2,
        banos: 2,
        superficie: 105,
        asesor: "Usiel Garcia",
        iniciales: "UG",
        imagen: "imagenes/id_6.png",
        descripcion: "Proyecto en preventa con alta plusvalia, alberca infinity, gimnasio y planes de enganche directo o financiamiento Credix SOFOM."
    },
    {
        id: 7,
        titulo: "Residencia Marina del Sol",
        operacion: "Venta",
        estado: "Disponible",
        ciudad: "Mazatlán",
        zona: "Cerritos",
        tipo: "Casa",
        precioMXN: 7250000,
        recamaras: 4,
        banos: 3,
        superficie: 280,
        asesor: "Usiel Garcia",
        iniciales: "UG",
        imagen: "imagenes/id_1_2.jpg",
        descripcion: "Casa amplia con terraza y espacios familiares en una zona residencial cercana a la playa."
    },
    {
        id: 8,
        titulo: "Condominio Costa Azul",
        operacion: "Renta",
        estado: "Disponible",
        ciudad: "Mazatlán",
        zona: "Sabalo Country",
        tipo: "Departamento",
        precioMXN: 28500,
        recamaras: 2,
        banos: 2,
        superficie: 98,
        asesor: "Gabriel Romero",
        iniciales: "GR",
        imagen: "imagenes/id_2.png",
        descripcion: "Departamento amueblado con balcon, alberca compartida y acceso controlado."
    },
    {
        id: 9,
        titulo: "Departamento Tres Rios",
        operacion: "Venta",
        estado: "Disponible",
        ciudad: "Culiacán",
        zona: "Tres Rios",
        tipo: "Departamento",
        precioMXN: 3200000,
        recamaras: 2,
        banos: 2,
        superficie: 104,
        asesor: "Mario Caro",
        iniciales: "MC",
        imagen: "imagenes/id_6.png",
        descripcion: "Departamento con distribucion funcional, estacionamiento y servicios cercanos."
    },
    {
        id: 10,
        titulo: "Casa Nueva La Primavera",
        operacion: "Preventa",
        estado: "Disponible",
        ciudad: "Culiacán",
        zona: "La Primavera",
        tipo: "Casa",
        precioMXN: 4800000,
        recamaras: 3,
        banos: 3,
        superficie: 215,
        asesor: "Usiel Garcia",
        iniciales: "UG",
        imagen: "imagenes/id_3.png",
        descripcion: "Casa en desarrollo con patio y espacios personalizables durante la etapa de preventa."
    },
    {
        id: 11,
        titulo: "Departamento Roma Norte",
        operacion: "Venta",
        estado: "Disponible",
        ciudad: "Ciudad de México",
        zona: "Roma Norte",
        tipo: "Departamento",
        precioMXN: 5900000,
        recamaras: 2,
        banos: 2,
        superficie: 110,
        asesor: "Gabriel Romero",
        iniciales: "GR",
        imagen: "imagenes/id_2.png",
        descripcion: "Departamento iluminado cerca de comercios, parques y transporte publico."
    },
    {
        id: 12,
        titulo: "Casa Coyoacan",
        operacion: "Renta",
        estado: "Disponible",
        ciudad: "Ciudad de México",
        zona: "Coyoacan",
        tipo: "Casa",
        precioMXN: 39000,
        recamaras: 3,
        banos: 2,
        superficie: 180,
        asesor: "Mario Caro",
        iniciales: "MC",
        imagen: "imagenes/id_5.png",
        descripcion: "Casa con patio y areas independientes en una zona residencial tranquila."
    },
    {
        id: 13,
        titulo: "Residencia Providencia",
        operacion: "Venta",
        estado: "Disponible",
        ciudad: "Guadalajara",
        zona: "Providencia",
        tipo: "Casa",
        precioMXN: 6100000,
        recamaras: 4,
        banos: 3,
        superficie: 260,
        asesor: "Usiel Garcia",
        iniciales: "UG",
        imagen: "imagenes/id_1_2.jpg",
        descripcion: "Residencia con jardin y cochera, ubicada cerca de servicios y vias principales."
    },
    {
        id: 14,
        titulo: "Departamento Chapalita",
        operacion: "Renta",
        estado: "Disponible",
        ciudad: "Guadalajara",
        zona: "Chapalita",
        tipo: "Departamento",
        precioMXN: 21000,
        recamaras: 2,
        banos: 2,
        superficie: 95,
        asesor: "Gabriel Romero",
        iniciales: "GR",
        imagen: "imagenes/id_6.png",
        descripcion: "Departamento equipado con vigilancia y facil acceso a zonas comerciales."
    },
    {
        id: 15,
        titulo: "Torre Valle Oriente",
        operacion: "Preventa",
        estado: "Disponible",
        ciudad: "Monterrey",
        zona: "Valle Oriente",
        tipo: "Departamento",
        precioMXN: 6800000,
        recamaras: 2,
        banos: 2,
        superficie: 105,
        asesor: "Mario Caro",
        iniciales: "MC",
        imagen: "imagenes/id_2.png",
        descripcion: "Departamento en desarrollo con amenidades y esquema de pagos durante la preventa."
    },
    {
        id: 16,
        titulo: "Casa Contry",
        operacion: "Renta",
        estado: "Disponible",
        ciudad: "Monterrey",
        zona: "Contry",
        tipo: "Casa",
        precioMXN: 35000,
        recamaras: 3,
        banos: 3,
        superficie: 220,
        asesor: "Usiel Garcia",
        iniciales: "UG",
        imagen: "imagenes/id_3.png",
        descripcion: "Casa familiar con patio, cochera y espacios amplios para estancia prolongada."
    },
    {
        id: 17,
        titulo: "Residencia Del Valle",
        operacion: "Venta",
        estado: "Disponible",
        ciudad: "San Pedro Garza García",
        zona: "Del Valle",
        tipo: "Casa",
        precioMXN: 12500000,
        recamaras: 4,
        banos: 4,
        superficie: 380,
        asesor: "Mario Caro",
        iniciales: "MC",
        imagen: "imagenes/id_5.png",
        descripcion: "Residencia con espacios amplios y jardin en una zona residencial consolidada."
    },
    {
        id: 18,
        titulo: "Departamento Valle Oriente",
        operacion: "Preventa",
        estado: "Disponible",
        ciudad: "San Pedro Garza García",
        zona: "Valle Oriente",
        tipo: "Departamento",
        precioMXN: 8200000,
        recamaras: 3,
        banos: 2,
        superficie: 150,
        asesor: "Gabriel Romero",
        iniciales: "GR",
        imagen: "imagenes/id_6.png",
        descripcion: "Departamento en preventa con distribucion contemporanea y amenidades residenciales."
    }
];

function normalizarTexto(texto) {
    return String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();
}

function extraerPrimerElemento(relacion) {
    if (Array.isArray(relacion)) return relacion[0] || null;
    return relacion || null;
}

function separarDireccionYZona(direccionCompleta, respaldoTitulo, respaldoZona) {
    const raw = String(direccionCompleta || "").trim();
    if (!raw) {
        return { titulo: respaldoTitulo, zona: respaldoZona };
    }
    const partes = raw.split("·").map((p) => p.trim()).filter(Boolean);
    if (partes.length >= 2) {
        return {
            titulo: partes[0],
            zona: partes.slice(1).join(" · ")
        };
    }
    return {
        titulo: raw,
        zona: respaldoZona || raw
    };
}

function quitarCiudadDeZona(zona, ciudad) {
    const partes = String(zona || "").split("·").map((parte) => parte.trim()).filter(Boolean);
    if (partes.length && normalizarTexto(partes[partes.length - 1]) === normalizarTexto(ciudad)) {
        partes.pop();
    }
    return partes.join(" · ");
}

function formatearUbicacionPropiedad(propiedad) {
    const zona = normalizarTexto(propiedad.zona) === normalizarTexto(propiedad.ciudad)
        ? ""
        : String(propiedad.zona || "").trim();
    return [zona, propiedad.ciudad].filter(Boolean).join(", ");
}

function inferirOperacion(tipoInmueble, precio, estado) {
    const tipoNorm = normalizarTexto(tipoInmueble);
    const estadoNorm = normalizarTexto(estado);
    if (estadoNorm === "preventa" || tipoNorm.includes("preventa")) {
        return "Preventa";
    }
    if (tipoNorm.includes("renta") || (Number(precio) > 0 && Number(precio) <= 120000)) {
        return "Renta";
    }
    return "Venta";
}

function normalizarPropiedadBD(fila, indice) {
    const catalogo = extraerPrimerElemento(fila.CatalogoDePropiedades);
    const espec = extraerPrimerElemento(fila.EspecificacionInmueble);
    const foto = extraerPrimerElemento(fila.FotografiaPropiedad);
    const valuador = extraerPrimerElemento(fila.Valuador);

    const respaldo = PROPIEDADES_INICIALES[indice % PROPIEDADES_INICIALES.length];
    const idProp = fila.idPropiedad ?? fila.id ?? indice + 1;
    const { titulo, zona } = separarDireccionYZona(
        fila.direccion,
        respaldo.titulo,
        respaldo.zona
    );

    const asesorNombre = fila.asesor || respaldo.asesor || "Usiel Garcia";
    const partesNombre = String(asesorNombre).trim().split(/\s+/);
    const iniciales = ((partesNombre[0]?.[0] || "U") + (partesNombre[1]?.[0] || "G")).toUpperCase();

    const tipoInmueble = espec?.tipoInmueble || respaldo.tipo || "Casa";
    const precioNum = Number(fila.precio ?? respaldo.precioMXN ?? 0);
    const estadoProp = fila.estado || "Disponible";
    const ciudad = catalogo?.nombreRegion || fila.ciudad || respaldo.ciudad || "Mazatlán";

    return {
        id: Number(idProp),
        idEspecificacion: espec?.idEspecificacion ?? fila.idEspecificacion ?? null,
        idCatalogo: catalogo?.idCatalogo ?? fila.idCatalogo ?? null,
        idFotografia: foto?.idFotografia ?? null,
        idValuador: fila.idValuador ?? valuador?.idValuador ?? null,
        valuadorNombre: valuador?.nombre || "",
        titulo,
        operacion: fila.operacion || inferirOperacion(tipoInmueble, precioNum, estadoProp),
        estado: estadoProp,
        ciudad,
        zona: quitarCiudadDeZona(zona, ciudad),
        tipo: tipoInmueble,
        precioMXN: precioNum,
        recamaras: Number(espec?.habitaciones ?? respaldo.recamaras ?? 0),
        banos: espec?.banos !== null && espec?.banos !== undefined
            ? Number(espec.banos)
            : (respaldo.banos ?? 0),
        superficie: Number(espec?.superficie ?? respaldo.superficie ?? 0),
        asesor: asesorNombre,
        iniciales,
        imagen: foto?.urlFotografia || fila.imagen || respaldo.imagen,
        descripcion: espec?.descripcion || fila.descripcion || respaldo.descripcion
    };
}

async function cargarPropiedadesDesdeSupabase() {
    if (typeof supabaseClient === "undefined" || !supabaseClient) {
        return null;
    }

    try {
        const { data, error } = await supabaseClient
            .from("Propiedad")
            .select(`
                idPropiedad,
                idCatalogo,
                idEspecificacion,
                idValuador,
                direccion,
                precio,
                estado,
                CatalogoDePropiedades ( idCatalogo, nombreRegion ),
                EspecificacionInmueble ( idEspecificacion, tipoInmueble, superficie, habitaciones, banos, descripcion ),
                FotografiaPropiedad ( idFotografia, urlFotografia ),
                Valuador ( idValuador, nombre, cedulaProfesional )
            `)
            .order("idPropiedad", { ascending: true });

        if (error) {
            console.warn("No se pudo leer Propiedad en Supabase:", error.message);
            return null;
        }

        if (!Array.isArray(data) || data.length === 0) {
            return null;
        }

        return data.map(normalizarPropiedadBD);
    } catch (err) {
        console.warn("Error de red al leer Propiedad en Supabase:", err);
        return null;
    }
}

async function actualizarPropiedadEnSupabase(datosEditados) {
    const idProp = Number(datosEditados.id);
    if (!idProp) {
        throw new Error("ID de propiedad no válido.");
    }

    const tituloLimpio = String(datosEditados.titulo || "").trim();
    const zonaLimpia = String(datosEditados.zona || "").trim();
    const direccionGuardar = zonaLimpia && !normalizarTexto(tituloLimpio).includes(normalizarTexto(zonaLimpia))
        ? `${tituloLimpio} · ${zonaLimpia}`
        : tituloLimpio;

    const precioNum = Number(datosEditados.precioMXN || 0);
    const estadoLimpio = String(datosEditados.estado || "Disponible").trim();

    if (typeof supabaseClient !== "undefined" && supabaseClient) {
        const { error: errorProp } = await supabaseClient
            .from("Propiedad")
            .update({
                direccion: direccionGuardar,
                precio: precioNum,
                estado: estadoLimpio
            })
            .eq("idPropiedad", idProp);

        if (errorProp) {
            throw new Error(`Propiedad: ${errorProp.message}`);
        }

        if (datosEditados.idEspecificacion) {
            const { error: errorEspec } = await supabaseClient
                .from("EspecificacionInmueble")
                .update({
                    tipoInmueble: String(datosEditados.tipo || "Casa").trim(),
                    superficie: Number(datosEditados.superficie || 0),
                    habitaciones: Number(datosEditados.recamaras || 0),
                    banos: Number(datosEditados.banos ?? 0),
                    descripcion: String(datosEditados.descripcion || "").trim()
                })
                .eq("idEspecificacion", Number(datosEditados.idEspecificacion));

            if (errorEspec) {
                throw new Error(`EspecificacionInmueble: ${errorEspec.message}`);
            }
        }
    }

    return {
        ...datosEditados,
        id: idProp,
        titulo: tituloLimpio,
        zona: zonaLimpia,
        precioMXN: precioNum,
        estado: estadoLimpio
    };
}