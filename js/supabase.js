const SUPABASE_URL = "https://denopxwboyudlbmltjob.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_NPIjcjgseUEDQKjK9tJSKw_JL9wcEy-";

const supabaseClient = window.supabase
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

async function probarConexionSupabase() {
    if (!supabaseClient) {
        console.warn("No se cargó la librería de Supabase.");
        return;
    }

    const { data, error } = await supabaseClient
        .from("Propiedad")
        .select("*")
        .limit(5);

    if (error) {
        console.error("Error conectando con Supabase:", error.message);
    } else {
        console.log("Conectado a Supabase. Propiedades:", data);
    }
}

document.addEventListener("DOMContentLoaded", probarConexionSupabase);
