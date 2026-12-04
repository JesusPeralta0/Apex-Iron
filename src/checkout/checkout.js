import { Swal } from '/js/vendor.js';
import { apiFetch, getAuthToken, getStoredUser, resolverUrlImagen } from '/js/api.js';
import '/componentes/navbar/navbar.js';
import '/componentes/Footer/footer-loader.js';
import('/agente-ironcito/js/ironcito-agente.js').catch(() => {});

const carrito = (JSON.parse(localStorage.getItem('apex_cart')) || [])
    .filter((item) => Number.isInteger(Number(item.id)) && Number(item.id) > 0);
const usuario = getStoredUser();
const token = getAuthToken();

// Protección de ruta: exige JWT y carrito con productos válidos
if (!usuario || !token) {
    window.location.href = '/auth/login/';
} else if (carrito.length === 0) {
    window.location.href = '/';
}

document.addEventListener('DOMContentLoaded', () => {
    if (!usuario || !token || carrito.length === 0) return;

    const inputNombre = document.getElementById('envio-nombre');
    const inputTelefono = document.getElementById('envio-telefono');
    const inputDireccion = document.getElementById('envio-direccion');

    if (inputNombre && !inputNombre.value) {
        inputNombre.value = `${usuario.nombre || ''} ${usuario.apellido || ''}`.trim();
    }
    if (inputTelefono && !inputTelefono.value) {
        inputTelefono.value = usuario.telefono || '';
    }
    if (inputDireccion && !inputDireccion.value) {
        inputDireccion.value = usuario.direccion || '';
    }

    renderizarResumen();
    configurarMetodoPago();
    configurarFormulario();
});

// Si el navegador restaura la página desde el caché (botón "atrás"), recarga
window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
        window.location.reload();
    }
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
                    <img src="${resolverUrlImagen(item.imagen)}" alt="${item.nombre}" style="width: 45px; height: 45px; object-fit: cover; border-radius: 6px;">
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

// ---------- Utilidades de validación ----------

// Solo permite dígitos en un input
function soloNumeros(input) {
    input.addEventListener('input', () => {
        input.value = input.value.replace(/\D/g, '');
    });
}

// Marca o limpia el error de un campo y devuelve si es válido
function marcar(input, esValido) {
    input.classList.toggle('is-invalid', !esValido);
    return esValido;
}

function vencimientoValido(valor) {
    const m = valor.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
    if (!m) return false;
    const mes = parseInt(m[1], 10);
    const anio = 2000 + parseInt(m[2], 10);
    const hoy = new Date();
    // Vigente hasta el último día del mes indicado
    return anio > hoy.getFullYear() || (anio === hoy.getFullYear() && mes >= hoy.getMonth() + 1);
}

//-----------PAGO OXXO Y SPEI----------//

function generarFichaPago(metodo, total) {
    const aleatorio = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
    const monto = `$${total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`;

    const vence = new Date();
    vence.setDate(vence.getDate() + 3); // 3 días para pagar
    const venceTxt = vence.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });

    if (metodo === 'Transferencia SPEI') {
        const referencia = aleatorio(7);
        const clabe = '000000' + aleatorio(12); // CLABE ficticia de 18 dígitos
        return {
            referencia,
            venceTxt,
            html: `
                <p class="mb-2">Realiza tu transferencia con estos datos:</p>
                <div class="text-start small">
                    <p class="mb-1"><b>Banco:</b> Apex Bank (simulado)</p>
                    <p class="mb-1"><b>CLABE:</b> ${clabe}</p>
                    <p class="mb-1"><b>Referencia:</b> ${referencia}</p>
                    <p class="mb-1"><b>Monto exacto:</b> ${monto}</p>
                    <p class="mb-0"><b>Vence:</b> ${venceTxt}</p>
                </div>`
        };
    }

    // Pago en OXXO
    const referencia = aleatorio(14).replace(/(.{4})/g, '$1 ').trim();
    return {
        referencia,
        venceTxt,
        html: `
            <p class="mb-2">Presenta esta referencia en cualquier OXXO:</p>
            <div class="text-start small">
                <p class="mb-1"><b>Referencia:</b> ${referencia}</p>
                <p class="mb-1"><b>Monto a pagar:</b> ${monto}</p>
                <p class="mb-0"><b>Vence:</b> ${venceTxt}</p>
            </div>`
    };
}

