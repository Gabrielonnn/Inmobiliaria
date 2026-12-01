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

    return {
        id: Number(idProp),
        idEspecificacion: espec?.idEspecificacion ?? fila.idEspecificacion ?? null,
        idCatalogo: catalogo?.idCatalogo ?? fila.idCatalogo ?? null,
        idValuador: fila.idValuador ?? valuador?.idValuador ?? null,
        valuadorNombre: valuador?.nombre || "",
        titulo,
        operacion: fila.operacion || inferirOperacion(tipoInmueble, precioNum, estadoProp),
        estado: estadoProp,
        ciudad: catalogo?.nombreRegion || fila.ciudad || respaldo.ciudad || "Mazatlán",
        zona,
        tipo: tipoInmueble,
        precioMXN: precioNum,
        recamaras: Number(espec?.habitaciones ?? respaldo.recamaras ?? 0),
        banos: Number(espec?.banos ?? respaldo.banos ?? 1),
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