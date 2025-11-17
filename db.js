import mysql from 'mysql2/promise';

export const db = await mysql.createPool({
    host: "localhost",
    user: "root",
    password: "",
    database: "inventario",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Crear tabla historial_ventas si no existe (con mejor manejo de errores)
async function inicializarBD() {
    try {
        // Verificar si la columna imagen existe en productos
        const [columnas] = await db.query(
            "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = 'inventario' AND TABLE_NAME = 'productos' AND COLUMN_NAME = 'imagen'"
        );
        
        if (columnas.length === 0) {
            // Si no existe, agregarla
            await db.query("ALTER TABLE productos ADD COLUMN imagen VARCHAR(500) AFTER precio");
            console.log("✅ Columna imagen agregada a productos");
        }
        
        // Verificar si la tabla historial_ventas existe
        const [tablas] = await db.query(
            "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = 'inventario' AND TABLE_NAME = 'historial_ventas'"
        );
        
        if (tablas.length === 0) {
            // Si no existe, crearla
            await db.query(`
                CREATE TABLE historial_ventas (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    id_producto INT NOT NULL,
                    producto_nombre VARCHAR(100) NOT NULL,
                    cantidad_vendida INT NOT NULL,
                    precio_unitario DECIMAL(10, 2) NOT NULL,
                    total_venta DECIMAL(10, 2) NOT NULL,
                    fecha_venta TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);
            console.log("✅ Tabla historial_ventas creada");
        } else {
            console.log("✅ Tabla historial_ventas ya existe");
        }
    
        // Verificar o crear tabla de usuarios para autenticación
        const [tablasUsuarios] = await db.query(
            "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = 'inventario' AND TABLE_NAME = 'usuarios'"
        );

        if (tablasUsuarios.length === 0) {
            await db.query(`
                CREATE TABLE usuarios (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    nombre VARCHAR(100) NOT NULL,
                    email VARCHAR(150) NOT NULL UNIQUE,
                    password_hash VARCHAR(255) NOT NULL,
                    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);
            console.log("✅ Tabla usuarios creada");
        } else {
            console.log("✅ Tabla usuarios ya existe");
        }
    } catch (error) {
        console.error("⚠️ Error al inicializar BD:", error.message);
    }
}

// Ejecutar inicialización
await inicializarBD();
