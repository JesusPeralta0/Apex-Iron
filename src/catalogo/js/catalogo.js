import { apiFetch, resolverUrlImagen } from '/js/api.js';
import { filtrarProductos } from './categorias.js';
import { habilitarSwipeGalerias } from '../utils/galeriaSwipe.js';
import { renderizarCalificacionHTML } from '../utils/calificacion.js';

const CATEGORIAS_SELECCIONABLES = document.querySelectorAll('.categoria');
const indicador = document.querySelector('.indicador');
let categoriaSeleccionada = document.querySelector('.categoria.activa');
let productosCargados = [];

function escaparHTML(texto) {
    const div = document.createElement('div');
    div.textContent = texto ?? '';
    return div.innerHTML;
}

function obtenerSlugCategoria(categoriaGrupo = '') {
    const clave = String(categoriaGrupo)
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

    const mapa = {
        'componentes de alto rendimiento': 'componentes-alto-rendimiento',
        'laptops y equipos armados': 'laptops-equipos-armados',
        'perifericos y accesorios': 'perifericos-accesorios'
    };

    return mapa[clave] || '';
}

// Leer la categoría enviada por parámetro en la URL (ej. /catalogo/?categoria=laptops-equipos-armados)
const params = new URLSearchParams(window.location.search);
const categoriaParam = params.get('categoria');

if (categoriaParam) {
    const categoriaDesdeUrl = Array.from(CATEGORIAS_SELECCIONABLES).find(
        categoria => categoria.dataset.categoria === categoriaParam
    );

    if (categoriaDesdeUrl && categoriaDesdeUrl !== categoriaSeleccionada) {
        categoriaSeleccionada?.classList.remove('activa');
        categoriaDesdeUrl.classList.add('activa');
        categoriaSeleccionada = categoriaDesdeUrl;
    }
}

function moverIndicador(elemento) {
    if (!elemento || !indicador) return;
    indicador.style.left = `${elemento.offsetLeft}px`;
    indicador.style.width = `${elemento.offsetWidth}px`;
    indicador.style.height = `${elemento.offsetHeight}px`;
    indicador.style.top = `${elemento.offsetTop}px`;
}

moverIndicador(categoriaSeleccionada);

// Recalcular posición del indicador cuando terminen de cargar fuentes y recursos
window.addEventListener('load', () => {
    moverIndicador(categoriaSeleccionada);
});

document.fonts?.ready.then(() => {
    moverIndicador(categoriaSeleccionada);
});

window.addEventListener('resize', () => {
    moverIndicador(categoriaSeleccionada);
});

CATEGORIAS_SELECCIONABLES.forEach(categoria =>
    categoria.addEventListener('click', () => {
        if (categoriaSeleccionada === categoria) return;
        categoriaSeleccionada.classList.remove('activa');
        categoria.classList.add('activa');
        moverIndicador(categoria);
        categoriaSeleccionada = categoria;

        // Mantener sincronizada la URL con la categoría activa sin recargar la página
        const nuevaUrl = new URL(window.location.href);
        nuevaUrl.searchParams.set('categoria', categoria.dataset.categoria);
        window.history.replaceState(null, '', nuevaUrl);
    })
);

