import { Swal } from '/js/vendor.js';
import {
    apiFetch,
    getAuthToken,
    getStoredUser,
    isAuthenticated,
    resolverUrlImagen,
} from '/js/api.js';
import { habilitarSwipeGalerias } from '../../utils/galeriaSwipe.js';
import { renderizarCalificacionHTML } from '../../utils/calificacion.js';

const params = new URLSearchParams(window.location.search);
const ID = params.get('id');
const esIdNumerico = Boolean(ID && /^\d+$/.test(ID.trim()));

const ETIQUETAS_ESTRELLAS = {
    1: '1 de 5 · Muy malo',
    2: '2 de 5 · Regular',
    3: '3 de 5 · Bueno',
    4: '4 de 5 · Muy bueno',
    5: '5 de 5 · Excelente',
};

let productoActual = null;
let idProductoApi = null;

function escaparHTML(texto) {
    const div = document.createElement('div');
    div.textContent = texto ?? '';
    return div.innerHTML;
}

function obtenerIniciales(nombre = '') {
    const partes = String(nombre).trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) return 'AI';
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
}

function formatearFecha(iso) {
    if (!iso) return '';
    const fecha = new Date(iso);
    if (Number.isNaN(fecha.getTime())) return String(iso);
    return fecha.toLocaleDateString('es-MX', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function renderEstrellasFijas(valor) {
    const puntuacion = Math.min(5, Math.max(1, Math.round(Number(valor) || 0)));
    return Array.from({ length: 5 }, (_, i) => {
        const clase = i < puntuacion ? 'fa-solid fa-star' : 'fa-regular fa-star';
        return `<i class="${clase}" aria-hidden="true"></i>`;
    }).join('');
}

function actualizarCalificacionVisual(calificacion) {
    const htmlCalificacion = renderizarCalificacionHTML(calificacion);

    const calificacionEl = document.getElementById('p-calificacion');
    if (calificacionEl) {
        calificacionEl.innerHTML = htmlCalificacion;
        calificacionEl.classList.toggle('d-none', !htmlCalificacion);
    }

    const promedioEl = document.getElementById('resenas-promedio');
    if (promedioEl) {
        promedioEl.innerHTML = htmlCalificacion;
    }
}

function activarTabProducto(nombreTab = 'descripcion') {
    const tabDescripcion = document.getElementById('tab-descripcion');
    const tabCaracteristicas = document.getElementById('tab-caracteristicas');
    const panelDescripcion = document.getElementById('panel-descripcion');
    const panelCaracteristicas = document.getElementById('panel-caracteristicas');

    if (!tabDescripcion || !tabCaracteristicas || !panelDescripcion || !panelCaracteristicas) return;

    const esCaracteristicas = nombreTab === 'caracteristicas';

    tabDescripcion.classList.toggle('active', !esCaracteristicas);
    tabDescripcion.setAttribute('aria-selected', String(!esCaracteristicas));
    tabDescripcion.tabIndex = esCaracteristicas ? -1 : 0;

    tabCaracteristicas.classList.toggle('active', esCaracteristicas);
    tabCaracteristicas.setAttribute('aria-selected', String(esCaracteristicas));
    tabCaracteristicas.tabIndex = esCaracteristicas ? 0 : -1;

    panelDescripcion.classList.toggle('d-none', esCaracteristicas);
    panelDescripcion.hidden = esCaracteristicas;

    panelCaracteristicas.classList.toggle('d-none', !esCaracteristicas);
    panelCaracteristicas.hidden = !esCaracteristicas;
}

function inicializarTabsProducto() {
    const tablist = document.querySelector('.producto-tabs');
    if (!tablist || tablist.dataset.tabsBound === 'true') return;

    tablist.dataset.tabsBound = 'true';
    const tabs = Array.from(tablist.querySelectorAll('.producto-tab'));

    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => {
            activarTabProducto(tab.dataset.tab);
        });

        tab.addEventListener('keydown', (event) => {
            let nextIndex = null;
            if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
            else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
            else if (event.key === 'Home') nextIndex = 0;
            else if (event.key === 'End') nextIndex = tabs.length - 1;

            if (nextIndex !== null) {
                event.preventDefault();
                const destino = tabs[nextIndex];
                activarTabProducto(destino.dataset.tab);
                destino.focus();
            }
        });
    });
}

