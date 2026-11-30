import "/js/vendor.js";
import "/componentes/navbar/navbar.js";
import "/componentes/Footer/footer-loader.js";

import("/agente-ironcito/js/ironcito-agente.js").catch(() => {});

// =========================================================
// LÓGICA DE MI PERFIL - APEX-IRON
// =========================================================

const API_URL = 'http://localhost:8080/api';

// 1. Obtener sesión y token desde localStorage
const userStorage = JSON.parse(localStorage.getItem('apex_user') || 'null');
const token = localStorage.getItem('apex_token') || localStorage.getItem('token') || userStorage?.token || null;

// Si no hay sesión ni token, redirigir al login
if (!userStorage && !token) {
    window.location.href = '/auth/login/';
}

let usuarioActual = userStorage?.usuario || userStorage || null;

// Referencias al DOM
const alertaPerfil = document.getElementById('alertaPerfil');
const inicialesUsuario = document.getElementById('inicialesUsuario');
const nombreCompleto = document.getElementById('nombreCompleto');
const correoUsuario = document.getElementById('correoUsuario');
const badgeRol = document.getElementById('badgeRol');
const btnPanelAdmin = document.getElementById('btnPanelAdmin');

const inputNombre = document.getElementById('inputNombre');
const inputApellido = document.getElementById('inputApellido');
const inputCorreo = document.getElementById('inputCorreo');
const inputTelefono = document.getElementById('inputTelefono');
const inputDireccion = document.getElementById('inputDireccion');
const inputContrasena = document.getElementById('inputContrasena');
const tablaPedidos = document.getElementById('tablaPedidos');

function mostrarAlerta(mensaje, tipo = 'success') {
    if (!alertaPerfil) return;
    alertaPerfil.className = `alert alert-${tipo}`;
    alertaPerfil.textContent = mensaje;
    alertaPerfil.classList.remove('d-none');
    setTimeout(() => alertaPerfil.classList.add('d-none'), 4000);
}

function pintarDatosUsuario(u) {
    if (!u) return;
    const nombre = u.nombre || '';
    const apellido = u.apellido || '';

    inicialesUsuario.textContent = `${nombre.charAt(0)}${apellido.charAt(0)}`.toUpperCase() || 'AI';
    nombreCompleto.textContent = `${nombre} ${apellido}`.trim() || 'Usuario Apex-Iron';
    correoUsuario.textContent = u.correo || '';

    inputNombre.value = nombre;
    inputApellido.value = apellido;
    inputCorreo.value = u.correo || '';
    inputTelefono.value = u.telefono || '';
    inputDireccion.value = u.direccion || '';

    if (u.isAdmin) {
        badgeRol.textContent = 'Administrador';
        badgeRol.className = 'badge bg-warning text-dark px-3 py-2';
        btnPanelAdmin?.classList.remove('d-none');
    } else {
        badgeRol.textContent = 'Cliente';
        badgeRol.className = 'badge bg-info text-dark px-3 py-2';
        btnPanelAdmin?.classList.add('d-none');
    }
}

// 2. Cargar datos frescos desde GET /api/auth/me
async function cargarPerfil() {
    if (usuarioActual) pintarDatosUsuario(usuarioActual);

    if (!token) {
        cargarPedidos(usuarioActual?.id);
        return;
    }

    try {
        const res = await fetch(`${API_URL}/auth/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (res.status === 401) {
            cerrarSesion();
            return;
        }

        if (res.ok) {
            const data = await res.json();
            usuarioActual = data.usuario || data;
            localStorage.setItem('apex_user', JSON.stringify(usuarioActual));
            pintarDatosUsuario(usuarioActual);
        }
    } catch (error) {
        console.warn('Backend no disponible, mostrando datos locales:', error);
    }

    if (usuarioActual?.id) {
        cargarPedidos(usuarioActual.id);
    }
}

// 3. Actualizar perfil con PUT /api/usuarios/{id}
document.getElementById('formPerfil')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!usuarioActual?.id || !token) {
        mostrarAlerta('Inicia sesión con el servidor activo para guardar cambios.', 'warning');
        return;
    }

    const payload = {
        nombre: inputNombre.value.trim(),
        apellido: inputApellido.value.trim(),
        correo: inputCorreo.value.trim(),
        telefono: inputTelefono.value.trim(),
        direccion: inputDireccion.value.trim()
    };

    if (inputContrasena.value.trim() !== '') {
        payload.contrasena = inputContrasena.value.trim();
    }

    try {
        const res = await fetch(`${API_URL}/usuarios/${usuarioActual.id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        });

        if (!res.ok) throw new Error('Error al actualizar');

        const actualizado = await res.json();
        usuarioActual = actualizado;
        localStorage.setItem('apex_user', JSON.stringify(usuarioActual));
        inputContrasena.value = '';
        pintarDatosUsuario(usuarioActual);
        mostrarAlerta('¡Tus datos se actualizaron correctamente!', 'success');
    } catch (error) {
        console.error(error);
        mostrarAlerta('No se pudieron guardar los cambios. Verifica tu conexión.', 'danger');
    }
});

