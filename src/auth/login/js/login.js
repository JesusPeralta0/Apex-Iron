import { apiFetch } from '/js/api.js';

const formLogin = document.getElementById('formLogin');
const emailInput = document.getElementById('email');
const passInput = document.getElementById('pass');
const loginErrorGlobal = document.getElementById('e-login');
const btnSubmit = formLogin?.querySelector('button[type="submit"]');

function setErrorGeneral(mensaje = '') {
    if (!loginErrorGlobal) return;
    loginErrorGlobal.textContent = mensaje;
    loginErrorGlobal.classList.toggle('d-none', !mensaje);
}

function validarCampoLogin(input) {
    const feedbackEl = document.getElementById(`err-${input.id}`);
    const valor = input.value.trim();
    let mensaje = '';

    if (input.required && valor === '') {
        mensaje = input.id === 'email'
            ? 'Ingresa tu correo electrónico.'
            : 'Ingresa tu contraseña.';
    } else if (input.type === 'email') {
        const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);
        if (!emailValido) {
            mensaje = 'El formato del correo no es válido.';
        }
    }

    input.classList.toggle('is-invalid', Boolean(mensaje));
    if (feedbackEl) {
        feedbackEl.textContent = mensaje;
    }

    return !mensaje;
}

if (formLogin && emailInput && passInput) {
    [emailInput, passInput].forEach((input) => {
        input.addEventListener('blur', () => {
            input.dataset.touched = 'true';
            validarCampoLogin(input);
        });

        input.addEventListener('input', () => {
            setErrorGeneral('');
            if (input.dataset.touched === 'true') {
                validarCampoLogin(input);
            }
        });
    });

    formLogin.addEventListener('submit', async (e) => {
        e.preventDefault();
        setErrorGeneral('');

        emailInput.dataset.touched = 'true';
        passInput.dataset.touched = 'true';
        const emailOk = validarCampoLogin(emailInput);
        const passOk = validarCampoLogin(passInput);

        if (!emailOk || !passOk) {
            const primeroInvalido = formLogin.querySelector('.is-invalid');
            if (primeroInvalido) primeroInvalido.focus();
            return;
        }

        if (btnSubmit) {
            btnSubmit.disabled = true;
            btnSubmit.textContent = 'Ingresando...';
        }

        try {
            const data = await apiFetch('/auth/login', {
                method: 'POST',
                auth: false,
                body: {
                    correo: emailInput.value.trim(),
                    contrasena: passInput.value,
                },
            });

            localStorage.setItem('apex_token', data.token);
            localStorage.setItem('apex_user', JSON.stringify(data.usuario));
            sessionStorage.setItem(
                'mensajeSesion',
                '¡Inicio de sesión exitoso! Bienvenido a Apex Iron.'
            );

            window.location.href = '/';
        } catch (error) {
            if (error.status === 401) {
                setErrorGeneral('Correo o contraseña incorrectos');
            } else if (error.status === 400 && error.errors) {
                const primerMensaje = Object.values(error.errors)[0];
                setErrorGeneral(primerMensaje || error.message);
            } else {
                setErrorGeneral(error.message || 'No fue posible iniciar sesión. Intenta más tarde.');
            }
        } finally {
            if (btnSubmit) {
                btnSubmit.disabled = false;
                btnSubmit.textContent = 'Entrar';
            }
        }
    });
}
