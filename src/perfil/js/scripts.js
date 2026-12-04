import '/js/vendor.js';
import '/componentes/navbar/navbar.js';
import '/componentes/Footer/footer-loader.js';
import { apiFetch, clearSession, getAuthToken, getStoredUser } from '/js/api.js';
import('/agente-ironcito/js/ironcito-agente.js').catch(() => {});

// 1. Proteger la vista exigiendo JWT real en apex_token
const token = getAuthToken();
let usuarioActual = getStoredUser();
let pedidosCache = new Map();

if (!token) {
  window.location.href = '/auth/login/';
}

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

function escaparHTML(texto) {
  const div = document.createElement('div');
  div.textContent = texto ?? '';
  return div.innerHTML;
}

function mostrarAlerta(mensaje, tipo = 'success') {
  if (!alertaPerfil) return;
  alertaPerfil.className = `alert alert-${tipo}`;
  alertaPerfil.textContent = mensaje;
  alertaPerfil.classList.remove('d-none');
  setTimeout(() => alertaPerfil.classList.add('d-none'), 5000);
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

// 2. Cargar datos actualizados desde GET /api/auth/me
async function cargarPerfil() {
  if (!token) return;
  if (usuarioActual) pintarDatosUsuario(usuarioActual);

  try {
    const data = await apiFetch('/auth/me', { handleUnauthorized: true });
    usuarioActual = data;
    localStorage.setItem('apex_user', JSON.stringify(usuarioActual));
    pintarDatosUsuario(usuarioActual);
  } catch (error) {
    if (error.status === 401) return;
    console.warn('No se pudo refrescar el perfil:', error);
  }

  if (usuarioActual?.id) {
    cargarPedidos(usuarioActual.id);
  }
}

// 3. Actualizar perfil con PUT /api/usuarios/{id}
document.getElementById('formPerfil')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!usuarioActual?.id || !getAuthToken()) {
    mostrarAlerta('Inicia sesión nuevamente para guardar cambios.', 'warning');
    return;
  }

  const payload = {
    nombre: inputNombre.value.trim(),
    apellido: inputApellido.value.trim(),
    correo: inputCorreo.value.trim(),
    telefono: inputTelefono.value.replace(/\D/g, ''),
    direccion: inputDireccion.value.trim(),
  };

  if (inputContrasena.value.trim() !== '') {
    payload.contrasena = inputContrasena.value.trim();
  }

  try {
    const actualizado = await apiFetch(`/usuarios/${usuarioActual.id}`, {
      method: 'PUT',
      body: payload,
      handleUnauthorized: true,
    });
    usuarioActual = actualizado;
    localStorage.setItem('apex_user', JSON.stringify(usuarioActual));
    inputContrasena.value = '';
    pintarDatosUsuario(usuarioActual);
    mostrarAlerta('¡Tus datos se actualizaron correctamente!', 'success');
  } catch (error) {
    const detalle = error.errors
      ? Object.values(error.errors).join(' | ')
      : error.message;
    mostrarAlerta(detalle || 'No se pudieron guardar los cambios.', 'danger');
  }
});

// 4. Cargar historial de pedidos desde GET /api/pedidos/usuario/{usuarioId}
async function cargarPedidos(usuarioId) {
  if (!usuarioId || !getAuthToken()) {
    tablaPedidos.innerHTML = '<tr><td colspan="5" class="text-center opacity-75 py-4">Aún no tienes pedidos registrados.</td></tr>';
    return;
  }

  try {
    const pedidos = await apiFetch(`/pedidos/usuario/${usuarioId}`, {
      handleUnauthorized: true,
    });

    if (!Array.isArray(pedidos) || pedidos.length === 0) {
      tablaPedidos.innerHTML = '<tr><td colspan="5" class="text-center opacity-75 py-4">Aún no has realizado ningún pedido.</td></tr>';
      return;
    }

    pedidosCache = new Map();
    tablaPedidos.innerHTML = pedidos.map((p) => {
      const id = p.idPedido ?? p.id;
      pedidosCache.set(String(id), p);

      const estado = (p.estado || 'PENDIENTE').toUpperCase();
      let badgeColor = 'bg-warning text-dark';
      if (estado === 'PAGADO' || estado === 'ENTREGADO') badgeColor = 'bg-success';
      else if (estado === 'ENVIADO') badgeColor = 'bg-info text-dark';
      else if (estado === 'CANCELADO') badgeColor = 'bg-danger';

      const totalPedido = Number(p.total ?? 0).toLocaleString('es-MX', {
        minimumFractionDigits: 2,
      });

      return `
        <tr>
          <td class="fw-bold">#${escaparHTML(id)}</td>
          <td>${escaparHTML(p.fechaPedido || '-')}</td>
          <td class="fw-semibold">$${totalPedido}</td>
          <td><span class="badge ${badgeColor}">${escaparHTML(estado)}</span></td>
          <td class="text-end">
            <button class="btn btn-outline-light btn-sm btn-ver-detalle" data-id="${escaparHTML(id)}">
              Ver productos
            </button>
          </td>
        </tr>
      `;
    }).join('');

    document.querySelectorAll('.btn-ver-detalle').forEach((btn) => {
      btn.addEventListener('click', () => verDetallePedido(btn.dataset.id));
    });
  } catch (error) {
    console.error(error);
    tablaPedidos.innerHTML = '<tr><td colspan="5" class="text-center opacity-75 py-4">No se pudo cargar el historial de pedidos.</td></tr>';
  }
}

