# Inmobiliaria
# Sistema de Gestión Inmobiliaria

Aplicación web para la visualización, filtrado, administración de propiedades y generación de contratos inmobiliarios conectada a **Supabase** como backend como servicio (BaaS).

---

## Características Principales

* **Catálogo de Propiedades:** Visualización dinámica del inventario inmobiliario disponible (venta y renta).
* **Filtrado Avanzado:** Búsqueda y filtrado de inmuebles por tipo de operación, precio, ubicación y características (`js/filtros.js`).
* **Gestión de Contratos:** Módulo dedicado para la creación, cálculo y administración de contratos inmobiliarios (`js/contratos.js`).
* **Persistencia en la Nube:** Integración con base de datos PostgreSQL mediante el cliente oficial de Supabase (`js/supabase.js`).

---

## Estructura del Proyecto

```text
Inmobiliaria-main/
├── css/
│   └── estilos.css        # Estilos globales y diseño responsivo
├── imagenes/
│   └── id_1.png ...       # Recursos gráficos de propiedades
├── js/
│   ├── app.js             # Lógica principal e inicialización de vistas
│   ├── contratos.js       # Gestión y generación de contratos
│   ├── filtros.js         # Lógica de búsqueda y filtrado de inmuebles
│   ├── propiedades.js     # Operaciones CRUD y renderizado de propiedades
│   └── supabase.js        # Configuración y cliente de conexión a Supabase
├── index.html             # Punto de entrada principal de la aplicación
└── README.md              # Documentación del proyecto
