const API_URL = 'http://localhost:3001/api';
let ventas = [];
let productosCache = [];

function formatearNumero(numero) {
    return new Intl.NumberFormat('es-ES', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(numero);
}


const formProducto = document.getElementById('formProducto');
const productosList = document.getElementById('productosList');
const modal = document.getElementById('editModal');
const closeModal = document.querySelector('.close');
const formEditar = document.getElementById('formEditar');
const movimientoModal = document.getElementById('movimientoModal');
const closeMovimiento = document.querySelector('.close-movimiento');
const formMovimiento = document.getElementById('formMovimiento');

formProducto.addEventListener('submit', agregarProducto);
closeModal.addEventListener('click', cerrarModal);
closeMovimiento.addEventListener('click', cerrarMovimiento);
window.addEventListener('click', cerrarModalAlHacerClick);
formEditar.addEventListener('submit', actualizarProducto);
formMovimiento.addEventListener('submit', procesarMovimiento);

document.addEventListener('DOMContentLoaded', () => {
    cargarProductos();
    cargarVentasGuardadas();
    const buscar = document.getElementById('buscarProducto');
    if (buscar) {
        buscar.addEventListener('input', (e) => renderProductos(e.target.value));
    }
    // Inicializar auth UI
    initAuthUI();
});

// 🔄 CARGAR PRODUCTOS
async function cargarProductos() {
    try {
        const response = await fetch(`${API_URL}/productos`);
        const productos = await response.json();

        productosList.innerHTML = '';

        if (productos.length === 0) {
            productosList.innerHTML = '<p class="empty-message">No hay productos aún. ¡Agrega uno!</p>';
            actualizarValorTotal(0);
            return;
        }

        // Calcular valor total del inventario
        let valorTotal = 0;
        productos.forEach(producto => {
            valorTotal += producto.cantidad * parseFloat(producto.precio);
        });
        
        actualizarValorTotal(valorTotal);

        productosCache = productos;
        renderProductos();
    } catch (error) {
        console.error('Error:', error);
        productosList.innerHTML = '<p class="empty-message">Error al cargar productos</p>';
    }
}

// 💰 ACTUALIZAR VALOR TOTAL
function actualizarValorTotal(valor) {
    const valorFormateado = formatearNumero(valor.toFixed(2));
    document.getElementById('valorTotal').textContent = `$${valorFormateado}`;
}

// Renderizar productos (con filtro de búsqueda opcional)
function renderProductos(filter = '') {
    productosList.innerHTML = '';
    const term = (filter || '').trim().toLowerCase();
    const filtrados = productosCache.filter(p => p.nombre.toLowerCase().includes(term));

    if (filtrados.length === 0) {
        productosList.innerHTML = '<p class="empty-message">No hay productos que coincidan</p>';
        return;
    }

    filtrados.forEach(producto => {
        const card = crearTarjetaProducto(producto);
        productosList.appendChild(card);
    });
}

// Crear tarjeta de producto
function crearTarjetaProducto(producto) {
    const card = document.createElement('div');
    card.className = 'product-card';
    
    // Agregar imagen de fondo si existe
    if (producto.imagen) {
        card.style.backgroundImage = `url('${producto.imagen}')`;
        card.setAttribute('data-bg', producto.imagen);
    }
    
    // Agregar clase sin-stock si no hay existencia
    if (producto.cantidad === 0) {
        card.classList.add('sin-stock');
    }
    
    card.innerHTML = `
        <h3>${producto.nombre}</h3>
        <div class="product-info">
            <div class="info-row">
                <span class="info-label">Cantidad:</span>
                <span class="info-value">${formatearNumero(producto.cantidad)} unidades</span>
            </div>
            <div class="info-row">
                <span class="info-label">Precio:</span>
                <span class="info-value">$${formatearNumero(parseFloat(producto.precio).toFixed(2))}</span>
            </div>
        </div>
        <div class="product-actions">
            <button class="btn btn-edit" onclick="abrirModalEditar(${producto.id}, '${producto.nombre}', ${producto.cantidad}, ${producto.precio}, '${producto.imagen || ''}')">✏️ Editar</button>
            <button class="btn btn-entrada" onclick="abrirMovimiento(${producto.id}, 'entrada')">📥 Entrada</button>
            <button class="btn btn-vender" onclick="abrirMovimiento(${producto.id}, 'vender')">💰 Vender</button>
            <button class="btn btn-delete" onclick="eliminarProducto(${producto.id})">🗑️ Eliminar</button>
        </div>
    `;
    return card;
}

// ➕ AGREGAR PRODUCTO
async function agregarProducto(e) {
    e.preventDefault();

    const nombre = document.getElementById('nombre').value;
    const cantidad = document.getElementById('cantidad').value;
    const precio = document.getElementById('precio').value;
    const imagen = document.getElementById('imagen').value;

    try {
        const response = await authFetch(`${API_URL}/productos`, {
            method: 'POST',
            body: JSON.stringify({ nombre, cantidad: parseInt(cantidad), precio: parseFloat(precio), imagen })
        });

        if (response.ok) {
            mostrarAlerta('Producto agregado correctamente', 'success');
            formProducto.reset();
            cargarProductos();
        } else {
            mostrarAlerta('Error al agregar producto', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarAlerta('Error en la conexión', 'error');
    }
}

// ✏️ ABRIR MODAL PARA EDITAR
function abrirModalEditar(id, nombre, cantidad, precio, imagen = '') {
    document.getElementById('editId').value = id;
    document.getElementById('editNombre').value = nombre;
    document.getElementById('editCantidad').value = cantidad;
    document.getElementById('editPrecio').value = precio;
    document.getElementById('editImagen').value = imagen || '';
    modal.style.display = 'block';
}

// 🔒 CERRAR MODAL
function cerrarModal() {
    modal.style.display = 'none';
}

function cerrarModalAlHacerClick(e) {
    if (e.target == modal) {
        modal.style.display = 'none';
    }
}

// 📝 ACTUALIZAR PRODUCTO
async function actualizarProducto(e) {
    e.preventDefault();

    const id = document.getElementById('editId').value;
    const nombre = document.getElementById('editNombre').value;
    const cantidad = document.getElementById('editCantidad').value;
    const precio = document.getElementById('editPrecio').value;
    const imagen = document.getElementById('editImagen').value;

    try {
        const response = await authFetch(`${API_URL}/productos/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ nombre, cantidad: parseInt(cantidad), precio: parseFloat(precio), imagen })
        });

        if (response.ok) {
            mostrarAlerta('Producto actualizado correctamente', 'success');
            cerrarModal();
            cargarProductos();
        } else {
            mostrarAlerta('Error al actualizar producto', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarAlerta('Error en la conexión', 'error');
    }
}

// 🗑️ ELIMINAR PRODUCTO
async function eliminarProducto(id) {
    if (confirm('¿Estás seguro de que deseas eliminar este producto?')) {
        try {
            const response = await authFetch(`${API_URL}/productos/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                mostrarAlerta('Producto eliminado correctamente', 'success');
                cargarProductos();
            } else {
                mostrarAlerta('Error al eliminar producto', 'error');
            }
        } catch (error) {
            console.error('Error:', error);
            mostrarAlerta('Error en la conexión', 'error');
        }
    }
}

// Mostrar alertas
function mostrarAlerta(mensaje, tipo) {
    const alert = document.createElement('div');
    alert.className = `alert alert-${tipo}`;
    alert.textContent = mensaje;

    const container = document.querySelector('.container');
    container.insertBefore(alert, container.firstChild);

    setTimeout(() => {
        alert.remove();
    }, 3000);
}

// 📥 ABRIR MODAL PARA ENTRADA/VENTA
function abrirMovimiento(id, tipo) {
    document.getElementById('movimientoId').value = id;
    document.getElementById('tipoMovimiento').value = tipo;
    document.getElementById('cantidadMovimiento').value = '';
    
    const titulo = tipo === 'entrada' ? 'Entrada de Producto' : 'Venta de Producto';
    const btnTexto = tipo === 'entrada' ? '📥 Confirmar Entrada' : '💰 Confirmar Venta';
    
    document.getElementById('tituloMovimiento').textContent = titulo;
    document.getElementById('btnMovimiento').textContent = btnTexto;
    
    movimientoModal.style.display = 'block';
}

// 🔒 CERRAR MODAL DE MOVIMIENTO
function cerrarMovimiento() {
    movimientoModal.style.display = 'none';
}

// 📝 PROCESAR ENTRADA/VENTA
async function procesarMovimiento(e) {
    e.preventDefault();
    
    const id = document.getElementById('movimientoId').value;
    const tipo = document.getElementById('tipoMovimiento').value;
    const cantidad = document.getElementById('cantidadMovimiento').value;
    
    try {
        const endpoint = tipo === 'entrada' ? 'entrada' : 'vender';
        const response = await authFetch(`${API_URL}/productos/${id}/${endpoint}`, {
            method: 'POST',
            body: JSON.stringify({ cantidad: parseInt(cantidad) })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            const mensaje = tipo === 'entrada' 
                ? `✅ Se agregaron ${cantidad} unidades` 
                : `✅ Se vendieron ${cantidad} unidades`;
            mostrarAlerta(mensaje, 'success');
            
            // Si es una venta, registrarla
            if (tipo === 'vender') {
                // La venta ya se guarda en MySQL desde el backend
                // Solo recargar las ventas
                setTimeout(() => {
                    cargarVentasGuardadas();
                }, 500);
            }
            
            cerrarMovimiento();
            cargarProductos();
        } else {
            mostrarAlerta(data.message || 'Error en la operación', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarAlerta('Error en la conexión', 'error');
    }
}

// 📊 ACTUALIZAR LISTA DE VENTAS
function actualizarListaVentas() {
    const ventasList = document.getElementById('ventasList');
    
    if (ventas.length === 0) {
        ventasList.innerHTML = '<p class="empty-message">No hay ventas registradas</p>';
        return;
    }
    
    ventasList.innerHTML = '';
    ventas.forEach(venta => {
        const ventaItem = document.createElement('div');
        ventaItem.className = 'sales-item';
        ventaItem.innerHTML = `
            <div class="sales-item-info">
                <div class="sales-item-producto">${venta.producto}</div>
                <div class="sales-item-cantidad">Cantidad: ${formatearNumero(venta.cantidad)} × $${formatearNumero(venta.precio)}</div>
            </div>
            <div class="sales-item-precio">$${formatearNumero(venta.totalVenta.toFixed(2))}</div>
            <div class="sales-item-fecha">${venta.fecha}</div>
        `;
        ventasList.appendChild(ventaItem);
    });
}

// 💵 ACTUALIZAR TOTAL DE VENTAS
function actualizarTotalVentas() {
    const totalVentas = ventas.reduce((sum, venta) => sum + venta.totalVenta, 0);
    document.getElementById('totalVentas').textContent = `$${formatearNumero(totalVentas.toFixed(2))}`;
}

// 📊 CARGAR VENTAS GUARDADAS EN MySQL
async function cargarVentasGuardadas() {
    try {
        const response = await fetch(`${API_URL}/ventas`);
        const ventasGuardadas = await response.json();
        
        ventas = ventasGuardadas.map(v => ({
            id: v.id,
            producto: v.producto_nombre,
            cantidad: v.cantidad_vendida,
            precio: v.precio_unitario,
            totalVenta: parseFloat(v.total_venta),
            fecha: new Date(v.fecha_venta).toLocaleString('es-ES')
        }));
        
        actualizarListaVentas();
        actualizarTotalVentas();
    } catch (error) {
        console.error('Error al cargar ventas:', error);
    }
}

// ------------------ Autenticación (frontend) ------------------
function getToken() {
    return localStorage.getItem('token');
}

function authFetch(url, options = {}) {
    options.headers = options.headers || {};
    if (!options.headers['Content-Type']) options.headers['Content-Type'] = 'application/json';
    const token = getToken();
    if (token) options.headers['Authorization'] = `Bearer ${token}`;
    return fetch(url, options);
}

function initAuthUI() {
    const formLogin = document.getElementById('formLogin');
    const formRegister = document.getElementById('formRegister');
    const btnLogout = document.getElementById('btnLogout');

    if (formLogin) formLogin.addEventListener('submit', loginUser);
    if (formRegister) formRegister.addEventListener('submit', registerUser);
    if (btnLogout) btnLogout.addEventListener('click', logout);

    showUserInfo();
}

async function registerUser(e) {
    e.preventDefault();
    const nombre = document.getElementById('regNombre').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;

    try {
        const res = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre, email, password })
        });
        const data = await res.json();
        if (res.ok) {
            mostrarAlerta('Registro exitoso. Ya puedes iniciar sesión', 'success');
            if (document.getElementById('formRegister')) document.getElementById('formRegister').reset();
        } else {
            mostrarAlerta(data.message || 'Error en el registro', 'error');
        }
    } catch (err) {
        console.error('Register error', err);
        mostrarAlerta('Error en la conexión', 'error');
    }
}

async function loginUser(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (res.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('userNombre', data.user.nombre || data.user.email || 'Usuario');
            mostrarAlerta('Inicio de sesión correcto', 'success');
            if (document.getElementById('formLogin')) document.getElementById('formLogin').reset();
            showUserInfo();
        } else {
            mostrarAlerta(data.message || 'Credenciales inválidas', 'error');
        }
    } catch (err) {
        console.error('Login error', err);
        mostrarAlerta('Error en la conexión', 'error');
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('userNombre');
    showUserInfo();
}

function showUserInfo() {
    const token = getToken();
    const userInfo = document.getElementById('userInfo');
    const userNombre = document.getElementById('userNombre');
    const forms = document.querySelectorAll('.auth-forms .inline-form');

    if (token) {
        const nombre = localStorage.getItem('userNombre') || 'Usuario';
        if (userInfo) {
            userInfo.style.display = 'block';
            if (userNombre) userNombre.textContent = `Conectado: ${nombre}`;
        }
        forms.forEach(f => f.style.display = 'none');
    } else {
        if (userInfo) userInfo.style.display = 'none';
        forms.forEach(f => f.style.display = 'inline-block');
    }
}