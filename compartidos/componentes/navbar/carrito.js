import { Swal } from '/js/vendor.js';
import { getAuthToken, getStoredUser, resolverUrlImagen } from '/js/api.js';

function escaparHTML(texto) {
    const div = document.createElement('div');
    div.textContent = texto ?? '';
    return div.innerHTML;
}

function cargarCarritoSanitizado() {
    try {
        const crudo = JSON.parse(localStorage.getItem('apex_cart')) || [];
        if (!Array.isArray(crudo)) return [];
        const limpio = crudo
            .filter((item) => Number.isInteger(Number(item.id)) && Number(item.id) > 0)
            .map((item) => ({
                id: Number(item.id),
                nombre: item.nombre,
                precio: Number(item.precio),
                stock: Number.isFinite(Number(item.stock)) ? Number(item.stock) : null,
                imagen: resolverUrlImagen(item.imagen),
                cantidad: Math.max(1, Number(item.cantidad) || 1),
            }));
        if (limpio.length !== crudo.length) {
            localStorage.setItem('apex_cart', JSON.stringify(limpio));
        }
        return limpio;
    } catch {
        return [];
    }
}

let carrito = cargarCarritoSanitizado();

export function initCarrito() {
    const btnVaciar = document.getElementById('btn-vaciar');
    const btnPagar = document.getElementById('btn-pagar');

    btnVaciar?.addEventListener('click', () => {
        if (carrito.length === 0) return;
        carrito = [];
        guardarCarrito();
    });

    btnPagar?.addEventListener('click', () => {
        if (carrito.length === 0) return;

        const usuario = getStoredUser();
        const token = getAuthToken();

        if (!usuario || !token) {
            window.location.href = '/auth/login/';
            return;
        }

        window.location.href = '/checkout/';
    });
}

export function renderizarCarrito() {
    const contenedorItems = document.getElementById('cart-items');
    const badgeCount = document.getElementById('cart-count');
    const totalEl = document.getElementById('cart-total');

    if (!contenedorItems || !badgeCount || !totalEl) return;

    const totalPiezas = carrito.reduce((acc, item) => acc + item.cantidad, 0);
    badgeCount.textContent = totalPiezas;

    if (carrito.length === 0) {
        contenedorItems.innerHTML = '<p class="text-center text-secondary mt-5" id="cart-empty">Tu carrito está vacío</p>';
        totalEl.textContent = '$0.00';
        return;
    }

    let totalDinero = 0;

    contenedorItems.innerHTML = carrito.map((item) => {
        const subtotal = item.precio * item.cantidad;
        totalDinero += subtotal;

        return `
            <div class="d-flex align-items-center justify-content-between border-bottom border-secondary py-3 gap-2">
                <img src="${escaparHTML(resolverUrlImagen(item.imagen))}" alt="${escaparHTML(item.nombre)}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 8px; background: #0d1333;">
                <div class="flex-grow-1">
                    <h6 class="mb-0 text-white small fw-semibold">${escaparHTML(item.nombre)}</h6>
                    <small class="text-info">$${item.precio.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</small>
                    <div class="d-flex align-items-center gap-2 mt-1">
                        <button class="btn btn-sm btn-outline-light py-0 px-2" onclick="cambiarCantidadCarrito(${item.id}, -1)">-</button>
                        <span class="small fw-bold">${item.cantidad}</span>
                        <button class="btn btn-sm btn-outline-light py-0 px-2" onclick="cambiarCantidadCarrito(${item.id}, 1)">+</button>
                    </div>
                </div>
                <button class="btn btn-sm text-danger" onclick="eliminarDelCarrito(${item.id})">
                    <i class="bi bi-trash3"></i>
                </button>
            </div>
        `;
    }).join('');

    totalEl.textContent = `$${totalDinero.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`;
}

function guardarCarrito() {
    localStorage.setItem('apex_cart', JSON.stringify(carrito));
    renderizarCarrito();
}

window.agregarAlCarrito = function (producto) {
    const idNum = Number(producto.id);
    if (!Number.isInteger(idNum) || idNum <= 0) return;

    const existente = carrito.find((item) => Number(item.id) === idNum);
    const stockMax = Number.isFinite(Number(producto.stock)) ? Number(producto.stock) : null;

    if (existente) {
        const nuevaCantidad = existente.cantidad + (producto.cantidad || 1);
        existente.cantidad = stockMax !== null ? Math.min(nuevaCantidad, stockMax) : nuevaCantidad;
        if (stockMax !== null) existente.stock = stockMax;
    } else {
        carrito.push({
            id: idNum,
            nombre: producto.nombre,
            precio: Number(producto.precio),
            stock: stockMax,
            imagen: resolverUrlImagen(producto.imagen),
            cantidad: producto.cantidad || 1,
        });
    }

    guardarCarrito();

    if (typeof Swal !== 'undefined') {
        Swal.fire({
            toast: true,
            position: 'bottom',
            icon: 'success',
            title: `${producto.nombre} agregado al carrito`,
            showConfirmButton: false,
            timer: 1800,
            background: '#0d1333',
            color: '#ffffff',
        });
    }
};

window.cambiarCantidadCarrito = function (id, delta) {
    const index = carrito.findIndex((item) => Number(item.id) === Number(id));
    if (index === -1) return;

    const item = carrito[index];
    const nuevaCantidad = item.cantidad + delta;

    if (delta > 0 && item.stock !== null && nuevaCantidad > item.stock) {
        return;
    }

    item.cantidad = nuevaCantidad;
    if (item.cantidad <= 0) {
        carrito.splice(index, 1);
    }
    guardarCarrito();
};

window.eliminarDelCarrito = function (id) {
    carrito = carrito.filter((item) => Number(item.id) !== Number(id));
    guardarCarrito();
};