// ---------- Método de pago y formato de campos ----------

function configurarMetodoPago() {
    const selectMetodo = document.getElementById('metodo-pago');
    const seccionTarjeta = document.getElementById('seccion-tarjeta');
    const seccionAlt = document.getElementById('seccion-alternativa');

    const cardNumber = document.getElementById('card-number');
    const cardExp = document.getElementById('card-exp');
    const cardCvv = document.getElementById('card-cvv');
    const telefono = document.getElementById('envio-telefono');

    // Teléfono: solo números, máximo 10
    telefono.addEventListener('input', () => {
        telefono.value = telefono.value.replace(/\D/g, '').substring(0, 10);
    });

    // Tarjeta: 16 dígitos con espacios cada 4
    cardNumber.addEventListener('input', (e) => {
        const valor = e.target.value.replace(/\D/g, '').substring(0, 16);
        e.target.value = valor.replace(/(.{4})/g, '$1 ').trim();
    });

    // Vencimiento: formato MM/AA automático
    cardExp.addEventListener('input', (e) => {
        let v = e.target.value.replace(/\D/g, '').substring(0, 4);
        if (v.length >= 3) v = v.substring(0, 2) + '/' + v.substring(2);
        e.target.value = v;
    });

    // CVV: solo números
    soloNumeros(cardCvv);

    selectMetodo.addEventListener('change', () => {
        const esTarjeta = selectMetodo.value === 'Tarjeta de Crédito / Débito';
        seccionTarjeta.classList.toggle('d-none', !esTarjeta);
        seccionAlt.classList.toggle('d-none', esTarjeta);
    });
}

// ----------  FORMULARIO ----------//

