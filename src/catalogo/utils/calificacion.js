/**
 * Genera el HTML de calificación para cada producto:
 * - Si tiene calificación numérica (1 a 5): muestra estrellas con efecto magnificado al pasar el cursor.
 * - Si es un producto nuevo (calificación "Nuevo" o sin puntuación numérica): muestra "Nuevo producto".
 * Hereda tamaño y color del contenedor padre para empatar con la marca del producto.
 */
export function renderizarCalificacionHTML(calificacion) {
    const esTextoNuevo =
        typeof calificacion === 'string' &&
        ['nuevo', 'nuevo producto'].includes(calificacion.trim().toLowerCase());

    const valorNumerico = Number(calificacion);
    const tienePuntuacionValida =
        !esTextoNuevo &&
        calificacion !== null &&
        calificacion !== '' &&
        Number.isFinite(valorNumerico) &&
        valorNumerico > 0;

    if (!tienePuntuacionValida) {
        return `<span class="producto-nuevo-badge">Nuevo producto</span>`;
    }

    const puntuacion = Math.min(5, Math.max(1, valorNumerico));
    const puntuacionTexto = puntuacion.toFixed(1);

    const estrellasHTML = Array.from({ length: 5 }, (_, indice) => {
        const llenado = Math.max(0, Math.min(1, puntuacion - indice)) * 100;
        return `
            <span class="rating-star">
                <i class="fa-regular fa-star rating-star-base" aria-hidden="true"></i>
                <span class="rating-star-fill" style="width: ${llenado.toFixed(1)}%;">
                    <i class="fa-solid fa-star" aria-hidden="true"></i>
                </span>
            </span>
        `;
    }).join('');

    return `
        <div class="producto-rating" tabindex="0" role="img"
            aria-label="Calificación: ${puntuacionTexto} de 5 estrellas">
            <span class="rating-stars">${estrellasHTML}</span>
            <div class="rating-magnifier" aria-hidden="true">
                <span class="rating-stars rating-stars-lg">${estrellasHTML}</span>
                <span class="rating-score">${puntuacionTexto}</span>
            </div>
        </div>
    `;
}