function renderCaracteristicasTecnicas(caracteristicas) {
    const contenedor = document.getElementById('p-caracteristicas-tecnicas');
    if (!contenedor) return;

    const textoLimpio = typeof caracteristicas === 'string'
        ? caracteristicas.replace(/\r\n/g, '\n').trim()
        : '';

    if (!textoLimpio) {
        contenedor.innerHTML = `
            <div class="producto-specs-empty">
                <i class="fa-solid fa-circle-info me-2" aria-hidden="true"></i>
                <span>Este producto aún no cuenta con características técnicas registradas.</span>
            </div>
        `;
        return;
    }

    const lineas = textoLimpio.split('\n');
    let anteriorVacia = false;
    const partes = [];

    for (const linea of lineas) {
        const recortada = linea.trim();
        if (!recortada) {
            if (!anteriorVacia && partes.length > 0) {
                partes.push('<div class="producto-spec-spacer" aria-hidden="true"></div>');
                anteriorVacia = true;
            }
            continue;
        }

        anteriorVacia = false;
        const matchClaveValor = recortada.match(/^(?:[-•*]\s+)?([^:]{1,48}):\s+(.+)$/);
        if (matchClaveValor && !/^https?$/i.test(matchClaveValor[1].trim())) {
            partes.push(`
                <div class="producto-spec-row">
                    <span class="producto-spec-key">${escaparHTML(matchClaveValor[1].trim())}:</span>
                    <span class="producto-spec-value">${escaparHTML(matchClaveValor[2].trim())}</span>
                </div>
            `);
        } else {
            partes.push(`<div class="producto-spec-line">${escaparHTML(linea.trimEnd())}</div>`);
        }
    }

    contenedor.innerHTML = `<div class="producto-specs-list">${partes.join('')}</div>`;
}

function renderProducto(producto) {
    if (!producto) {
        document.getElementById('producto').innerHTML = `
        <div class="container text-center py-5">
            <h1 class="text-apex-secondary mb-3">Producto no encontrado</h1>
            <a href="./../" class="btn btn-apex-primary">Volver al catálogo</a>
        </div>`;
        return;
    }

    productoActual = producto;
    const rawId = producto.idProducto ?? producto.id;
    idProductoApi = /^\d+$/.test(String(rawId ?? '')) ? Number(rawId) : null;

    const descripcion = producto.descripcion ?? '';
    const imagenesBrutas = Array.isArray(producto.imagenes) && producto.imagenes.length > 0
        ? producto.imagenes
        : ['/res/logos/apex-simple.png'];
    const imagenes = imagenesBrutas.map((src) => resolverUrlImagen(src));

    document.title = `${producto.nombre} | Apex-Iron`;

    document.getElementById('p-nombre').textContent = producto.nombre;
    document.getElementById('p-precio').textContent =
        `Adquiere este producto por $${Number(producto.precio).toLocaleString('es-MX')} MXN`;
    document.getElementById('p-marca').textContent = `MARCA: ${producto.marca ?? ''}`;
    actualizarCalificacionVisual(producto.calificacion);
    document.getElementById('p-modelo').textContent = `MODELO: ${producto.modelo ?? ''}`;
    document.getElementById('p-descripcion').textContent = descripcion;
    renderCaracteristicasTecnicas(producto.caracteristicasTecnicas);
    inicializarTabsProducto();
    activarTabProducto('descripcion');

    // Indicadores dinámicos de la galería
    const indicadoresEl = document.getElementById('p-indicadores');
    if (indicadoresEl) {
        indicadoresEl.innerHTML = imagenes.length > 1
            ? imagenes.map((_, i) => `
                <button type="button" data-bs-target="#galeria-producto" data-bs-slide-to="${i}"
                    class="bg-apex-primary ${i === 0 ? 'active' : ''}" ${i === 0 ? 'aria-current="true"' : ''}
                    aria-label="Imagen ${i + 1}"></button>`).join('')
            : '';
    }

    // Galería: slides
    document.getElementById('p-galeria').innerHTML = imagenes.map((src, i) => `
    <div class="carousel-item h-100 ${i === 0 ? 'active' : ''}">
      <img class="rounded img-fluid h-100 mx-auto d-block" src="${escaparHTML(src)}" alt="${escaparHTML(producto.nombre)} ${i + 1}" loading="lazy" draggable="false">
    </div>`).join('');

    habilitarSwipeGalerias(document.getElementById('producto'));

    // Botón comprar (deshabilita si viene stock === 0 desde el backend)
    const btnComprar = document.getElementById('btn-comprar');
    if (btnComprar && typeof producto.stock === 'number' && producto.stock <= 0) {
        btnComprar.textContent = 'Agotado';
        btnComprar.classList.add('disabled');
        btnComprar.setAttribute('aria-disabled', 'true');
    }

    inicializarSeccionResenas();
}

