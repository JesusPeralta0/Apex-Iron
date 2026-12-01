/* JS para redirección al catálogo al hacer clic en las tarjetas de categorías del inicio */

const tarjetasCategorias = document.querySelectorAll('.card-category[data-categoria]');

function redirigirACategoria(tarjeta) {
    const categoria = tarjeta.dataset.categoria;
    if (!categoria) return;

    window.location.href = `/catalogo/?categoria=${encodeURIComponent(categoria)}#nuestros-productos`;
}

tarjetasCategorias.forEach(tarjeta => {
    tarjeta.addEventListener('click', () => {
        redirigirACategoria(tarjeta);
    });

    // Accesibilidad: permite activar la tarjeta también con Enter o Barra espaciadora
    tarjeta.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            redirigirACategoria(tarjeta);
        }
    });
});