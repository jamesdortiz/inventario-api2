import { Router } from "express";
import { db } from "./db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const router = Router();

// SECRET para JWT (cámbialo en producción o usa una variable de entorno)
const JWT_SECRET = process.env.JWT_SECRET || "cambiar_esto_secreto";

// Middleware para verificar token JWT
function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ message: "No token provided" });

    const parts = authHeader.split(' ');
    if (parts.length !== 2) return res.status(401).json({ message: "Token error" });

    const scheme = parts[0];
    const token = parts[1];

    if (!/^Bearer$/i.test(scheme)) return res.status(401).json({ message: "Token malformado" });

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.userId = decoded.id;
        next();
    } catch (err) {
        return res.status(401).json({ message: "Token inválido" });
    }
}

/* ==============================
   🔐 RUTAS DE AUTENTICACIÓN (REGISTER / LOGIN)
   ============================== */
router.post('/auth/register', async (req, res) => {
    const { nombre, email, password } = req.body;
    if (!nombre || !email || !password) {
        return res.status(400).json({ message: 'Faltan campos requeridos' });
    }

    try {
        // Verificar si ya existe usuario
        const [exist] = await db.query('SELECT id FROM usuarios WHERE email = ?', [email]);
        if (exist.length > 0) {
            return res.status(400).json({ message: 'El email ya está registrado' });
        }

        const saltRounds = 10;
        const hash = await bcrypt.hash(password, saltRounds);

        const [result] = await db.query(
            'INSERT INTO usuarios (nombre, email, password_hash) VALUES (?, ?, ?)',
            [nombre, email, hash]
        );

        res.json({ message: 'Usuario registrado', id: result.insertId });
    } catch (err) {
        console.error('Error register:', err.message);
        res.status(500).json({ message: 'Error interno' });
    }
});

router.post('/auth/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Faltan campos' });

    try {
        const [rows] = await db.query('SELECT id, nombre, password_hash FROM usuarios WHERE email = ?', [email]);
        if (rows.length === 0) return res.status(401).json({ message: 'Credenciales inválidas' });

        const user = rows[0];
        const match = await bcrypt.compare(password, user.password_hash);
        if (!match) return res.status(401).json({ message: 'Credenciales inválidas' });

        const token = jwt.sign({ id: user.id, email }, JWT_SECRET, { expiresIn: '1h' });
        res.json({ message: 'Autenticado', token, user: { id: user.id, nombre: user.nombre, email } });
    } catch (err) {
        console.error('Error login:', err.message);
        res.status(500).json({ message: 'Error interno' });
    }
});

/* ==============================
   🟢 GET → Obtener todos los productos
   ============================== */
router.get("/productos", async (req, res) => {
    const [rows] = await db.query("SELECT * FROM productos");
    res.json(rows);
});

/* ==============================
   🔵 POST → Agregar producto
   ============================== */
router.post("/productos", verifyToken, async (req, res) => {
    const { nombre, cantidad, precio, imagen } = req.body;

    const [result] = await db.query(
        "INSERT INTO productos(nombre, cantidad, precio, imagen) VALUES (?, ?, ?, ?)",
        [nombre, cantidad, precio, imagen || null]
    );

    res.json({ message: "Producto agregado", id: result.insertId });
});

/* ==============================
   🟡 PUT → Actualizar producto
   ============================== */
router.put("/productos/:id", verifyToken, async (req, res) => {
    const { id } = req.params;
    const { nombre, cantidad, precio, imagen } = req.body;

    await db.query(
        "UPDATE productos SET nombre=?, cantidad=?, precio=?, imagen=? WHERE id=?",
        [nombre, cantidad, precio, imagen || null, id]
    );

    res.json({ message: "Producto actualizado" });
});

/* ==============================
   🔴 DELETE → Eliminar producto
   ============================== */
router.delete("/productos/:id", verifyToken, async (req, res) => {
    const { id } = req.params;

    await db.query("DELETE FROM productos WHERE id=?", [id]);

    res.json({ message: "Producto eliminado" });
});

/* ==============================
   📥 POST → Entrada de producto (aumentar cantidad)
   ============================== */
router.post("/productos/:id/entrada", verifyToken, async (req, res) => {
    const { id } = req.params;
    const { cantidad } = req.body;

    if (!cantidad || cantidad <= 0) {
        return res.status(400).json({ message: "La cantidad debe ser mayor a 0" });
    }

    await db.query(
        "UPDATE productos SET cantidad = cantidad + ? WHERE id = ?",
        [cantidad, id]
    );

    res.json({ message: `Se agregaron ${cantidad} unidades` });
});

