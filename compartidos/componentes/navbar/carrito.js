import { Swal } from '/js/vendor.js';

// =========================================================
// CONFIGURACIÓN DE API AL CARRITO DE COMPRAS
// =========================================================
const API_URL = 'http://100.58.130';
let carrito = JSON.parse(localStorage.getItem('apex_cart')) || [];

export async function sincronizarCarritoConAPI() {
    if (carrito.length === 0) {
        renderizarCarrito();
        return;
    }
    const carritoActualizado = [];

    for (const item of carrito) {
        try {
            const resp = await fetch(`${API_URL}/productos/${item.id}`);
            if (!resp.ok) continue; // Si el producto fue eliminado en BD, se quita del carrito

            const prodReal = await resp.json();
            const stockDisponible = prodReal.stock ?? 99;

            if (stockDisponible > 0) {
                carritoActualizado.push({
                    id: prodReal.id || prodReal.idProducto || item.id,
                    nombre: prodReal.nombre || item.nombre,
                    precio: Number(prodReal.precio ?? item.precio),
                    imagen: (prodReal.imagenes && prodReal.imagenes[0]) || item.imagen || '/res/logos/apex-simple.png',
                    cantidad: Math.min(item.cantidad, stockDisponible),
                    stock: stockDisponible
                });
            }
        } catch (error) {
            console.error(`Error sincronizando producto ${item.id}:`, error);
            carritoActualizado.push(item); // Mantiene el item si falla la red temporalmente
        }
    }

    carrito = carritoActualizado;
    guardarCarrito();
}

export async function initCarrito() {
    const btnVaciar = document.getElementById('btn-vaciar');
    const btnPagar = document.getElementById('btn-pagar');

    // Sincroniza precios y stock reales con tu backend al iniciar
    await sincronizarCarritoConAPI();

    btnVaciar?.addEventListener('click', () => {
        if (carrito.length === 0) return;
        carrito = [];
        guardarCarrito();
    });

    btnPagar?.addEventListener('click', () => {
        if (carrito.length === 0) return;

        const usuario = JSON.parse(localStorage.getItem('apex_user'));
        if (!usuario) {
            window.location.href = '/auth/login/';
            return;
        }

        // Redirige a tu página de checkout donde se llamará a enviarPedidoCheckout()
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
        contenedorItems.innerHTML = `<p class="text-center text-secondary mt-5" id="cart-empty">Tu carrito está vacío</p>`;
        totalEl.textContent = '$0.00';
        return;
    }

    let totalDinero = 0;

    contenedorItems.innerHTML = carrito.map(item => {
        const subtotal = item.precio * item.cantidad;
        totalDinero += subtotal;

        return `
            <div class="d-flex align-items-center justify-content-between border-bottom border-secondary py-3 gap-2">
                <img src="${item.imagen}" alt="${item.nombre}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 8px; background: #0d1333;">
                <div class="flex-grow-1">
                    <h6 class="mb-0 text-white small fw-semibold">${item.nombre}</h6>
                    <small class="text-info">$${item.precio.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</small>
                    <div class="d-flex align-items-center gap-2 mt-1">
                        <button class="btn btn-sm btn-outline-light py-0 px-2" onclick="cambiarCantidadCarrito('${item.id}', -1)">-</button>
                        <span class="small fw-bold">${item.cantidad}</span>
                        <button class="btn btn-sm btn-outline-light py-0 px-2" onclick="cambiarCantidadCarrito('${item.id}', 1)">+</button>
                    </div>
                </div>
                <button class="btn btn-sm text-danger" onclick="eliminarDelCarrito('${item.id}')">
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

/**
 * Consulta la API antes de agregar para asegurar precio real y stock suficiente
 */
window.agregarAlCarrito = async function (producto) {
    try {
        const resp = await fetch(`${API_URL}/productos/${producto.id}`);
        const prodReal = resp.ok ? await resp.json() : producto;
        const stockDisponible = prodReal.stock ?? 99;

        const existente = carrito.find(item => String(item.id) === String(producto.id));
        const cantidadDeseada = (existente ? existente.cantidad : 0) + (producto.cantidad || 1);

        if (cantidadDeseada > stockDisponible) {
            Swal?.fire({
                toast: true,
                position: 'bottom',
                icon: 'warning',
                title: `Solo hay ${stockDisponible} unidades disponibles`,
                showConfirmButton: false,
                timer: 2000,
                background: '#0d1333',
                color: '#ffffff'
            });
            return;
        }

        if (existente) {
            existente.cantidad = cantidadDeseada;
            existente.precio = Number(prodReal.precio ?? existente.precio);
            existente.stock = stockDisponible;
        } else {
            carrito.push({
                id: producto.id,
                nombre: prodReal.nombre || producto.nombre,
                precio: Number(prodReal.precio ?? producto.precio),
                imagen: (prodReal.imagenes && prodReal.imagenes[0]) || producto.imagen || '/res/logos/apex-simple.png',
                cantidad: producto.cantidad || 1,
                stock: stockDisponible
            });
        }

        guardarCarrito();

        Swal?.fire({
            toast: true,
            position: 'bottom',
            icon: 'success',
            title: `${prodReal.nombre || producto.nombre} agregado al carrito`,
            showConfirmButton: false,
            timer: 1800,
            background: '#0d1333',
            color: '#ffffff'
        });
    } catch (error) {
        console.error('Error al agregar al carrito:', error);
    }
};

window.cambiarCantidadCarrito = function (id, delta) {
    const index = carrito.findIndex(item => String(item.id) === String(id));
    if (index === -1) return;

    const nuevaCantidad = carrito[index].cantidad + delta;
    const stockMax = carrito[index].stock ?? 99;

    if (nuevaCantidad > stockMax) {
        Swal?.fire({
            toast: true,
            position: 'bottom',
            icon: 'warning',
            title: `Stock máximo alcanzado (${stockMax})`,
            showConfirmButton: false,
            timer: 1800,
            background: '#0d1333',
            color: '#ffffff'
        });
        return;
    }

    carrito[index].cantidad = nuevaCantidad;
    if (carrito[index].cantidad <= 0) {
        carrito.splice(index, 1);
    }
    guardarCarrito();
};

window.eliminarDelCarrito = function (id) {
    carrito = carrito.filter(item => String(item.id) !== String(id));
    guardarCarrito();
};
