import { Swal } from '/js/vendor.js';
import { apiFetch } from '/js/api.js';

const formSolicitar = document.getElementById('formSolicitarCodigo');
const formRestablecer = document.getElementById('formRestablecer');

if (formSolicitar && formRestablecer) {
    const subtituloEl = document.getElementById('recuperarSubtitulo');
    const indicadorPaso1 = document.getElementById('indicadorPaso1');
    const indicadorPaso2 = document.getElementById('indicadorPaso2');

    const emailEl = document.getElementById('email');
    const errEmailEl = document.getElementById('e-email');
    const errSolicitarGlobal = document.getElementById('e-solicitar-global');
    const btnEnviarCodigo = document.getElementById('btnEnviarCodigo');
    const btnYaTengoCodigo = document.getElementById('btnYaTengoCodigo');

    const correoResumenEl = document.getElementById('correoResumen');
    const btnCambiarCorreo = document.getElementById('btnCambiarCorreo');
    const otpAvisoMensaje = document.getElementById('otpAvisoMensaje');
    const codigoEl = document.getElementById('codigo');
    const passEl = document.getElementById('pass');
    const pass2El = document.getElementById('pass2');
    const errCodigoEl = document.getElementById('e-codigo');
    const errPassEl = document.getElementById('e-pass');
    const errPass2El = document.getElementById('e-pass2');
    const errResetGlobal = document.getElementById('e-reset-global');
    const btnConfirmarReset = document.getElementById('btnConfirmarReset');
    const btnReenviarCodigo = document.getElementById('btnReenviarCodigo');

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const PASS_REGEX = /^(?=.*[A-Za-z])(?=.*\d)\S{8,255}$/;
    const OTP_REGEX = /^\d{6}$/;
    const COOLDOWN_SEGUNDOS = 60;

    let correoActivo = '';
    let cooldownRestante = 0;
    let cooldownTimer = null;

    function mostrarErrorCampo(input, errorEl, mensaje) {
        const tieneError = Boolean(mensaje);
        input.classList.toggle('is-invalid', tieneError);
        if (errorEl) {
            if (mensaje) errorEl.textContent = mensaje;
            errorEl.classList.toggle('d-none', !tieneError);
        }
    }

    function mostrarErrorGlobal(el, mensaje = '') {
        if (!el) return;
        el.textContent = mensaje;
        el.classList.toggle('d-none', !mensaje);
    }

    function validarEmail() {
        const valor = emailEl.value.trim();
        let mensaje = '';
        if (!valor) {
            mensaje = 'Ingresa tu correo electrónico';
        } else if (valor.length > 100 || !EMAIL_REGEX.test(valor)) {
            mensaje = 'Ingresa un correo electrónico válido';
        }
        mostrarErrorCampo(emailEl, errEmailEl, mensaje);
        return !mensaje;
    }

    function validarCodigo() {
        const soloDigitos = codigoEl.value.replace(/\D/g, '').slice(0, 6);
        if (codigoEl.value !== soloDigitos) {
            codigoEl.value = soloDigitos;
        }
        const mensaje = OTP_REGEX.test(soloDigitos) ? '' : 'Ingresa el código de 6 dígitos';
        mostrarErrorCampo(codigoEl, errCodigoEl, mensaje);
        return !mensaje;
    }

    function validarPass() {
        const valor = passEl.value;
        let mensaje = '';
        if (!valor) {
            mensaje = 'Ingresa tu nueva contraseña';
        } else if (/\s/.test(valor)) {
            mensaje = 'La contraseña no puede contener espacios';
        } else if (!PASS_REGEX.test(valor)) {
            mensaje = 'Mínimo 8 caracteres, con al menos una letra y un número';
        }
        mostrarErrorCampo(passEl, errPassEl, mensaje);
        return !mensaje;
    }

    function validarPass2() {
        let mensaje = '';
        if (!pass2El.value) {
            mensaje = 'Confirma tu nueva contraseña';
        } else if (pass2El.value !== passEl.value) {
            mensaje = 'Las contraseñas no coinciden';
        }
        mostrarErrorCampo(pass2El, errPass2El, mensaje);
        return !mensaje;
    }

    function setCargando(boton, cargando, textoNormal, textoCargando) {
        if (!boton) return;
        boton.disabled = cargando;
        boton.innerHTML = cargando
            ? `<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>${textoCargando}`
            : textoNormal;
    }

    function iniciarCooldown(segundos = COOLDOWN_SEGUNDOS) {
        clearInterval(cooldownTimer);
        cooldownRestante = segundos;
        actualizarBotonReenviar();

        cooldownTimer = setInterval(() => {
            cooldownRestante -= 1;
            if (cooldownRestante <= 0) {
                clearInterval(cooldownTimer);
                cooldownTimer = null;
                cooldownRestante = 0;
            }
            actualizarBotonReenviar();
        }, 1000);
    }

    function actualizarBotonReenviar() {
        if (!btnReenviarCodigo) return;
        if (cooldownRestante > 0) {
            btnReenviarCodigo.disabled = true;
            btnReenviarCodigo.textContent = `Reenviar código en ${cooldownRestante}s`;
        } else {
            btnReenviarCodigo.disabled = false;
            btnReenviarCodigo.textContent = 'Reenviar código';
        }
    }

    function irAPaso1() {
        formRestablecer.classList.add('d-none');
        formSolicitar.classList.remove('d-none');
        indicadorPaso1.classList.add('active');
        indicadorPaso1.classList.remove('completed');
        indicadorPaso1.setAttribute('aria-current', 'step');
        indicadorPaso2.classList.remove('active');
        indicadorPaso2.removeAttribute('aria-current');
        subtituloEl.textContent = 'Ingresa tu correo registrado y te enviaremos un código de 6 dígitos.';
        mostrarErrorGlobal(errSolicitarGlobal, '');
        mostrarErrorGlobal(errResetGlobal, '');
        emailEl.focus();
    }

    function irAPaso2(correo, mensajeServidor = '') {
        correoActivo = correo.trim().toLowerCase();
        correoResumenEl.textContent = correoActivo;
        if (mensajeServidor) {
            otpAvisoMensaje.textContent = mensajeServidor;
        }

        formSolicitar.classList.add('d-none');
        formRestablecer.classList.remove('d-none');
        indicadorPaso1.classList.remove('active');
        indicadorPaso1.classList.add('completed');
        indicadorPaso1.removeAttribute('aria-current');
        indicadorPaso2.classList.add('active');
        indicadorPaso2.setAttribute('aria-current', 'step');
        subtituloEl.textContent = 'Ingresa el código recibido en tu correo y define tu nueva contraseña.';

        mostrarErrorGlobal(errResetGlobal, '');
        codigoEl.focus();
    }

    // Validación en vivo
    emailEl.addEventListener('blur', () => {
        emailEl.dataset.touched = 'true';
        validarEmail();
    });
    emailEl.addEventListener('input', () => {
        mostrarErrorGlobal(errSolicitarGlobal, '');
        if (emailEl.dataset.touched === 'true') validarEmail();
    });

    codigoEl.addEventListener('input', () => {
        codigoEl.value = codigoEl.value.replace(/\D/g, '').slice(0, 6);
        mostrarErrorGlobal(errResetGlobal, '');
        if (codigoEl.dataset.touched === 'true') validarCodigo();
    });
    codigoEl.addEventListener('blur', () => {
        codigoEl.dataset.touched = 'true';
        validarCodigo();
    });

    passEl.addEventListener('blur', () => {
        passEl.dataset.touched = 'true';
        validarPass();
        if (pass2El.dataset.touched === 'true') validarPass2();
    });
    passEl.addEventListener('input', () => {
        mostrarErrorGlobal(errResetGlobal, '');
        if (passEl.dataset.touched === 'true') {
            validarPass();
            if (pass2El.dataset.touched === 'true') validarPass2();
        }
    });

    pass2El.addEventListener('blur', () => {
        pass2El.dataset.touched = 'true';
        validarPass2();
    });
    pass2El.addEventListener('input', () => {
        mostrarErrorGlobal(errResetGlobal, '');
        if (pass2El.dataset.touched === 'true') validarPass2();
    });

    // Paso 1: Solicitar código OTP -> POST /api/auth/forgot-password
    formSolicitar.addEventListener('submit', async (e) => {
        e.preventDefault();
        emailEl.dataset.touched = 'true';
        mostrarErrorGlobal(errSolicitarGlobal, '');

        if (!validarEmail()) {
            emailEl.focus();
            return;
        }

        const correo = emailEl.value.trim().toLowerCase();
        setCargando(btnEnviarCodigo, true, 'Enviar código de verificación', 'Enviando código...');

        try {
            const data = await apiFetch('/auth/forgot-password', {
                method: 'POST',
                auth: false,
                body: { correo },
            });

            iniciarCooldown(COOLDOWN_SEGUNDOS);
            irAPaso2(
                correo,
                data?.message || 'Si el correo está registrado, recibirás un código de verificación en los próximos minutos.'
            );
        } catch (error) {
            if (error?.errors?.correo) {
                mostrarErrorCampo(emailEl, errEmailEl, error.errors.correo);
                emailEl.focus();
            } else {
                mostrarErrorGlobal(
                    errSolicitarGlobal,
                    error?.message || 'No se pudo solicitar el código. Intenta de nuevo más tarde.'
                );
            }
        } finally {
            setCargando(btnEnviarCodigo, false, 'Enviar código de verificación', 'Enviando código...');
        }
    });

    // Atajo para usuarios que ya tienen su código
    btnYaTengoCodigo?.addEventListener('click', () => {
        emailEl.dataset.touched = 'true';
        if (!validarEmail()) {
            emailEl.focus();
            return;
        }
        irAPaso2(emailEl.value.trim().toLowerCase());
    });

    btnCambiarCorreo?.addEventListener('click', irAPaso1);

    // Reenviar código desde Paso 2
    btnReenviarCodigo?.addEventListener('click', async () => {
        if (!correoActivo || cooldownRestante > 0) return;

        mostrarErrorGlobal(errResetGlobal, '');
        btnReenviarCodigo.disabled = true;
        btnReenviarCodigo.textContent = 'Reenviando código...';

        try {
            const data = await apiFetch('/auth/forgot-password', {
                method: 'POST',
                auth: false,
                body: { correo: correoActivo },
            });

            iniciarCooldown(COOLDOWN_SEGUNDOS);
            if (data?.message) {
                otpAvisoMensaje.textContent = data.message;
            }
        } catch (error) {
            mostrarErrorGlobal(
                errResetGlobal,
                error?.message || 'No se pudo reenviar el código. Intenta en unos segundos.'
            );
            actualizarBotonReenviar();
        }
    });

    // Paso 2: Validar código y restablecer contraseña -> POST /api/auth/reset-password
    formRestablecer.addEventListener('submit', async (e) => {
        e.preventDefault();
        codigoEl.dataset.touched = 'true';
        passEl.dataset.touched = 'true';
        pass2El.dataset.touched = 'true';
        mostrarErrorGlobal(errResetGlobal, '');

        const okCodigo = validarCodigo();
        const okPass = validarPass();
        const okPass2 = validarPass2();

        if (!okCodigo || !okPass || !okPass2) {
            formRestablecer.querySelector('.is-invalid')?.focus();
            return;
        }

        setCargando(btnConfirmarReset, true, 'Restablecer contraseña', 'Actualizando contraseña...');

        try {
            const data = await apiFetch('/auth/reset-password', {
                method: 'POST',
                auth: false,
                body: {
                    correo: correoActivo,
                    codigo: codigoEl.value.trim(),
                    nuevaContrasena: passEl.value,
                },
            });

            clearInterval(cooldownTimer);

            if (typeof Swal !== 'undefined') {
                await Swal.fire({
                    icon: 'success',
                    title: '¡Contraseña actualizada!',
                    text: data?.message || 'Tu contraseña ha sido restablecida correctamente. Ya puedes iniciar sesión.',
                    background: '#0d1333',
                    color: '#ffffff',
                    confirmButtonText: 'Ir a Iniciar Sesión',
                    confirmButtonColor: '#2515cc',
                });
            }

            window.location.href = '/auth/login/';
        } catch (error) {
            const fieldErrors = error?.errors;
            let paintedField = false;

            if (fieldErrors?.codigo) {
                mostrarErrorCampo(codigoEl, errCodigoEl, fieldErrors.codigo);
                paintedField = true;
            }
            if (fieldErrors?.nuevaContrasena) {
                mostrarErrorCampo(passEl, errPassEl, fieldErrors.nuevaContrasena);
                paintedField = true;
            }
            if (fieldErrors?.correo) {
                mostrarErrorGlobal(errResetGlobal, fieldErrors.correo);
                paintedField = true;
            }

            if (!paintedField) {
                mostrarErrorGlobal(
                    errResetGlobal,
                    error?.message || 'El código es inválido o ha expirado. Solicita uno nuevo.'
                );
            }

            formRestablecer.querySelector('.is-invalid')?.focus();
        } finally {
            setCargando(btnConfirmarReset, false, 'Restablecer contraseña', 'Actualizando contraseña...');
        }
    });
}
