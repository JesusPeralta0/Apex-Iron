import { Swal } from '/js/vendor.js';
import '/componentes/navbar/navbar.js';
import '/componentes/Footer/footer-loader.js';
import('/agente-ironcito/js/ironcito-agente.js').catch(() => {});

const carrito = JSON.parse(localStorage.getItem('apex_cart')) || [];
const usuario = JSON.parse(localStorage.getItem('apex_user'));

// Protección de ruta: si no hay sesión o el carrito está vacío, regresa
if (!usuario) {
    window.location.href = '/auth/login/';
} else if (carrito.length === 0) {
    window.location.href = '/';
}

document.addEventListener('DOMContentLoaded', () => {
    // Autocompletar nombre si existe en apex_user
    /*const inputNombre = document.getElementById('envio-nombre');
    if (inputNombre && usuario?.nombre) {
        inputNombre.value = usuario.nombre;
    }*/

    renderizarResumen();
    configurarMetodoPago();
    configurarFormulario();
});

function renderizarResumen() {
    const contenedor = document.getElementById('checkout-items');
    const subtotalEl = document.getElementById('checkout-subtotal');
    const totalEl = document.getElementById('checkout-total');

    let totalDinero = 0;

    contenedor.innerHTML = carrito.map(item => {
        const subtotal = item.precio * item.cantidad;
        totalDinero += subtotal;

        return `
            <div class="d-flex align-items-center justify-content-between border-bottom border-secondary py-2 gap-2">
                <div class="d-flex align-items-center gap-2">
                    <img src="${item.imagen}" alt="${item.nombre}" style="width: 45px; height: 45px; object-fit: cover; border-radius: 6px;">
                    <div>
                        <p class="mb-0 small fw-semibold text-white">${item.nombre}</p>
                        <small class="text-secondary">Cantidad: ${item.cantidad}</small>
                    </div>
                </div>
                <span class="small fw-bold text-info">$${subtotal.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span>
            </div>
        `;
    }).join('');

    const formatoMoneda = `$${totalDinero.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`;
    subtotalEl.textContent = formatoMoneda;
    totalEl.textContent = formatoMoneda;
}

function configurarMetodoPago() {
    const selectMetodo = document.getElementById('metodo-pago');
    const seccionTarjeta = document.getElementById('seccion-tarjeta');
    const seccionAlt = document.getElementById('seccion-alternativa');

    // Formatear número de tarjeta con espacios cada 4 dígitos
    const cardNumber = document.getElementById('card-number');
    cardNumber.addEventListener('input', (e) => {
        let valor = e.target.value.replace(/\D/g, '').substring(0, 16);
        e.target.value = valor.replace(/(.{4})/g, '$1 ').trim();
    });

    selectMetodo.addEventListener('change', () => {
        if (selectMetodo.value === 'Tarjeta de Crédito / Débito') {
            seccionTarjeta.classList.remove('d-none');
            seccionAlt.classList.add('d-none');
        } else {
            seccionTarjeta.classList.add('d-none');
            seccionAlt.classList.remove('d-none');
        }
    });
}

function configurarFormulario() {
    const form = document.getElementById('form-checkout');
    const btnConfirmar = document.getElementById('btn-confirmar-pago');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const metodo = document.getElementById('metodo-pago').value;

        // Validación básica si elige tarjeta
        if (metodo === 'Tarjeta de Crédito / Débito') {
            const numTarjeta = document.getElementById('card-number').value.replace(/\s/g, '');
            const cvv = document.getElementById('card-cvv').value.trim();
            if (numTarjeta.length < 16 || cvv.length < 3) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Datos de tarjeta incompletos',
                    text: 'Verifica que los 16 dígitos y el CVV sean correctos.',
                    background: '#0d1333',
                    color: '#ffffff',
                    confirmButtonColor: '#0dcaf0'
                });
                return;
            }
        }

        // Simular procesamiento de pago
        btnConfirmar.disabled = true;
        btnConfirmar.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>Procesando pago...`;

        await new Promise(resolve => setTimeout(resolve, 1400));

        const totalCompra = carrito.reduce((acc, item) => acc + (item.precio * item.cantidad), 0);

        const nuevoPedido = {
            folio: 'APX-' + Math.floor(1000 + Math.random() * 9000),
            fecha: new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }),
            usuarioEmail: usuario.email,
            estado: 'Completado',
            metodoPago: metodo,
            direccionEnvio: document.getElementById('envio-direccion').value.trim(),
            total: totalCompra,
            productos: [...carrito]
        };

        // Guardar en apex_pedidos (igual que tu lógica original)
        const pedidosGuardados = JSON.parse(localStorage.getItem('apex_pedidos') || '[]');
        pedidosGuardados.push(nuevoPedido);
        localStorage.setItem('apex_pedidos', JSON.stringify(pedidosGuardados));

        // Vaciar carrito
        localStorage.removeItem('apex_cart');

        await Swal.fire({
            icon: 'success',
            title: '¡Compra realizada con éxito!',
            html: `Tu pedido <b>${nuevoPedido.folio}</b> ha sido confirmado.<br>Total pagado: <b>$${totalCompra.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</b>`,
            background: '#0d1333',
            color: '#ffffff',
            confirmButtonText: 'Ver mis pedidos',
            confirmButtonColor: '#0dcaf0'
        });

        window.location.href = '/perfil/';
    });
}
