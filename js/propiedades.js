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
        titulo:"",
        operacion:"",
        estado:"",
        ciudad:"",
        zona:"",
        tipo:"",
        precioMXN: 0.0,
        recamaras:0,
        banos: 3.5,
        superficie: 0,
        asesor:"",
        iniciales:"",
        imagen:"",
        descripcion:"",
    },
    {
        id: 3,
        titulo:"",
        operacion:"",
        estado:"",
        ciudad:"",
        zona:"",
        tipo:"",
        precioMXN: 0.0,
        recamaras:0,
        banos: 3.5,
        superficie: 0,
        asesor:"",
        iniciales:"",
        imagen:"",
        descripcion:"",
    },
    {
        id: 4,
        titulo:"",
        operacion:"",
        estado:"",
        ciudad:"",
        zona:"",
        tipo:"",
        precioMXN: 0.0,
        recamaras:0,
        banos: 3.5,
        superficie: 0,
        asesor:"",
        iniciales:"",
        imagen:"",
        descripcion:"",
    },
    {
        id: 5,
        titulo:"",
        operacion:"",
        estado:"",
        ciudad:"",
        zona:"",
        tipo:"",
        precioMXN: 0.0,
        recamaras:0,
        banos: 3.5,
        superficie: 0,
        asesor:"",
        iniciales:"",
        imagen:"",
        descripcion:"",
    },
    {
        id: 6,
        titulo:"",
        operacion:"",
        estado:"",
        ciudad:"",
        zona:"",
        tipo:"",
        precioMXN: 0.0,
        recamaras:0,
        banos: 3.5,
        superficie: 0,
        asesor:"",
        iniciales:"",
        imagen:"",
        descripcion:"",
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