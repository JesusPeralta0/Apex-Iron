import { Swal } from '/js/vendor.js';
import { apiFetch } from '/js/api.js';

const OTP_REGEX = /^\d{6}$/;
const COOLDOWN_SEGUNDOS = 60;

/**
 * Controlador reutilizable para la verificación de correo mediante código OTP de 6 dígitos
 * (usado tanto en Registro tras 201/409 como en Login tras 403).
 */
export function crearControladorVerificacionCorreo({
    formVerificar,
    correoResumenEl,
    avisoEl,
    codigoEl,
    errCodigoEl,
    errGlobalEl,
    btnVerificar,
    btnReenviar,
    btnVolver,
    textoBtnVerificar = 'Verificar correo',
    mensajeSesionExito = '¡Correo verificado! Bienvenido a Apex Iron.',
    tituloSwalExito = '¡Correo verificado!',
    textoSwalExito = 'Tu cuenta ha sido verificada. Iniciando sesión...',
    onMostrar,
    onVolver,
}) {
    if (!formVerificar || !codigoEl) return null;

    let correoActivo = '';
    let cooldownRestante = 0;
    let cooldownTimer = null;

    function mostrarErrorCodigo(mensaje = '') {
        const tieneError = Boolean(mensaje);
        codigoEl.classList.toggle('is-invalid', tieneError);
        if (errCodigoEl) {
            if (mensaje) errCodigoEl.textContent = mensaje;
            errCodigoEl.classList.toggle('d-none', !tieneError);
        }
    }

    function mostrarErrorGlobal(mensaje = '') {
        if (!errGlobalEl) return;
        errGlobalEl.textContent = mensaje;
        errGlobalEl.classList.toggle('d-none', !mensaje);
    }

    function setAviso(mensaje, variante = 'info') {
        if (!avisoEl) return;
        avisoEl.textContent = mensaje;
        avisoEl.classList.remove('is-warning', 'is-success');
        if (variante === 'warning') avisoEl.classList.add('is-warning');
        if (variante === 'success') avisoEl.classList.add('is-success');
    }

    function validarCodigo() {
        const soloDigitos = codigoEl.value.replace(/\D/g, '').slice(0, 6);
        if (codigoEl.value !== soloDigitos) {
            codigoEl.value = soloDigitos;
        }
        const mensaje = OTP_REGEX.test(soloDigitos) ? '' : 'Ingresa el código de 6 dígitos';
        mostrarErrorCodigo(mensaje);
        return !mensaje;
    }

    function setCargandoVerificar(cargando) {
        if (!btnVerificar) return;
        btnVerificar.disabled = cargando;
        btnVerificar.innerHTML = cargando
            ? '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Verificando...'
            : textoBtnVerificar;
    }

    function actualizarBotonReenviar() {
        if (!btnReenviar) return;
        if (cooldownRestante > 0) {
            btnReenviar.disabled = true;
            btnReenviar.textContent = `Reenviar código en ${cooldownRestante}s`;
        } else {
            btnReenviar.disabled = false;
            btnReenviar.textContent = 'Reenviar código';
        }
    }

    function detenerCooldown() {
        if (cooldownTimer) {
            clearInterval(cooldownTimer);
            cooldownTimer = null;
        }
        cooldownRestante = 0;
        actualizarBotonReenviar();
    }

    function iniciarCooldown(segundos = COOLDOWN_SEGUNDOS) {
        detenerCooldown();
        cooldownRestante = segundos;
        actualizarBotonReenviar();

        cooldownTimer = setInterval(() => {
            cooldownRestante -= 1;
            if (cooldownRestante <= 0) {
                detenerCooldown();
                return;
            }
            actualizarBotonReenviar();
        }, 1000);
    }

    function abrir({ correo, mensaje = '', varianteAviso = 'info', iniciarContador = false }) {
        correoActivo = String(correo ?? '').trim().toLowerCase();
        if (correoResumenEl) {
            correoResumenEl.textContent = correoActivo;
        }

        setAviso(
            mensaje || 'Ingresa el código de 6 dígitos enviado a tu correo. Revisa también tu carpeta de spam.',
            varianteAviso
        );

        codigoEl.value = '';
        delete codigoEl.dataset.touched;
        mostrarErrorCodigo('');
        mostrarErrorGlobal('');

        if (iniciarContador) {
            iniciarCooldown(COOLDOWN_SEGUNDOS);
        } else {
            detenerCooldown();
        }

        onMostrar?.(correoActivo);
        codigoEl.focus();
    }

    // Sanitización y validación en vivo del código OTP
    codigoEl.addEventListener('input', () => {
        codigoEl.value = codigoEl.value.replace(/\D/g, '').slice(0, 6);
        mostrarErrorGlobal('');
        if (codigoEl.dataset.touched === 'true') {
            validarCodigo();
        } else {
            mostrarErrorCodigo('');
        }
    });

    codigoEl.addEventListener('blur', () => {
        codigoEl.dataset.touched = 'true';
        validarCodigo();
    });

    btnVolver?.addEventListener('click', () => {
        mostrarErrorGlobal('');
        mostrarErrorCodigo('');
        onVolver?.(correoActivo);
    });

    // POST /api/auth/resend-verification
    btnReenviar?.addEventListener('click', async () => {
        if (!correoActivo || cooldownRestante > 0) return;

        mostrarErrorGlobal('');
        btnReenviar.disabled = true;
        btnReenviar.textContent = 'Reenviando código...';

        try {
            const data = await apiFetch('/auth/resend-verification', {
                method: 'POST',
                auth: false,
                body: { correo: correoActivo },
            });

            setAviso(
                data?.message || 'Te enviamos un nuevo código de verificación de 6 dígitos a tu correo.',
                'success'
            );
            iniciarCooldown(COOLDOWN_SEGUNDOS);
        } catch (error) {
            if (error?.status === 429) {
                mostrarErrorGlobal(
                    error.message || 'Espera unos segundos antes de solicitar un nuevo código.'
                );
            } else {
                mostrarErrorGlobal(
                    error?.message || 'No se pudo reenviar el código. Intenta de nuevo en unos momentos.'
                );
            }
            actualizarBotonReenviar();
        }
    });

    // POST /api/auth/verify-email
    formVerificar.addEventListener('submit', async (e) => {
        e.preventDefault();
        codigoEl.dataset.touched = 'true';
        mostrarErrorGlobal('');

        if (!validarCodigo()) {
            codigoEl.focus();
            return;
        }

        setCargandoVerificar(true);

        try {
            const data = await apiFetch('/auth/verify-email', {
                method: 'POST',
                auth: false,
                body: {
                    correo: correoActivo,
                    codigo: codigoEl.value.trim(),
                },
            });

            detenerCooldown();

            localStorage.setItem('apex_token', data.token);
            localStorage.setItem('apex_user', JSON.stringify(data.usuario));
            sessionStorage.setItem('mensajeSesion', mensajeSesionExito);

            if (typeof Swal !== 'undefined') {
                await Swal.fire({
                    icon: 'success',
                    title: tituloSwalExito,
                    text: textoSwalExito,
                    timer: 1800,
                    showConfirmButton: false,
                    background: '#0d1333',
                    color: '#ffffff',
                });
            }

            window.location.href = '/';
        } catch (error) {
            if (error?.status === 400) {
                const msgCodigo = error?.errors?.codigo;
                if (msgCodigo) {
                    mostrarErrorCodigo(msgCodigo);
                } else {
                    mostrarErrorGlobal(
                        error?.message || 'El código es incorrecto o ha expirado. Verifica o solicita uno nuevo.'
                    );
                    codigoEl.classList.add('is-invalid');
                }
            } else {
                mostrarErrorGlobal(
                    error?.message || 'No se pudo verificar el código. Intenta de nuevo más tarde.'
                );
            }
            codigoEl.focus();
        } finally {
            setCargandoVerificar(false);
        }
    });

    return {
        abrir,
        iniciarCooldown,
        detenerCooldown,
        getCorreoActivo: () => correoActivo,
    };
}
