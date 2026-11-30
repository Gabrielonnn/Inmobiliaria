const TIPO_CAMBIO_USD = 18.5;
const PROPIEDADES_INICIALES = [
    {
        id: 1,
        titulo:"Residencia Maria Dorado",
        operacion:"Venta",
        estado:"Disponible",
        ciudad:"Mazatlan",
        zona:"Cerritos",
        tipo:"Casa",
        precioMXN: 6800000.00,
        recamaras:4,
        banos: 3.5,
        superficie: 310,
        asesor:"Usiel Garcia",
        iniciales:"UG",
        imagen:"imagenes/id_1.png",
        descripcion:"Residencia moderna con alberca, terraza, acabados de lujo y opcion a financiamiento hipotecario con Credix SOFOM.",
    },
    {
        id: 2,
        titulo: "Departamento Vista Pacifico",
        operacion: "Renta",
        estado: "Disponible",
        ciudad: "Mazatlan",
        zona: "Zona Dorada",
        tipo: "Departamento",
        precioMXN: 24500.00,
        recamaras: 2,
        banos: 2.0,
        superficie: 115,
        asesor: "Gabriel Romero",
        iniciales: "GR",
        imagen: "imagenes/id_2.png",
        descripcion: "Departamento amueblado con vista al mar, balcon, amenidades y acceso controlado en Zona Dorada.",
    },
    {
        id: 3,
        titulo: "Casa Residencial Tres Rios",
        operacion: "Venta",
        estado: "Disponible",
        ciudad: "Culiacan",
        zona: "Tres Rios",
        tipo: "Casa",
        precioMXN: 4250000.00,
        recamaras: 3,
        banos: 2.5,
        superficie: 210,
        asesor: "Mario Caro",
        iniciales: "MC",
        imagen: "imagenes/id_3.png",
        descripcion: "Casa moderna en privada con seguridad 24/7, cocina integral y opcion a credito hipotecario con Credix SOFOM.",
    },
    {
        id: 4,
        titulo: "Casa Contemporanea La Primavera",
        operacion: "Venta",
        estado: "Disponible",
        ciudad: "Culiacan",
        zona: "La Primavera",
        tipo: "Casa",
        precioMXN: 5400000.00,
        recamaras: 3,
        banos: 3.5,
        superficie: 245,
        asesor: "Usiel Garcia",
        iniciales: "UG",
        imagen: "imagenes/id_4.png",
        descripcion: "Residencia contemporanea con jardin amplio, cochera techada para dos autos y opcion a credito hipotecario con Credix SOFOM.",
    },
    {
        id: 5,
        titulo: "Casa Equipada Chapultepec",
        operacion: "Renta",
        estado: "Disponible",
        ciudad: "Culiacan",
        zona: "Chapultepec",
        tipo: "Casa",
        precioMXN: 22000.00,
        recamaras: 3,
        banos: 2.5,
        superficie: 185,
        asesor: "Usiel Garcia",
        iniciales: "UG",
        imagen: "imagenes/id_5.png",
        descripcion: "Casa totalmente equipada y climatizada cerca del parque, ideal para familias o ejecutivos, con patio y cuarto de lavado.",
    },
    {
        id: 6,
        titulo: "Torre Marina Preventa",
        operacion: "Preventas & Inversion",
        estado: "Preventa",
        ciudad: "Mazatlan",
        zona: "Sabalo Country",
        tipo: "Departamento",
        precioMXN: 3650000.00,
        recamaras: 2,
        banos: 2.0,
        superficie: 105,
        asesor: "Usiel Garcia",
        iniciales: "UG",
        imagen: "imagenes/id_6.png",
        descripcion: "Proyecto en preventa con alta plusvalia, alberca infinity, gimnasio y planes de enganche directo o financiamiento Credix SOFOM.",
    }
];
function normalizarPropiedadBD(fila, indice) {
    const asesorNombre = fila.asesor || fila.nombreAsesor || fila.nombre_asesor || "Mariana Salgado";
    const partes = String(asesorNombre).trim().split(/\s+/);
    const iniciales = (partes[0]?.[0] || "M") + (partes[1]?.[0] || "S");

    return {
        id: fila.id ?? fila.idPropiedad ?? fila.id_propiedad ?? indice + 1,
        titulo: fila.titulo || fila.nombre || `Propiedad #${indice + 1}`,
        operacion: fila.operacion || fila.modalidad || "Venta",
        estado: fila.estado || "Disponible",
        ciudad: fila.ciudad || fila.ubicacion || "México",
        zona: fila.zona || fila.colonia || fila.direccion || "Zona exclusiva",
        tipo: fila.tipo || fila.tipoInmueble || fila.tipo_inmueble || "Casa",
        precioMXN: Number(fila.precioMXN ?? fila.precio_mxn ?? fila.precio ?? 0),
        recamaras: Number(fila.recamaras ?? fila.habitaciones ?? 0),
        banos: Number(fila.banos ?? 1),
        superficie: Number(fila.superficie ?? fila.metrosCuadrados ?? fila.metros_cuadrados ?? fila.m2 ?? 0),
        asesor: asesorNombre,
        iniciales: iniciales.toUpperCase(),
        imagen: fila.imagen || fila.imagen_url || PROPIEDADES_INICIALES[indice % PROPIEDADES_INICIALES.length].imagen,
        descripcion: fila.descripcion || "Inmueble registrado en el portafolio de Inmobiliaria Sagi."
    };
    }

    async function cargarPropiedadesDesdeSupabase() {
    if (typeof supabaseClient === "undefined" || !supabaseClient) {
        return null;
    }

    try {
        const { data, error } = await supabaseClient
        .from("Propiedad")
        .select("*");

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