// 5. Ver detalles de un pedido con GET /api/detalles-pedido/pedido/{pedidoId}
async function verDetallePedido(pedidoId) {
  const modalEl = document.getElementById('modalDetallePedido');
  const modal = window.bootstrap.Modal.getOrCreateInstance(modalEl);
  const titulo = document.getElementById('tituloModalPedido');
  const cuerpo = document.getElementById('cuerpoModalPedido');

  titulo.textContent = `Productos del Pedido #${pedidoId}`;
  cuerpo.innerHTML = '<p class="text-secondary">Cargando productos...</p>';
  modal.show();

  const infoPedido = pedidosCache.get(String(pedidoId));

  try {
    const detalles = await apiFetch(`/detalles-pedido/pedido/${pedidoId}`, {
      handleUnauthorized: true,
    });

    if (!Array.isArray(detalles) || detalles.length === 0) {
      cuerpo.innerHTML = '<p class="text-secondary">Este pedido no tiene productos registrados.</p>';
      return;
    }

    let total = 0;
    const listaHTML = detalles.map((d) => {
      const subtotal = Number(d.subtotal ?? (d.precioUnitario * d.cantidad) ?? 0);
      total += subtotal;
      const nombreProd = d.nombreProducto || `Producto #${d.idProducto}`;
      return `
        <div class="d-flex justify-content-between align-items-center border-bottom border-secondary py-2">
          <div>
            <div class="fw-semibold">${escaparHTML(nombreProd)}</div>
            <small class="text-secondary">Cantidad: ${d.cantidad} x $${Number(d.precioUnitario).toLocaleString('es-MX', { minimumFractionDigits: 2 })}</small>
          </div>
          <span class="fw-bold">$${subtotal.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span>
        </div>
      `;
    }).join('');

    const datosEnvioHTML = infoPedido ? `
      <div class="small text-secondary border-bottom border-secondary pb-2 mb-2">
        ${infoPedido.metodoPago ? `<div><strong class="text-white">Método de pago:</strong> ${escaparHTML(infoPedido.metodoPago)}</div>` : ''}
        ${infoPedido.referenciaPago ? `<div><strong class="text-white">Referencia:</strong> ${escaparHTML(infoPedido.referenciaPago)}</div>` : ''}
        ${infoPedido.direccionEnvio ? `<div><strong class="text-white">Envío a:</strong> ${escaparHTML(infoPedido.direccionEnvio)}</div>` : ''}
      </div>
    ` : '';

    cuerpo.innerHTML = `
      ${datosEnvioHTML}
      ${listaHTML}
      <div class="d-flex justify-content-between align-items-center pt-3 fs-5 fw-bold">
        <span>Total:</span>
        <span class="text-primary">$${total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span>
      </div>
    `;
  } catch (error) {
    cuerpo.innerHTML = '<p class="text-danger">No se pudieron cargar los productos de este pedido.</p>';
  }
}

// 6. Cerrar sesión
function cerrarSesion() {
  clearSession();
  localStorage.removeItem('apex_cart');
  sessionStorage.setItem('mensajeSesion', 'Sesión cerrada correctamente. ¡Te esperamos pronto!');
  window.location.href = '/';
}

document.getElementById('btnCerrarSesionPerfil')?.addEventListener('click', cerrarSesion);

// Iniciar
cargarPerfil();