async function inyectarProductos() {
    const ESPACIO_PRODUCTOS = document.getElementById('productos');
    if (!ESPACIO_PRODUCTOS) return;
    ESPACIO_PRODUCTOS.innerHTML = `
        <div class="col-12 text-center py-5 text-apex-secondary">
            <span class="spinner-border spinner-border-sm me-2"
                  role="status"
                  aria-hidden="true"></span>
            Cargando catálogo...
        </div>
       `;


try {
    const data = await apiFetch('/productos', { auth: false });
    productosCargados = Array.isArray(data) ? data : [];
} catch (error) {
    console.error('Error al cargar productos:', error);
    ESPACIO_PRODUCTOS.innerHTML = `
        <div class="col-12 text-center py-5">
            No se pudo cargar el catálogo.
        </div>
    `;
    return;
}
    if (productosCargados.length === 0) {
        ESPACIO_PRODUCTOS.innerHTML = `
            <div class="col-12 text-center py-5 text-apex-secondary">
                <p class="mb-0">Aún no hay productos disponibles.</p>
            </div>
        `;
       return;
    }
    let htmlProductos = '';

    for (const PRODUCTO of productosCargados) {
        const id = PRODUCTO.idProducto;
        const imagenesBrutas =
            Array.isArray(PRODUCTO.imagenes) && PRODUCTO.imagenes.length > 0
                ? PRODUCTO.imagenes
                : ['/res/logos/apex-simple.png'];

        const imagenes =
            imagenesBrutas.map(src => resolverUrlImagen(src));

        const agotado = Number(PRODUCTO.stock) <= 0;
        const nombreSeguro = escaparHTML(PRODUCTO.nombre);

        let tarjetaProducto =
            `
        <div class="producto-card col-12 col-md-6 col-lg-4" data-categoria="${obtenerSlugCategoria(PRODUCTO.categoriaGrupo)}">
            <div class="card h-100 p-2 border-0">
                <div class="card-img d-flex ratio ratio-4x3">

                    <div id="galeria-${id}" class="carousel slide galeria" data-bs-interval="false" data-bs-touch="false">
                        <!-- Puntitos -->
                        <div class="carousel-indicators">
                            ${imagenes.length > 1 ? imagenes.map((_, i) => `
                            <button type="button" data-bs-target="#galeria-${id}" data-bs-slide-to="${i}"
                                class="bg-apex-primary ${i === 0 ? "active" : ""}" ${i === 0 ? 'aria-current="true"' : ""}
                                aria-label="Imagen ${i + 1}"></button>`).join('') : ''}
                        </div>

                        <!-- Imágenes -->
                        <div class="carousel-inner h-100">
                        ${imagenes.map((src, i) => `
                            <div class="carousel-item h-100 ${i === 0 ? "active" : ""}">
                            <img class="rounded img-fluid mx-auto d-block" src="${escaparHTML(src)}" alt="${nombreSeguro} ${i + 1}" loading="lazy" draggable="false">
                            </div>`).join('')}
                        </div>
                    </div>

                </div>
                
                               <!-- Texto -->
                <div class="card-body rounded-bottom-3 vidrio rounded-3 p-3 d-flex flex-column">
                    <h3 class="card-title text-apex-secondary h5 text-center align-content-end titulo-2l">${nombreSeguro}</h3>
                    <h4 class="card-subtitle text-apex-accent h6 text-center text-muted">${escaparHTML(PRODUCTO.marca ?? '')}</h4>
                    <div class="card-rating-bar d-flex justify-content-center">
                        ${renderizarCalificacionHTML(PRODUCTO.calificacion)}
                    </div>
                    <p class="card-text text-apex-secondary descripcion-3l">${escaparHTML(PRODUCTO.descripcion)}</p>
                    <p class="text-apex-secondary fw-bold text-center mb-3">$${Number(PRODUCTO.precio).toLocaleString('es-MX')} MXN</p>

                    <div class="card-btns mt-auto d-flex flex-column gap-2 align-items-center justify-content-center w-100">
                        <a href="/catalogo/producto/?id=${id}" class="btn-apex-secondary text-apex-secondary text-decoration-none text-center w-75">Más información</a>
                        <a href="#"
                           class="btn-apex-primary text-decoration-none text-center w-75 btn-comprar ${agotado ? 'disabled' : ''}"
                           data-id="${id}"
                           ${agotado ? 'aria-disabled="true"' : ''}>
                           ${agotado ? 'Agotado' : 'Comprar'}
                        </a>
                    </div>
                </div>
            </div>
        </div>
        `
        htmlProductos += tarjetaProducto;
    }
    ESPACIO_PRODUCTOS.innerHTML = htmlProductos;
    habilitarSwipeGalerias(ESPACIO_PRODUCTOS);
    if (categoriaSeleccionada) {
        filtrarProductos(categoriaSeleccionada.dataset.categoria);
    }
}

inyectarProductos();

// Conectar botones "Comprar" del catálogo con el carrito global del navbar
document.getElementById('productos')?.addEventListener('click', (e) => {
    const botonComprar = e.target.closest('.btn-comprar');

    if (!botonComprar || botonComprar.classList.contains('disabled')) return;

    e.preventDefault();

    const idProducto = Number(botonComprar.getAttribute('data-id'));

    const productoEncontrado = productosCargados.find(
        p => Number(p.idProducto) === idProducto
    );

    if (!productoEncontrado || Number(productoEncontrado.stock) <= 0) return;

    if (typeof window.agregarAlCarrito === 'function') {
        window.agregarAlCarrito({
            id: Number(productoEncontrado.idProducto),
            nombre: productoEncontrado.nombre,
            precio: Number(productoEncontrado.precio),
            stock: Number(productoEncontrado.stock),
            imagen: resolverUrlImagen(
                productoEncontrado.imagenes?.[0] || '/res/logos/apex-simple.png'
            )
        });
    }
});