// =========================================================
// OPINIONES Y RESEÑAS (/api/productos/{idProducto}/resenas)
// =========================================================

function renderPanelFormularioResena() {
    const panelEl = document.getElementById('resena-panel-auth');
    if (!panelEl) return;

    if (!isAuthenticated()) {
        panelEl.innerHTML = `
            <h3 class="resena-form-title mb-2">
                <i class="fa-solid fa-lock me-2 resenas-accent-icon" aria-hidden="true"></i>
                Comparte tu opinión
            </h3>
            <p class="resena-auth-cta mb-4">
                Inicia sesión o crea tu cuenta en <strong>Apex-Iron</strong> para calificar este producto y ayudar a otros compradores.
            </p>
            <div class="resena-auth-cta-actions d-flex flex-wrap gap-2">
                <a href="/auth/login/" class="btn-apex-primary text-decoration-none text-center flex-grow-1">
                    Iniciar Sesión
                </a>
                <a href="/auth/registro/" class="btn-apex-secondary text-decoration-none text-center flex-grow-1">
                    Crear Cuenta
                </a>
            </div>
        `;
        return;
    }

    panelEl.innerHTML = `
        <h3 class="resena-form-title mb-3">Escribe tu opinión</h3>
        <form id="formResena" novalidate>
            <div class="mb-3">
                <label class="form-label d-block mb-1">Tu calificación</label>
                <div class="d-flex align-items-center flex-wrap gap-2">
                    <div id="resenaStarPicker" class="resena-star-picker" role="radiogroup" aria-label="Selecciona una calificación de 1 a 5 estrellas">
                        ${[1, 2, 3, 4, 5].map((n) => `
                            <button type="button" class="resena-star-btn" data-valor="${n}"
                                role="radio" aria-checked="false" aria-label="${n} estrella${n > 1 ? 's' : ''}">
                                <i class="fa-solid fa-star" aria-hidden="true"></i>
                            </button>
                        `).join('')}
                    </div>
                    <span id="resenaRatingLabel" class="resena-rating-label">Selecciona de 1 a 5 estrellas</span>
                </div>
            </div>

            <div class="mb-3">
                <div class="d-flex justify-content-between align-items-baseline mb-1">
                    <label for="resenaComentario" class="form-label mb-0">Comentario</label>
                    <span id="resenaCharCount" class="resena-char-count">0 / 1000</span>
                </div>
                <textarea
                    id="resenaComentario"
                    class="form-control"
                    rows="4"
                    minlength="3"
                    maxlength="1000"
                    placeholder="Cuéntanos qué te pareció el rendimiento, calidad o compatibilidad..."
                    required></textarea>
            </div>

            <small id="resenaError" class="text-danger d-none d-block mb-3"></small>

            <button type="submit" id="btnPublicarResena" class="btn-apex-primary resena-submit-btn w-100">
                Publicar opinión
            </button>
        </form>
    `;

    enlazarEventosFormularioResena();
}

