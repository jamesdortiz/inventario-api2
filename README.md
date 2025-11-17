# 📦 Sistema de Inventario API
gggg

cambio

2222

## ✨ Características

- ✅ **API REST completa** con métodos GET, POST, PUT, DELETE
- ✅ **CORS habilitado** para comunicación cross-origin
- ✅ **MySQL integrado** con conexión segura
- ✅ **Interfaz web moderna** con diseño responsive
- ✅ **Formulario interactivo** para agregar productos
- ✅ **Edición de productos** mediante modal
- ✅ **Eliminación de productos** con confirmación
- ✅ **Formateo de números** con separadores de miles
- ✅ **Alertas visuales** de éxito/error

## 📋 Requisitos Previos

- **Node.js** (v14 o superior)
- **npm** o **yarn**
- **MySQL/XAMPP** instalado y ejecutándose
- **Navegador web** moderno

## 🚀 Instalación

### 1. Clonar o descargar el proyecto
```bash
cd api-inventario
```

### 2. Instalar dependencias
```bash
npm install
```

### 3. Configurar la base de datos

Abre **phpMyAdmin** (http://localhost/phpmyadmin) y ejecuta el siguiente SQL:

```sql
CREATE DATABASE IF NOT EXISTS inventario;
USE inventario;

CREATE TABLE IF NOT EXISTS productos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    cantidad INT NOT NULL DEFAULT 0,
    precio DECIMAL(10, 2) NOT NULL,
    descripcion VARCHAR(255),
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS historial_ventas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_producto INT NOT NULL,
    producto_nombre VARCHAR(100) NOT NULL,
    cantidad_vendida INT NOT NULL,
    precio_unitario DECIMAL(10, 2) NOT NULL,
    total_venta DECIMAL(10, 2) NOT NULL,
    fecha_venta TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_producto) REFERENCES productos(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS historial_entradas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_producto INT NOT NULL,
    producto_nombre VARCHAR(100) NOT NULL,
    cantidad_entrada INT NOT NULL,
    fecha_entrada TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_producto) REFERENCES productos(id) ON DELETE SET NULL
);
```


Accede a: **http://localhost:3001**

### Funcionalidades:
- 📝 **Agregar productos** - Formulario simple con validación
- 📋 **Listar productos** - Vista en tarjetas modernas
- ✏️ **Editar productos** - Modal interactivo
- 🗑️ **Eliminar productos** - Con confirmación de seguridad
- 📊 **Formato de números** - Separadores de miles y decimales

## 📁 Estructura del Proyecto

```
api-inventario/
├── app.js                 # Configuración principal de Express
├── db.js                  # Conexión a MySQL
├── routes.js              # Rutas de la API
├── package.json           # Dependencias del proyecto
├── public/
│   ├── index.html         # Interfaz web
│   ├── styles.css         # Estilos modernos
│   └── script.js          # Lógica del frontend
├── crear_bd.sql           # Script SQL para crear BD
└── README.md              # Este archivo
```

## 🗄️ Estructura de la Base de Datos

### Tabla: `productos`
| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | INT | ID único (auto-incrementado) |
| `nombre` | VARCHAR(100) | Nombre del producto |
| `cantidad` | INT | Cantidad disponible |
| `precio` | DECIMAL(10,2) | Precio unitario |
| `descripcion` | VARCHAR(255) | Descripción del producto (opcional) |
| `fecha_creacion` | TIMESTAMP | Fecha de creación automática |
| `fecha_actualizacion` | TIMESTAMP | Fecha de última actualización |

### Tabla: `historial_ventas`
| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | INT | ID único de la venta |
| `id_producto` | INT | Referencia al producto vendido |
| `producto_nombre` | VARCHAR(100) | Nombre del producto (guardado) |
| `cantidad_vendida` | INT | Cantidad vendida |
| `precio_unitario` | DECIMAL(10,2) | Precio en ese momento |
| `total_venta` | DECIMAL(10,2) | Total de la venta |
| `fecha_venta` | TIMESTAMP | Fecha y hora de la venta |

### Tabla: `historial_entradas`
| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | INT | ID único de la entrada |
| `id_producto` | INT | Referencia al producto |
| `producto_nombre` | VARCHAR(100) | Nombre del producto |
| `cantidad_entrada` | INT | Cantidad ingresada |
| `fecha_entrada` | TIMESTAMP | Fecha y hora de entrada |

