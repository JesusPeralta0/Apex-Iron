import {
    crearProductoController,
    actualizarProductoController,
    eliminarProductoController,
    obtenerProductosController,
    obtenerCategoriasController,
    subirImagenesController,
    validarProductoJSON,
} from './productoController.js';
import { apiFetch, getAuthToken, resolverUrlImagen } from '/js/api.js';

document.addEventListener('DOMContentLoaded', async () => {
    const token = getAuthToken();
    if (!token) {
        window.location.href = '/auth/login/';
        return;
    }

    try {
        const me = await apiFetch('/auth/me', { handleUnauthorized: true });
        if (!me?.isAdmin) {
            window.location.href = '/';
            return;
        }
    } catch {
        window.location.href = '/auth/login/';
        return;
    }

    const formulario = document.querySelector('#formCrearProducto');

    const subtituloFormulario = document.querySelector('#subtituloFormulario');
    const tabCrear = document.querySelector('#tabCrear');
    const tabModificar = document.querySelector('#tabModificar');
    const seccionBuscador = document.querySelector('#seccionBuscador');
    const buscadorProducto = document.querySelector('#buscadorProducto');
    const btnLimpiarBusqueda = document.querySelector('#btnLimpiarBusqueda');
    const resultadosBuscador = document.querySelector('#resultadosBuscador');
    const avisoSeleccionar = document.querySelector('#avisoSeleccionar');
    const productoSeleccionadoInfo = document.querySelector('#productoSeleccionadoInfo');
    const productoSeleccionadoId = document.querySelector('#productoSeleccionadoId');
    const productoSeleccionadoNombre = document.querySelector('#productoSeleccionadoNombre');
    const btnDeseleccionar = document.querySelector('#btnDeseleccionar');
    const camposProducto = document.querySelector('#camposProducto');
    const inputNombre = document.querySelector('#nombre');
    const selectCategoria = document.querySelector('#categoria');
    const inputMarca = document.querySelector('#marca');
    const inputModelo = document.querySelector('#modelo');
    const inputDescripcion = document.querySelector('#descripcion');
    const inputCaracteristicasTecnicas = document.querySelector('#caracteristicasTecnicas');
    const inputPrecio = document.querySelector('#precio');
    const inputStock = document.querySelector('#stock');
    const labelImagenes = document.querySelector('#labelImagenes');
    const inputImagenes = document.querySelector('#formFileMultiple');
    const contenedorImagenesActuales = document.querySelector('#contenedorImagenesActuales');
    const listaImagenesActuales = document.querySelector('#listaImagenesActuales');
    const btnGuardarProducto = document.querySelector('#btnGuardarProducto');
    const btnEliminarProducto = document.querySelector('#btnEliminarProducto');
    const modalConfirmarEliminar = document.querySelector('#modalConfirmarEliminar');
    const modalEliminarNombre = document.querySelector('#modalEliminarNombre');
    const modalEliminarId = document.querySelector('#modalEliminarId');
    const btnConfirmarEliminar = document.querySelector('#btnConfirmarEliminar');

    if (!formulario) return;

    // restrinjo el selector de archivos para aceptar solo imagenes
    if (inputImagenes) {
        inputImagenes.setAttribute('accept', 'image/*');
    }

    // creo el contenedor de notificaciones flotantes
    const contenedorNotificaciones = document.createElement('div');
    contenedorNotificaciones.className = 'apex-toast-container';
    document.body.appendChild(contenedorNotificaciones);

    let temporizadorAlerta;
    let modoActual = 'crear';
    let idProductoSeleccionado = null;
    let calificacionProductoSeleccionado = null;
    let nombreProductoSeleccionado = '';
    let imagenesActuales = [];
    let productosCache = [];
    let resultadosFiltrados = [];
    let indiceResultadoActivo = -1;

    // escapo caracteres especiales antes de pintar texto dentro de plantillas html
    function escaparHTML(texto) {
        const contenedor = document.createElement('div');
        contenedor.textContent = texto ?? '';
        return contenedor.innerHTML;
    }

    // normalizo texto sin acentos ni mayusculas para que la busqueda sea mas flexible
    function normalizarTexto(texto) {
        return String(texto ?? '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
    }

    // muestro notificaciones de exito o error con los estilos del panel
    function mostrarNotificacion({ tipo, titulo, contenidoHTML, autoCerrar = true }) {
        clearTimeout(temporizadorAlerta);

        const claseTipo = tipo === 'exito' ? 'apex-alert-success' : 'apex-alert-error';
        const icono = tipo === 'exito'
            ? '<i class="fa-solid fa-circle-check apex-alert-icon-success me-2" aria-hidden="true"></i>'
            : '<i class="fa-solid fa-triangle-exclamation text-danger me-2" aria-hidden="true"></i>';
        const claseBootstrap = tipo === 'exito' ? 'alert-success' : 'alert-danger';

        contenedorNotificaciones.innerHTML = `
        <div class="alert ${claseBootstrap} apex-alert ${claseTipo}" role="alert">
            <div class="apex-alert-header">
                <span>${icono}${titulo}</span>
                <button type="button" class="btn-close apex-alert-close" aria-label="Cerrar"></button>
            </div>
            <div class="apex-alert-body">
                ${contenidoHTML}
            </div>
        </div>
    `;

        const btnCerrar = contenedorNotificaciones.querySelector('.apex-alert-close');
        btnCerrar.addEventListener('click', () => {
            clearTimeout(temporizadorAlerta);
            contenedorNotificaciones.innerHTML = '';
        });

        if (autoCerrar) {
            temporizadorAlerta = setTimeout(() => {
                contenedorNotificaciones.innerHTML = '';
            }, 5000);
        }
    }

    // cargo las categorias disponibles desde la API en el select
    async function cargarCategoriasEnSelect() {
        try {
            const categorias = await obtenerCategoriasController();
            selectCategoria.innerHTML = `
            <option selected disabled value="">Selecciona una categoría</option>
            ${categorias.map((cat) => `
                <option value="${cat.idCategoria}">
                    ${escaparHTML(cat.categoria)} - ${escaparHTML(cat.nombre)}
                </option>
            `).join('')}
        `;
        } catch (error) {
            selectCategoria.innerHTML = '<option selected disabled value="">Error al cargar categorías</option>';
            mostrarNotificacion({
                tipo: 'error',
                titulo: 'Error al cargar categorías',
                contenidoHTML: escaparHTML(error.message || 'No se pudieron obtener las categorías del servidor.'),
                autoCerrar: false,
            });
        }
    }

    async function recargarProductosCache() {
        try {
            productosCache = await obtenerProductosController();
        } catch (error) {
            productosCache = [];
            mostrarNotificacion({
                tipo: 'error',
                titulo: 'Error al cargar productos',
                contenidoHTML: escaparHTML(error.message || 'No se pudo consultar el catálogo.'),
                autoCerrar: false,
            });
        }
    }

    // pinto las miniaturas de las imagenes que ya tiene el producto seleccionado
    function renderizarImagenesActuales() {
        if (!contenedorImagenesActuales || !listaImagenesActuales) return;

        if (modoActual !== 'modificar' || !idProductoSeleccionado || imagenesActuales.length === 0) {
            contenedorImagenesActuales.classList.add('d-none');
            listaImagenesActuales.innerHTML = '';
            return;
        }

        contenedorImagenesActuales.classList.remove('d-none');
        listaImagenesActuales.innerHTML = imagenesActuales.map((src, indice) => `
        <div class="admin-image-card">
            <img src="${escaparHTML(resolverUrlImagen(src))}" alt="Imagen actual ${indice + 1}">
            <button type="button" class="admin-image-remove" data-indice="${indice}"
                aria-label="Quitar imagen ${indice + 1}" title="Quitar imagen">
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
        </div>
    `).join('');
    }

    // limpio el estado de seleccion en el modo modificar y bloqueo los campos
    function limpiarSeleccionProducto() {
        idProductoSeleccionado = null;
        calificacionProductoSeleccionado = null;
        nombreProductoSeleccionado = '';
        imagenesActuales = [];
        formulario.reset();

        if (camposProducto) {
            camposProducto.disabled = modoActual === 'modificar';
        }
        if (productoSeleccionadoInfo) {
            productoSeleccionadoInfo.classList.add('d-none');
        }
        if (productoSeleccionadoId) {
            productoSeleccionadoId.textContent = '';
        }
        if (productoSeleccionadoNombre) {
            productoSeleccionadoNombre.textContent = '';
        }
        if (avisoSeleccionar) {
            avisoSeleccionar.classList.toggle('d-none', modoActual !== 'modificar');
        }
        if (btnGuardarProducto) {
            btnGuardarProducto.disabled = modoActual === 'modificar';
        }
        if (btnEliminarProducto) {
            btnEliminarProducto.disabled = true;
        }
        renderizarImagenesActuales();
    }

    // cierro la lista desplegable de resultados de busqueda
    function cerrarDropdownBuscador() {
        if (!resultadosBuscador || !buscadorProducto) return;
        resultadosBuscador.classList.add('d-none');
        buscadorProducto.setAttribute('aria-expanded', 'false');
        indiceResultadoActivo = -1;
    }

    function seleccionarProductoParaEditar(producto) {
        if (!producto) return;

        idProductoSeleccionado = Number(producto.idProducto);
        calificacionProductoSeleccionado = producto.calificacion ?? null;
        nombreProductoSeleccionado = producto.nombre ?? '';
        imagenesActuales = Array.isArray(producto.imagenes) ? [...producto.imagenes] : [];

        if (camposProducto) camposProducto.disabled = false;
        inputNombre.value = producto.nombre ?? '';
        selectCategoria.value = String(producto.categoriaId ?? '');
        inputMarca.value = producto.marca ?? '';
        inputModelo.value = producto.modelo ?? '';
        inputDescripcion.value = producto.descripcion ?? '';
        if (inputCaracteristicasTecnicas) {
            inputCaracteristicasTecnicas.value = producto.caracteristicasTecnicas ?? '';
        }
        inputPrecio.value = producto.precio ?? '';
        if (inputStock) inputStock.value = producto.stock ?? 0;
        if (inputImagenes) inputImagenes.value = '';

        if (productoSeleccionadoId) productoSeleccionadoId.textContent = `#${producto.idProducto}`;
        if (productoSeleccionadoNombre) productoSeleccionadoNombre.textContent = producto.nombre;
        if (productoSeleccionadoInfo) productoSeleccionadoInfo.classList.remove('d-none');
        if (avisoSeleccionar) avisoSeleccionar.classList.add('d-none');
        if (btnGuardarProducto) btnGuardarProducto.disabled = false;
        if (btnEliminarProducto) btnEliminarProducto.disabled = false;

        if (buscadorProducto) {
            buscadorProducto.value = producto.nombre;
            actualizarBotonLimpiarBusqueda();
        }

        renderizarImagenesActuales();
        cerrarDropdownBuscador();
    }

    function buscarProductos(consulta) {
        const lista = productosCache;
        const textoLimpio = normalizarTexto(consulta).trim();

        if (!textoLimpio) {
            return lista;
        }

        const palabras = textoLimpio.split(/\s+/).filter(Boolean);
        return lista.filter((producto) => {
            const textoCompleto = normalizarTexto(
                `${producto.idProducto} ${producto.nombre} ${producto.marca} ${producto.modelo} ${producto.categoriaNombre ?? ''} ${producto.categoriaGrupo ?? ''}`
            );
            return palabras.every((palabra) => textoCompleto.includes(palabra));
        });
    }

    function renderizarResultadosBuscador(consulta = '') {
        if (!resultadosBuscador || !buscadorProducto) return;

        resultadosFiltrados = buscarProductos(consulta);
        indiceResultadoActivo = -1;

        if (resultadosFiltrados.length === 0) {
            resultadosBuscador.innerHTML = `
                <div class="admin-search-empty">
                    No encontré productos que coincidan con "<strong>${escaparHTML(consulta.trim())}</strong>".
                </div>
            `;
            resultadosBuscador.classList.remove('d-none');
            buscadorProducto.setAttribute('aria-expanded', 'true');
            return;
        }

        const etiquetaTotal = consulta.trim()
            ? `${resultadosFiltrados.length} resultado${resultadosFiltrados.length === 1 ? '' : 's'}`
            : `Productos disponibles (${resultadosFiltrados.length})`;

        resultadosBuscador.innerHTML = `
            <div class="admin-search-count">${etiquetaTotal}</div>
            ${resultadosFiltrados.map((producto, indice) => {
                const imagenPrincipal = Array.isArray(producto.imagenes) && producto.imagenes[0]
                    ? `<img class="admin-search-thumb" src="${escaparHTML(resolverUrlImagen(producto.imagenes[0]))}" alt="${escaparHTML(producto.nombre)}">`
                    : '<span class="admin-search-thumb-placeholder"><i class="fa-solid fa-box" aria-hidden="true"></i></span>';
                const categoriaTexto = producto.categoriaNombre || producto.categoriaGrupo || '';
                const precioFormateado = Number(producto.precio || 0).toLocaleString('es-MX');

                return `
                    <button type="button" class="admin-search-item" role="option" data-id="${escaparHTML(producto.idProducto)}" data-indice="${indice}">
                        <span class="admin-search-item-main">
                            ${imagenPrincipal}
                            <span class="admin-search-info">
                                <span class="admin-search-title">${escaparHTML(producto.nombre)}</span>
                                <span class="admin-search-meta">
                                    <span class="apex-id-badge">#${escaparHTML(producto.idProducto)}</span>
                                    <span>${escaparHTML(producto.marca ?? '')}</span>
                                    <span class="admin-search-tag">${escaparHTML(categoriaTexto)}</span>
                                </span>
                            </span>
                        </span>
                        <span class="admin-search-price">$${precioFormateado}</span>
                    </button>
                `;
            }).join('')}
        `;

        resultadosBuscador.classList.remove('d-none');
        buscadorProducto.setAttribute('aria-expanded', 'true');
    }

    // resalto el resultado activo cuando navego con el teclado
    function actualizarResultadoActivo() {
        if (!resultadosBuscador) return;
        const elementos = resultadosBuscador.querySelectorAll('.admin-search-item');
        elementos.forEach((elemento, indice) => {
            const activo = indice === indiceResultadoActivo;
            elemento.classList.toggle('is-active', activo);
            if (activo) {
                elemento.scrollIntoView({ block: 'nearest' });
            }
        });
    }

    // muestro u oculto el boton para limpiar el texto de busqueda
    function actualizarBotonLimpiarBusqueda() {
        if (!btnLimpiarBusqueda || !buscadorProducto) return;
        btnLimpiarBusqueda.classList.toggle('d-none', !buscadorProducto.value.trim());
    }

    // cambio la interfaz entre el modo añadir producto nuevo y el modo modificar existente
    function cambiarModo(nuevoModo) {
        modoActual = nuevoModo;
        const esModificar = modoActual === 'modificar';

        if (tabCrear) {
            tabCrear.classList.toggle('active', !esModificar);
            tabCrear.setAttribute('aria-selected', String(!esModificar));
        }
        if (tabModificar) {
            tabModificar.classList.toggle('active', esModificar);
            tabModificar.setAttribute('aria-selected', String(esModificar));
        }

        if (subtituloFormulario) {
            subtituloFormulario.textContent = esModificar
                ? 'Busca un producto existente para editar sus datos o eliminarlo del catálogo.'
                : 'Añade un producto nuevo al catálogo de Apex-Iron.';
        }

        if (seccionBuscador) {
            seccionBuscador.classList.toggle('d-none', !esModificar);
        }

        if (labelImagenes) {
            labelImagenes.textContent = esModificar
                ? 'Agregar nuevas imágenes (opcional):'
                : 'Ingresar imágenes:';
        }

        if (btnGuardarProducto) {
            btnGuardarProducto.innerHTML = esModificar
                ? '<i class="fa-solid fa-floppy-disk me-2" aria-hidden="true"></i>Guardar cambios'
                : '<i class="fa-solid fa-plus me-2" aria-hidden="true"></i>Añadir producto';
        }

        if (btnEliminarProducto) {
            btnEliminarProducto.classList.toggle('d-none', !esModificar);
        }

        if (buscadorProducto) {
            buscadorProducto.value = '';
            actualizarBotonLimpiarBusqueda();
        }

        cerrarDropdownBuscador();
        limpiarSeleccionProducto();

        if (esModificar && buscadorProducto) {
            buscadorProducto.focus();
        }
    }

    // acorto el placeholder del buscador en celulares para que no se recorte
    function ajustarPlaceholderBuscador() {
        if (!buscadorProducto) return;
        buscadorProducto.placeholder = window.matchMedia('(max-width: 575.98px)').matches
            ? 'Buscar por nombre, marca o ID...'
            : 'Busca por nombre, marca, modelo, categoría o ID...';
    }

    ajustarPlaceholderBuscador();
    window.addEventListener('resize', ajustarPlaceholderBuscador);

    // conecto las pestanas de modo
    tabCrear?.addEventListener('click', () => cambiarModo('crear'));
    tabModificar?.addEventListener('click', () => cambiarModo('modificar'));

    // conecto los eventos de la barra de busqueda
    buscadorProducto?.addEventListener('focus', () => {
        if (modoActual === 'modificar') {
            renderizarResultadosBuscador(buscadorProducto.value);
        }
    });

    buscadorProducto?.addEventListener('input', () => {
        actualizarBotonLimpiarBusqueda();
        renderizarResultadosBuscador(buscadorProducto.value);
    });

    buscadorProducto?.addEventListener('keydown', (event) => {
        if (resultadosBuscador.classList.contains('d-none')) {
            if (event.key === 'ArrowDown') {
                renderizarResultadosBuscador(buscadorProducto.value);
            }
            return;
        }

        if (event.key === 'ArrowDown') {
            event.preventDefault();
            if (resultadosFiltrados.length > 0) {
                indiceResultadoActivo = (indiceResultadoActivo + 1) % resultadosFiltrados.length;
                actualizarResultadoActivo();
            }
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            if (resultadosFiltrados.length > 0) {
                indiceResultadoActivo = indiceResultadoActivo <= 0
                    ? resultadosFiltrados.length - 1
                    : indiceResultadoActivo - 1;
                actualizarResultadoActivo();
            }
        } else if (event.key === 'Enter') {
            event.preventDefault();
            const indiceElegido = indiceResultadoActivo >= 0 ? indiceResultadoActivo : 0;
            if (resultadosFiltrados[indiceElegido]) {
                seleccionarProductoParaEditar(resultadosFiltrados[indiceElegido]);
            }
        } else if (event.key === 'Escape') {
            cerrarDropdownBuscador();
        }
    });

    resultadosBuscador?.addEventListener('click', (event) => {
        const opcion = event.target.closest('.admin-search-item');
        if (!opcion) return;

        const idElegido = Number(opcion.dataset.id);
        const producto = productosCache.find((item) => Number(item.idProducto) === idElegido);
        seleccionarProductoParaEditar(producto);
    });

    btnLimpiarBusqueda?.addEventListener('click', () => {
        buscadorProducto.value = '';
        actualizarBotonLimpiarBusqueda();
        renderizarResultadosBuscador('');
        buscadorProducto.focus();
    });

    btnDeseleccionar?.addEventListener('click', () => {
        limpiarSeleccionProducto();
        if (buscadorProducto) {
            buscadorProducto.value = '';
            actualizarBotonLimpiarBusqueda();
            renderizarResultadosBuscador('');
            buscadorProducto.focus();
        }
    });

    // cierro el buscador cuando hago clic fuera de su contenedor
    document.addEventListener('click', (event) => {
        if (!event.target.closest('.admin-search-wrapper')) {
            cerrarDropdownBuscador();
        }
    });

    // permito quitar imagenes existentes antes de guardar cambios
    listaImagenesActuales?.addEventListener('click', (event) => {
        const botonQuitar = event.target.closest('.admin-image-remove');
        if (!botonQuitar) return;

        const indice = Number(botonQuitar.dataset.indice);
        if (!Number.isNaN(indice)) {
            imagenesActuales.splice(indice, 1);
            renderizarImagenesActuales();
        }
    });

    btnEliminarProducto?.addEventListener('click', () => {
        if (!idProductoSeleccionado || !modalConfirmarEliminar) return;

        const producto = productosCache.find((item) => Number(item.idProducto) === Number(idProductoSeleccionado));
        if (!producto) return;

        if (modalEliminarNombre) modalEliminarNombre.textContent = producto.nombre;
        if (modalEliminarId) modalEliminarId.textContent = `#${producto.idProducto}`;

        if (window.bootstrap?.Modal) {
            const instanciaModal = window.bootstrap.Modal.getOrCreateInstance(modalConfirmarEliminar);
            instanciaModal.show();
        }
    });

    btnConfirmarEliminar?.addEventListener('click', async () => {
        if (!idProductoSeleccionado) return;

        const idAEliminar = idProductoSeleccionado;
        const nombreAEliminar = nombreProductoSeleccionado;

        btnConfirmarEliminar.disabled = true;
        const respuesta = await eliminarProductoController(idAEliminar);
        btnConfirmarEliminar.disabled = false;

        if (window.bootstrap?.Modal && modalConfirmarEliminar) {
            const instanciaModal = window.bootstrap.Modal.getOrCreateInstance(modalConfirmarEliminar);
            instanciaModal.hide();
        }

        if (respuesta.exito) {
            mostrarNotificacion({
                tipo: 'exito',
                titulo: 'Producto eliminado',
                contenidoHTML: `<strong>${escaparHTML(nombreAEliminar)}</strong> (<span class="apex-id-badge">#${escaparHTML(idAEliminar)}</span>) se eliminó del catálogo.`,
                autoCerrar: true,
            });
            await recargarProductosCache();
            if (buscadorProducto) {
                buscadorProducto.value = '';
                actualizarBotonLimpiarBusqueda();
            }
            cerrarDropdownBuscador();
            limpiarSeleccionProducto();
        } else {
            mostrarNotificacion({
                tipo: 'error',
                titulo: 'No se pudo eliminar',
                contenidoHTML: `
                    <ul class="mb-0 ps-3">
                        ${respuesta.errores.map((err) => `<li>${escaparHTML(err)}</li>`).join('')}
                    </ul>
                `,
                autoCerrar: false,
            });
        }
    });

    formulario.addEventListener('submit', async (event) => {
        event.preventDefault();
        event.stopPropagation();

        const esModificar = modoActual === 'modificar';
        if (esModificar && !idProductoSeleccionado) {
            mostrarNotificacion({
                tipo: 'error',
                titulo: 'Ningún producto seleccionado',
                contenidoHTML: 'Busca y selecciona primero un producto existente para poder modificarlo.',
                autoCerrar: false,
            });
            return;
        }

        const archivosNuevos = inputImagenes?.files ? Array.from(inputImagenes.files) : [];
        const imagenesBase = esModificar ? [...imagenesActuales] : [];

        const borrador = {
            nombre: inputNombre.value,
            categoriaId: selectCategoria.value,
            marca: inputMarca.value,
            modelo: inputModelo.value,
            descripcion: inputDescripcion.value,
            caracteristicasTecnicas: inputCaracteristicasTecnicas ? inputCaracteristicasTecnicas.value : null,
            precio: inputPrecio.value,
            stock: inputStock.value,
            imagenes: imagenesBase,
        };

        // Validamos antes de subir archivos para no dejar fotos huerfanas si falta un campo
        const erroresPrevios = validarProductoJSON(borrador, {
            cantidadArchivosNuevos: archivosNuevos.length,
        });

        if (erroresPrevios.length > 0) {
            mostrarNotificacion({
                tipo: 'error',
                titulo: 'Datos incompletos o inválidos',
                contenidoHTML: `
                    <ul class="mb-0 ps-3">
                        ${erroresPrevios.map((err) => `<li>${escaparHTML(err)}</li>`).join('')}
                    </ul>
                `,
                autoCerrar: false,
            });
            return;
        }

        const textoOriginalBtn = btnGuardarProducto.innerHTML;
        btnGuardarProducto.disabled = true;
        btnGuardarProducto.innerHTML = '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Guardando...';

        try {
            const urlsSubidas = archivosNuevos.length > 0
                ? await subirImagenesController(archivosNuevos)
                : [];

            const payloadFinal = {
                ...borrador,
                calificacion: esModificar ? calificacionProductoSeleccionado : null,
                imagenes: [...imagenesBase, ...urlsSubidas],
            };

            const respuesta = esModificar
                ? await actualizarProductoController(idProductoSeleccionado, payloadFinal)
                : await crearProductoController(payloadFinal);

            if (respuesta.exito) {
                const p = respuesta.producto;
                mostrarNotificacion({
                    tipo: 'exito',
                    titulo: esModificar ? 'Producto actualizado' : 'Producto registrado',
                    contenidoHTML: `<strong>${escaparHTML(p.nombre)}</strong> (<span class="apex-id-badge">#${escaparHTML(p.idProducto)}</span>) se guardó correctamente.`,
                    autoCerrar: true,
                });

                await recargarProductosCache();

                if (esModificar) {
                    if (buscadorProducto) {
                        buscadorProducto.value = '';
                        actualizarBotonLimpiarBusqueda();
                    }
                    cerrarDropdownBuscador();
                    limpiarSeleccionProducto();
                } else {
                    formulario.reset();
                }
            } else {
                mostrarNotificacion({
                    tipo: 'error',
                    titulo: 'No se pudo guardar',
                    contenidoHTML: `
                        <ul class="mb-0 ps-3">
                            ${respuesta.errores.map((err) => `<li>${escaparHTML(err)}</li>`).join('')}
                        </ul>
                    `,
                    autoCerrar: false,
                });
            }
        } catch (error) {
            console.error('Error en el formulario:', error);
            mostrarNotificacion({
                tipo: 'error',
                titulo: 'Error al subir imágenes o guardar',
                contenidoHTML: escaparHTML(error.message || 'No se pudo completar la operación.'),
                autoCerrar: false,
            });
        } finally {
            btnGuardarProducto.disabled = esModificar && !idProductoSeleccionado;
            btnGuardarProducto.innerHTML = textoOriginalBtn;
        }
    });

    // Carga inicial de categorias y productos desde la API
    await Promise.all([cargarCategoriasEnSelect(), recargarProductosCache()]);
});