/* ==============================
    📤 POST → Vender producto (disminuir cantidad y registrar venta)
    ============================== */
router.post("/productos/:id/vender", verifyToken, async (req, res) => {
    const { id } = req.params;
    const { cantidad } = req.body;

    if (!cantidad || cantidad <= 0) {
        return res.status(400).json({ message: "La cantidad debe ser mayor a 0" });
    }

    // Verificar que hay suficiente cantidad
    const [producto] = await db.query("SELECT cantidad, nombre, precio FROM productos WHERE id = ?", [id]);
    
    if (producto.length === 0) {
        return res.status(404).json({ message: "Producto no encontrado" });
    }

    if (producto[0].cantidad < cantidad) {
        return res.status(400).json({ message: `No hay suficiente cantidad. Disponible: ${producto[0].cantidad}` });
    }

    // Actualizar cantidad
    await db.query(
        "UPDATE productos SET cantidad = cantidad - ? WHERE id = ?",
        [cantidad, id]
    );

    // Registrar la venta en historial_ventas
    const totalVenta = cantidad * parseFloat(producto[0].precio);
    try {
        await db.query(
            "INSERT INTO historial_ventas (id_producto, producto_nombre, cantidad_vendida, precio_unitario, total_venta) VALUES (?, ?, ?, ?, ?)",
            [id, producto[0].nombre, cantidad, producto[0].precio, totalVenta]
        );
    } catch (ventaError) {
        // Si falla el registro de venta, no impedir la venta
        console.error("Error al registrar venta:", ventaError.message);
    }

    res.json({ message: `Se vendieron ${cantidad} unidades` });
});

// ==============================
// 🔁 RUTA ALIAS (Compatibilidad)
// POST → /productos/:id/salida -> redirige internamente a /vender
// Mantenerla por compatibilidad con integraciones externas antiguas
// ==============================
router.post("/productos/:id/salida", async (req, res) => {
    console.warn("[DEPRECATION] Se llamó a /productos/:id/salida — use /productos/:id/vender");
    const { id } = req.params;
    const { cantidad } = req.body;

    if (!cantidad || cantidad <= 0) {
        return res.status(400).json({ message: "La cantidad debe ser mayor a 0" });
    }

    // Verificar que hay suficiente cantidad
    const [producto] = await db.query("SELECT cantidad, nombre, precio FROM productos WHERE id = ?", [id]);
    
    if (producto.length === 0) {
        return res.status(404).json({ message: "Producto no encontrado" });
    }

    if (producto[0].cantidad < cantidad) {
        return res.status(400).json({ message: `No hay suficiente cantidad. Disponible: ${producto[0].cantidad}` });
    }

    // Actualizar cantidad
    await db.query(
        "UPDATE productos SET cantidad = cantidad - ? WHERE id = ?",
        [cantidad, id]
    );

    // Registrar la venta en historial_ventas
    const totalVenta = cantidad * parseFloat(producto[0].precio);
    try {
        await db.query(
            "INSERT INTO historial_ventas (id_producto, producto_nombre, cantidad_vendida, precio_unitario, total_venta) VALUES (?, ?, ?, ?, ?)",
            [id, producto[0].nombre, cantidad, producto[0].precio, totalVenta]
        );
    } catch (ventaError) {
        console.error("Error al registrar venta (alias salida):", ventaError.message);
    }

    res.json({ message: `Se vendieron ${cantidad} unidades` });
});

/* ==============================
   📊 GET → Obtener historial de ventas
   ============================== */
router.get("/ventas", async (req, res) => {
    try {
        // Verificar si la tabla existe primero
        const [tablas] = await db.query(
            "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = 'inventario' AND TABLE_NAME = 'historial_ventas'"
        );
        
        if (tablas.length === 0) {
            // Tabla no existe, retornar array vacío
            return res.json([]);
        }
        
        const [ventas] = await db.query(
            "SELECT * FROM historial_ventas ORDER BY fecha_venta DESC LIMIT 100"
        );
        res.json(ventas);
    } catch (error) {
        console.error("Error al obtener ventas:", error.message);
        res.json([]); // Retornar array vacío en caso de error
    }
});

export default router;