function configurarFormulario() {
    const form = document.getElementById('form-checkout');
    const btnConfirmar = document.getElementById('btn-confirmar-pago');
    const selectMetodo = document.getElementById('metodo-pago');
    const textoOriginalBtn = btnConfirmar.innerHTML;

    const inputNombre = document.getElementById('envio-nombre');
    const inputTelefono = document.getElementById('envio-telefono');
    const inputDireccion = document.getElementById('envio-direccion');
    const cardName = document.getElementById('card-name');
    const cardNumber = document.getElementById('card-number');
    const cardExp = document.getElementById('card-exp');
    const cardCvv = document.getElementById('card-cvv');

    // Regla de validación de cada campo
    const reglas = new Map([
        [inputNombre, v => /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ][A-Za-zÁÉÍÓÚÜÑáéíóúüñ .'-]{2,}$/.test(v.trim())],
        [inputTelefono, v => v.replace(/\D/g, '').length === 10],
        [inputDireccion, v => v.trim().length >= 10],
        [cardName, v => v.trim().length >= 3],
        [cardNumber, v => /^\d{16}$/.test(v.replace(/\s/g, ''))],
        [cardExp, v => vencimientoValido(v)],
        [cardCvv, v => /^\d{3,4}$/.test(v)]
    ]);

    const camposTarjeta = [cardName, cardNumber, cardExp, cardCvv];

    // Valida un campo y pinta rojo (inválido) o verde (válido)
    function validarCampo(input) {
        const ok = reglas.get(input)(input.value);
        input.classList.toggle('is-invalid', !ok);
        input.classList.toggle('is-valid', ok);
        return ok;
    }

    // Validación en vivo
    reglas.forEach((_, input) => {
        // Al salir del campo: valida y lo marca como "tocado"
        input.addEventListener('blur', () => {
            input.dataset.tocado = 'true';
            validarCampo(input);
        });

        // Al escribir: si ya fue tocado, revalida en vivo
        input.addEventListener('input', () => {
            if (input.dataset.tocado === 'true') {
                validarCampo(input);
            }
        });
    });

    // Al cambiar de método de pago, limpia los estados de los campos de tarjeta
    selectMetodo.addEventListener('change', () => {
        camposTarjeta.forEach(inp => {
            inp.classList.remove('is-invalid', 'is-valid');
            delete inp.dataset.tocado;
        });
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const metodo = selectMetodo.value;
        const esTarjeta = metodo === 'Tarjeta de Crédito / Débito';

        // Valida todos los campos requeridos (los de tarjeta solo si ese método está elegido)
        const campos = [inputNombre, inputTelefono, inputDireccion];
        if (esTarjeta) campos.push(...camposTarjeta);

        const resultados = campos.map(inp => {
            inp.dataset.tocado = 'true';
            return validarCampo(inp);
        });

        if (!resultados.every(Boolean)) {
            form.querySelector('.is-invalid')?.focus();
            return;
        }

        const telefono = inputTelefono.value.replace(/\D/g, '');
        const direccion = inputDireccion.value.trim();

        // Si todo está correcto, procesamos el pago...
        btnConfirmar.disabled = true;
        btnConfirmar.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>Procesando pago...`;

               try {
            const nombreEnvio = inputNombre.value.trim();
            const totalEstimado = carrito.reduce((acc, item) => acc + (item.precio * item.cantidad), 0);
            const ficha = esTarjeta ? null : generarFichaPago(metodo, totalEstimado);

            // Nunca se envian datos de tarjeta al backend
            const respuesta = await apiFetch('/pedidos/checkout', {
                method: 'POST',
                handleUnauthorized: true,
                body: {
                    estado: esTarjeta ? 'PAGADO' : 'PENDIENTE',
                    metodoPago: metodo,
                    nombreEnvio,
                    telefonoEnvio: telefono,
                    direccionEnvio: direccion,
                    referenciaPago: ficha?.referencia || null,
                    items: carrito.map((item) => ({
                        idProducto: Number(item.id),
                        cantidad: Number(item.cantidad),
                    })),
                },
            });

            const pedidoCreado = respuesta.pedido;
            const idPedidoReal = pedidoCreado.idPedido;
            const totalReal = Number(pedidoCreado.total ?? totalEstimado);
            const totalTexto = `$${totalReal.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`;

            localStorage.removeItem('apex_cart');

            const estilosSwal = {
                background: '#0d1333',
                color: '#ffffff',
                confirmButtonText: 'Ver mis pedidos',
                confirmButtonColor: '#0dcaf0',
            };

            if (esTarjeta) {
                await Swal.fire({
                    icon: 'success',
                    title: '¡Compra realizada con éxito!',
                    html: `Tu pedido <b>#${idPedidoReal}</b> ha sido confirmado.<br>Total pagado: <b>${totalTexto}</b>`,
                    ...estilosSwal,
                });
            } else {
                const montoEstimadoTexto = `$${totalEstimado.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`;
                const htmlFicha = ficha.html.replace(montoEstimadoTexto, totalTexto);
                await Swal.fire({
                    icon: 'info',
                    title: 'Pedido registrado',
                    html: `Tu pedido <b>#${idPedidoReal}</b> quedará confirmado cuando recibamos tu pago.<hr class="opacity-25">${htmlFicha}`,
                    ...estilosSwal,
                });
            }

            window.location.href = '/perfil/';
        } catch (error) {
            console.error('Error al procesar el pago:', error);
            btnConfirmar.disabled = false;
            btnConfirmar.innerHTML = textoOriginalBtn;

            let titulo = 'No se pudo procesar el pago';
            let mensaje = error.message || 'Intenta de nuevo en unos momentos.';

            if (error.status === 409) {
                titulo = 'Stock insuficiente';
            } else if (error.status === 400 && error.errors) {
                mensaje = Object.values(error.errors).join(' | ');
            }

            Swal.fire({
                icon: 'error',
                title: titulo,
                text: mensaje,
                background: '#0d1333',
                color: '#ffffff',
                confirmButtonColor: '#0dcaf0',
            });
        }
    });
}