// 4. Cargar historial de pedidos desde GET /api/pedidos/usuario/{usuarioId}
async function cargarPedidos(usuarioId) {
    if (!usuarioId || !token) {
        tablaPedidos.innerHTML = `<tr><td colspan="4" class="text-center opacity-75 py-4">Aún no tienes pedidos registrados.</td></tr>`;
        return;
    }

    try {
        const res = await fetch(`${API_URL}/pedidos/usuario/${usuarioId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!res.ok) throw new Error('Error al consultar pedidos');

        const pedidos = await res.json();

        if (!pedidos || pedidos.length === 0) {
            tablaPedidos.innerHTML = `<tr><td colspan="4" class="text-center opacity-75 py-4">Aún no has realizado ningún pedido.</td></tr>`;
            return;
        }

        tablaPedidos.innerHTML = pedidos.map(p => {
            const id = p.idPedido || p.id;
            const badgeColor = p.estado === 'PAGADO' || p.estado === 'ENVIADO' ? 'bg-success' : 'bg-warning text-dark';
            return `
                <tr>
                    <td class="fw-bold">#${id}</td>
                    <td>${p.fechaPedido || '-'}</td>
                    <td><span class="badge ${badgeColor}">${p.estado || 'PENDIENTE'}</span></td>
                    <td class="text-end">
                        <button class="btn btn-outline-light btn-sm btn-ver-detalle" data-id="${id}">
                            Ver productos
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        document.querySelectorAll('.btn-ver-detalle').forEach(btn => {
            btn.addEventListener('click', () => verDetallePedido(btn.dataset.id));
        });
    } catch (error) {
        console.error(error);
        tablaPedidos.innerHTML = `<tr><td colspan="4" class="text-center opacity-75 py-4">No se pudo cargar el historial de pedidos.</td></tr>`;
    }
}

// 5. Ver detalles de un pedido con GET /api/detalles-pedido/pedido/{pedidoId}
async function verDetallePedido(pedidoId) {
    const modal = new bootstrap.Modal(document.getElementById('modalDetallePedido'));
    const titulo = document.getElementById('tituloModalPedido');
    const cuerpo = document.getElementById('cuerpoModalPedido');

    titulo.textContent = `Productos del Pedido #${pedidoId}`;
    cuerpo.innerHTML = '<p class="text-secondary">Cargando productos...</p>';
    modal.show();

    try {
        const res = await fetch(`${API_URL}/detalles-pedido/pedido/${pedidoId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!res.ok) throw new Error('Error al cargar detalles');

        const detalles = await res.json();

        if (!detalles.length) {
            cuerpo.innerHTML = '<p class="text-secondary">Este pedido no tiene productos registrados.</p>';
            return;
        }

        let total = 0;
        const listaHTML = detalles.map(d => {
            const subtotal = Number(d.subtotal || (d.precioUnitario * d.cantidad) || 0);
            total += subtotal;
            const nombreProd = d.producto?.nombre || `Producto #${d.productoId}`;
            return `
                <div class="d-flex justify-content-between align-items-center border-bottom border-secondary py-2">
                    <div>
                        <div class="fw-semibold">${nombreProd}</div>
                        <small class="text-secondary">Cantidad: ${d.cantidad} × $${Number(d.precioUnitario).toLocaleString('es-MX')}</small>
                    </div>
                    <span class="fw-bold">$${subtotal.toLocaleString('es-MX')}</span>
                </div>
            `;
        }).join('');

        cuerpo.innerHTML = `
            ${listaHTML}
            <div class="d-flex justify-content-between align-items-center pt-3 fs-5 fw-bold">
                <span>Total:</span>
                <span class="text-primary">$${total.toLocaleString('es-MX')}</span>
            </div>
        `;
    } catch (error) {
        cuerpo.innerHTML = '<p class="text-danger">No se pudieron cargar los productos de este pedido.</p>';
    }
}

// 6. Cerrar sesión
function cerrarSesion() {
    localStorage.removeItem('apex_user');
    localStorage.removeItem('apex_token');
    localStorage.removeItem('token');
    window.location.href = '/auth/login/';
}

document.getElementById('btnCerrarSesionPerfil')?.addEventListener('click', cerrarSesion);

// Iniciar
cargarPerfil();