function enlazarEventosFormularioResena() {
    const form = document.getElementById('formResena');
    const picker = document.getElementById('resenaStarPicker');
    const ratingLabel = document.getElementById('resenaRatingLabel');
    const comentarioEl = document.getElementById('resenaComentario');
    const charCountEl = document.getElementById('resenaCharCount');
    const errorEl = document.getElementById('resenaError');
    const btnPublicar = document.getElementById('btnPublicarResena');

    if (!form || !picker) return;

    const botones = Array.from(picker.querySelectorAll('.resena-star-btn'));
    let calificacionElegida = 0;

    function pintarEstrellas(hasta, claseHover = false) {
        botones.forEach((btn) => {
            const v = Number(btn.dataset.valor);
            if (claseHover) {
                btn.classList.toggle('is-hovered', v <= hasta);
            } else {
                btn.classList.toggle('is-active', v <= hasta);
                btn.setAttribute('aria-checked', String(v === hasta));
            }
        });
    }

    function mostrarError(mensaje = '') {
        errorEl.textContent = mensaje;
        errorEl.classList.toggle('d-none', !mensaje);
    }

    botones.forEach((btn) => {
        const valor = Number(btn.dataset.valor);

        btn.addEventListener('mouseenter', () => {
            pintarEstrellas(valor, true);
            ratingLabel.textContent = ETIQUETAS_ESTRELLAS[valor];
        });

        btn.addEventListener('click', () => {
            calificacionElegida = valor;
            pintarEstrellas(calificacionElegida, false);
            ratingLabel.textContent = ETIQUETAS_ESTRELLAS[calificacionElegida];
            mostrarError('');
        });
    });

    picker.addEventListener('mouseleave', () => {
        pintarEstrellas(0, true);
        ratingLabel.textContent = calificacionElegida
            ? ETIQUETAS_ESTRELLAS[calificacionElegida]
            : 'Selecciona de 1 a 5 estrellas';
    });

    comentarioEl?.addEventListener('input', () => {
        const largo = comentarioEl.value.length;
        charCountEl.textContent = `${largo} / 1000`;
        mostrarError('');
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        mostrarError('');

        const comentario = comentarioEl.value.trim();

        if (calificacionElegida < 1 || calificacionElegida > 5) {
            mostrarError('Por favor selecciona una calificación de 1 a 5 estrellas.');
            return;
        }

        if (comentario.length < 3 || comentario.length > 1000) {
            mostrarError('Tu comentario debe tener entre 3 y 1000 caracteres.');
            comentarioEl.focus();
            return;
        }

        // Si el catálogo aún corre en modo localStorage (ID texto) o sin JWT del backend
        if (!idProductoApi || !getAuthToken()) {
            Swal.fire({
                icon: 'info',
                title: 'Disponible con sesión del servidor',
                text: 'Para guardar opiniones en la base de datos necesitas iniciar sesión con el backend activo y consultar un producto desde la API.',
                background: '#0d1333',
                color: '#ffffff',
                confirmButtonColor: '#2515cc',
            });
            return;
        }

        btnPublicar.disabled = true;
        btnPublicar.innerHTML = `<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Publicando...`;

        try {
            await apiFetch(`/productos/${idProductoApi}/resenas`, {
                method: 'POST',
                body: {
                    calificacion: calificacionElegida,
                    comentario,
                },
            });

            calificacionElegida = 0;
            pintarEstrellas(0, false);
            ratingLabel.textContent = 'Selecciona de 1 a 5 estrellas';
            comentarioEl.value = '';
            charCountEl.textContent = '0 / 1000';

            Swal.fire({
                toast: true,
                position: 'bottom',
                icon: 'success',
                title: '¡Gracias por compartir tu opinión!',
                showConfirmButton: false,
                timer: 2200,
                background: '#0d1333',
                color: '#ffffff',
            });

            await cargarResenasYActualizarPromedio();
        } catch (error) {
            const msgCampo = error?.errors?.comentario || error?.errors?.calificacion;
            mostrarError(msgCampo || error?.message || 'No se pudo publicar tu opinión.');
        } finally {
            btnPublicar.disabled = false;
            btnPublicar.textContent = 'Publicar opinión';
        }
    });
}

function renderListaResenas(resenas) {
    const listaEl = document.getElementById('lista-resenas');
    const contadorEl = document.getElementById('resenas-contador');
    if (!listaEl) return;

    const total = Array.isArray(resenas) ? resenas.length : 0;
    if (contadorEl) {
        contadorEl.textContent = total === 0
            ? 'Aún no hay opiniones registradas para este producto'
            : `${total} ${total === 1 ? 'opinión verificada' : 'opiniones verificadas'} de clientes de Apex-Iron`;
    }

    if (total === 0) {
        listaEl.innerHTML = `
            <div class="resenas-estado text-center">
                <i class="fa-regular fa-comments fs-3 d-block mb-2 resenas-accent-icon" aria-hidden="true"></i>
                <p class="mb-0">Aún no hay opiniones para este producto. ¡Sé el primero en compartir tu experiencia!</p>
            </div>
        `;
        return;
    }

    const usuario = getStoredUser();
    const tieneToken = Boolean(getAuthToken());

    listaEl.innerHTML = resenas.map((r) => {
        const esAutor = Boolean(usuario?.id && Number(usuario.id) === Number(r.usuarioId));
        const esAdmin = Boolean(usuario?.isAdmin === true);
        const puedeEliminar = tieneToken && (esAutor || esAdmin);

        return `
            <article class="resena-card" data-resena-id="${escaparHTML(r.idResena)}">
                <div class="d-flex align-items-start justify-content-between gap-3 mb-2">
                    <div class="d-flex align-items-center gap-3 min-w-0">
                        <div class="resena-avatar" aria-hidden="true">${escaparHTML(obtenerIniciales(r.nombreUsuario))}</div>
                        <div class="min-w-0">
                            <div class="resena-autor text-truncate">${escaparHTML(r.nombreUsuario || 'Usuario Apex-Iron')}</div>
                            <div class="d-flex align-items-center flex-wrap gap-2 mt-1">
                                <span class="resena-estrellas" aria-label="Calificación: ${escaparHTML(r.calificacion)} de 5">
                                    ${renderEstrellasFijas(r.calificacion)}
                                </span>
                                <span class="resena-fecha">${escaparHTML(formatearFecha(r.fechaCreacion))}</span>
                            </div>
                        </div>
                    </div>
                    ${puedeEliminar ? `
                        <button type="button" class="btn-eliminar-resena" data-id="${escaparHTML(r.idResena)}" title="Eliminar opinión">
                            <i class="fa-solid fa-trash-can me-1" aria-hidden="true"></i>Eliminar
                        </button>
                    ` : ''}
                </div>
                <p class="resena-texto mb-0 mt-2">${escaparHTML(r.comentario)}</p>
            </article>
        `;
    }).join('');
}

