import { Swal } from '/js/vendor.js';
import { apiFetch } from '/js/api.js';
import { crearControladorVerificacionCorreo } from '../../utils/verificacionCorreo.js';

const formRegistro = document.getElementById('formRegistro');
const formVerificarCorreo = document.getElementById('formVerificarCorreo');

if (formRegistro) {
    const camposRegistro = Array.from(formRegistro.querySelectorAll('input'));
    const registroTitulo = document.getElementById('registroTitulo');
    const registroSubtitulo = document.getElementById('registroSubtitulo');
    const indicadorPaso1 = document.getElementById('indicadorPaso1');
    const indicadorPaso2 = document.getElementById('indicadorPaso2');
    const avisoPendienteVerificacion = document.getElementById('avisoPendienteVerificacion');
    const btnIrAVerificar = document.getElementById('btnIrAVerificar');

    const nombreEl = document.getElementById('nombre');
    const apellidoEl = document.getElementById('apellido');
    const emailEl = document.getElementById('email');
    const telEl = document.getElementById('telefono');
    const direccionEl = document.getElementById('direccion');
    const passEl = document.getElementById('pass');
    const pass2El = document.getElementById('pass2');
    const btnSubmit = formRegistro.querySelector('button[type="submit"]');

    function mostrarPasoRegistro() {
        formVerificarCorreo?.classList.add('d-none');
        formRegistro.classList.remove('d-none');

        if (registroTitulo) registroTitulo.textContent = 'Crear Cuenta';
        if (registroSubtitulo) registroSubtitulo.textContent = 'Completa tus datos para registrarte en Apex-Iron.';

        indicadorPaso1?.classList.add('active');
        indicadorPaso1?.classList.remove('completed');
        indicadorPaso1?.setAttribute('aria-current', 'step');
        indicadorPaso2?.classList.remove('active');
        indicadorPaso2?.removeAttribute('aria-current');
        emailEl?.focus();
    }

    function mostrarPasoVerificacion() {
        formRegistro.classList.add('d-none');
        formVerificarCorreo?.classList.remove('d-none');
        avisoPendienteVerificacion?.classList.add('d-none');

        if (registroTitulo) registroTitulo.textContent = 'Verifica tu correo';
        if (registroSubtitulo) registroSubtitulo.textContent = 'Ingresa el código de 6 dígitos que enviamos a tu bandeja.';

        indicadorPaso1?.classList.remove('active');
        indicadorPaso1?.classList.add('completed');
        indicadorPaso1?.removeAttribute('aria-current');
        indicadorPaso2?.classList.add('active');
        indicadorPaso2?.setAttribute('aria-current', 'step');
    }

    const verificador = crearControladorVerificacionCorreo({
        formVerificar: formVerificarCorreo,
        correoResumenEl: document.getElementById('correoResumen'),
        avisoEl: document.getElementById('otpAvisoMensaje'),
        codigoEl: document.getElementById('codigoVerificacion'),
        errCodigoEl: document.getElementById('e-codigo'),
        errGlobalEl: document.getElementById('e-verificar-global'),
        btnVerificar: document.getElementById('btnConfirmarCodigo'),
        btnReenviar: document.getElementById('btnReenviarCodigo'),
        btnVolver: document.getElementById('btnVolverRegistro'),
        textoBtnVerificar: 'Verificar correo',
        mensajeSesionExito: '¡Cuenta verificada! Bienvenido a Apex Iron.',
        tituloSwalExito: '¡Cuenta verificada!',
        textoSwalExito: 'Tu registro y verificación fueron exitosos.',
        onMostrar: mostrarPasoVerificacion,
        onVolver: mostrarPasoRegistro,
    });

    function mostrarErrorCampo(input, mensaje) {
        const errorEl = document.getElementById(`e-${input.id}`);
        const tieneError = Boolean(mensaje);

        input.classList.toggle('is-invalid', tieneError);
        if (errorEl) {
            if (mensaje) errorEl.textContent = mensaje;
            errorEl.classList.toggle('d-none', !tieneError);
        }
    }

    function validarCampoRegistro(input) {
        const valor = input.value.trim();
        let mensaje = '';

        switch (input.id) {
            case 'nombre':
            case 'apellido':
                if (!valor) {
                    mensaje = 'Requerido';
                } else if (valor.length > 45) {
                    mensaje = 'Máximo 45 caracteres';
                }
                break;

            case 'email':
                if (!valor) {
                    mensaje = 'Ingresa tu correo electrónico';
                } else if (valor.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) {
                    mensaje = 'Ingresa un correo electrónico válido';
                }
                break;

            case 'telefono': {
                const soloDigitos = input.value.replace(/\D/g, '');
                if (!/^\d{10}$/.test(soloDigitos)) {
                    mensaje = 'Ingresa un número de teléfono válido de 10 dígitos';
                }
                break;
            }

            case 'direccion':
                if (!valor) {
                    mensaje = 'Ingresa tu dirección de entrega';
                } else if (valor.length > 255) {
                    mensaje = 'Máximo 255 caracteres';
                }
                break;

            case 'pass': {
                if (!input.value) {
                    mensaje = 'Ingresa una contraseña';
                } else if (/\s/.test(input.value)) {
                    mensaje = 'La contraseña no puede contener espacios';
                } else if (!/^(?=.*[A-Za-z])(?=.*\d)\S{8,255}$/.test(input.value)) {
                    mensaje = 'Mínimo 8 caracteres, con letra y número';
                }
                break;
            }

            case 'pass2':
                if (!input.value) {
                    mensaje = 'Confirma tu contraseña';
                } else if (input.value !== passEl.value) {
                    mensaje = 'No coincide';
                }
                break;
        }

        mostrarErrorCampo(input, mensaje);
        return !mensaje;
    }

    camposRegistro.forEach((input) => {
        input.addEventListener('blur', () => {
            input.dataset.touched = 'true';
            validarCampoRegistro(input);

            if (input.id === 'pass' && pass2El.dataset.touched === 'true') {
                validarCampoRegistro(pass2El);
            }
        });

        input.addEventListener('input', () => {
            if (input.id === 'email') {
                avisoPendienteVerificacion?.classList.add('d-none');
            }
            if (input.dataset.touched === 'true') {
                validarCampoRegistro(input);

                if (input.id === 'pass' && pass2El.dataset.touched === 'true') {
                    validarCampoRegistro(pass2El);
                }
            }
        });
    });

    btnIrAVerificar?.addEventListener('click', () => {
        emailEl.dataset.touched = 'true';
        if (!validarCampoRegistro(emailEl)) {
            emailEl.focus();
            return;
        }
        verificador?.abrir({
            correo: emailEl.value.trim(),
            mensaje: 'Ingresa el código de 6 dígitos que enviamos a tu correo o solicita uno nuevo.',
            varianteAviso: 'info',
            iniciarContador: false,
        });
    });

    formRegistro.addEventListener('submit', async (e) => {
        e.preventDefault();
        avisoPendienteVerificacion?.classList.add('d-none');

        let todoValido = true;

        camposRegistro.forEach((input) => {
            input.dataset.touched = 'true';
            const ok = validarCampoRegistro(input);
            if (!ok) todoValido = false;
        });

        if (!todoValido) {
            const primerInvalido = formRegistro.querySelector('.is-invalid');
            if (primerInvalido) primerInvalido.focus();
            return;
        }

        const nombre = nombreEl.value.trim();
        const apellido = apellidoEl.value.trim();
        const correo = emailEl.value.trim();
        const telefono = telEl.value.replace(/\D/g, '');
        const direccion = direccionEl.value.trim();
        const contrasena = passEl.value;

        if (btnSubmit) {
            btnSubmit.disabled = true;
            btnSubmit.textContent = 'Creando cuenta...';
        }

        try {
            const data = await apiFetch('/auth/register', {
                method: 'POST',
                auth: false,
                body: {
                    nombre,
                    apellido,
                    correo,
                    contrasena,
                    telefono,
                    direccion,
                },
            });

            if (data?.requiereVerificacion || !data?.token) {
                verificador?.abrir({
                    correo: data?.correo || correo,
                    mensaje:
                        data?.message ||
                        'Registro exitoso. Te enviamos un código de verificación de 6 dígitos a tu correo.',
                    varianteAviso: 'info',
                    iniciarContador: true,
                });
                return;
            }

            localStorage.setItem('apex_token', data.token);
            localStorage.setItem('apex_user', JSON.stringify(data.usuario));
            sessionStorage.setItem(
                'mensajeSesion',
                '¡Cuenta creada! Bienvenido a Apex Iron.'
            );

            if (typeof Swal !== 'undefined') {
                await Swal.fire({
                    icon: 'success',
                    title: '¡Cuenta creada!',
                    text: 'Tu registro fue exitoso.',
                    timer: 1800,
                    showConfirmButton: false,
                });
            }

            window.location.href = '/';
        } catch (error) {
            if (error.status === 409) {
                mostrarErrorCampo(emailEl, error.message || 'Este correo ya está registrado');
                avisoPendienteVerificacion?.classList.remove('d-none');
                emailEl.focus();
            } else if (error.status === 400 && error.errors) {
                const mapaCampos = {
                    nombre: nombreEl,
                    apellido: apellidoEl,
                    correo: emailEl,
                    telefono: telEl,
                    direccion: direccionEl,
                    contrasena: passEl,
                };
                Object.entries(error.errors).forEach(([campo, msg]) => {
                    if (mapaCampos[campo]) {
                        mostrarErrorCampo(mapaCampos[campo], msg);
                    }
                });
                formRegistro.querySelector('.is-invalid')?.focus();
            } else if (typeof Swal !== 'undefined') {
                Swal.fire({
                    icon: 'error',
                    title: 'No se pudo completar el registro',
                    text: error.message || 'Intenta de nuevo en unos momentos.',
                });
            }
        } finally {
            if (btnSubmit) {
                btnSubmit.disabled = false;
                btnSubmit.textContent = 'Crear Cuenta';
            }
        }
    });
}