async function cargarResenasYActualizarPromedio() {
    if (!idProductoApi) {
        renderListaResenas([]);
        return;
    }

    try {
        const resenas = await apiFetch(`/productos/${idProductoApi}/resenas`, { auth: false });
        renderListaResenas(Array.isArray(resenas) ? resenas : []);

        // Actualiza el promedio en pantalla (calculado por el backend)
        try {
            const productoActualizado = await apiFetch(`/productos/${idProductoApi}`, { auth: false });
            if (productoActualizado) {
                productoActual.calificacion = productoActualizado.calificacion;
                actualizarCalificacionVisual(productoActual.calificacion);
            }
        } catch {
            // Si no se pudo refrescar el producto, conserva la calificación actual
        }
    } catch {
        // Si el backend no está activo en local, muestra estado limpio sin romper la vista
        renderListaResenas([]);
    }
}

function inicializarSeccionResenas() {
    renderPanelFormularioResena();
    cargarResenasYActualizarPromedio();

    const listaEl = document.getElementById('lista-resenas');
    if (listaEl && !listaEl.dataset.boundDelete) {
        listaEl.dataset.boundDelete = 'true';
        listaEl.addEventListener('click', async (e) => {
            const btnEliminar = e.target.closest('.btn-eliminar-resena');
            if (!btnEliminar || !idProductoApi) return;

            const idResena = btnEliminar.dataset.id;
            const confirmacion = await Swal.fire({
                icon: 'warning',
                title: '¿Eliminar opinión?',
                text: 'Esta acción no se puede deshacer y recalculará la calificación del producto.',
                showCancelButton: true,
                confirmButtonText: 'Sí, eliminar',
                cancelButtonText: 'Cancelar',
                confirmButtonColor: '#dc3545',
                cancelButtonColor: '#495057',
                background: '#0d1333',
                color: '#ffffff',
            });

            if (!confirmacion.isConfirmed) return;

            try {
                await apiFetch(`/productos/${idProductoApi}/resenas/${idResena}`, {
                    method: 'DELETE',
                });

                Swal.fire({
                    toast: true,
                    position: 'bottom',
                    icon: 'success',
                    title: 'Opinión eliminada',
                    showConfirmButton: false,
                    timer: 1800,
                    background: '#0d1333',
                    color: '#ffffff',
                });

                await cargarResenasYActualizarPromedio();
            } catch (error) {
                Swal.fire({
                    icon: 'error',
                    title: 'No se pudo eliminar',
                    text: error?.message || 'Ocurrió un error al eliminar la opinión.',
                    background: '#0d1333',
                    color: '#ffffff',
                    confirmButtonColor: '#2515cc',
                });
            }
        });
    }
}

// =========================================================
// CARGA INICIAL DEL PRODUCTO DESDE LA API
// =========================================================

async function cargarProducto() {
    if (!esIdNumerico) {
        renderProducto(null);
        return;
    }

    try {
        const encontrado = await apiFetch(`/productos/${ID.trim()}`, { auth: false });
        renderProducto(encontrado);
    } catch {
        renderProducto(null);
    }
}

cargarProducto();

document.getElementById('btn-comprar')?.addEventListener('click', (e) => {
    e.preventDefault();
    if (!productoActual) return;
    if (typeof productoActual.stock === 'number' && productoActual.stock <= 0) return;

    if (typeof window.agregarAlCarrito === 'function') {
        window.agregarAlCarrito({
            id: Number(productoActual.idProducto),
            nombre: productoActual.nombre,
            precio: Number(productoActual.precio),
            stock: Number(productoActual.stock),
            imagen: resolverUrlImagen(productoActual.imagenes?.[0]),
        });
    }
});
