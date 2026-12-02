/**
 * Habilita el desplazamiento por swipe (táctil y arrastre con mouse)
 * en los carruseles Bootstrap con clase `.galeria`.
 */
export function habilitarSwipeGalerias(contenedor = document) {
    const carruseles = contenedor.querySelectorAll('.carousel.galeria');
    const UMBRAL_PX = 40;

    carruseles.forEach((carrusel) => {
        if (carrusel.dataset.swipeBound === 'true') return;

        const items = carrusel.querySelectorAll('.carousel-item');
        if (items.length <= 1) return;

        carrusel.dataset.swipeBound = 'true';
        carrusel.classList.add('galeria-swipeable');

        // Evita el arrastre nativo de imágenes en escritorio
        carrusel.querySelectorAll('img').forEach((img) => {
            img.setAttribute('draggable', 'false');
        });
        carrusel.addEventListener('dragstart', (e) => e.preventDefault());

        // Inicializa Bootstrap Carousel con touch desactivado para evitar doble salto
        const obtenerInstancia = () => {
            if (!window.bootstrap?.Carousel) return null;
            return window.bootstrap.Carousel.getOrCreateInstance(carrusel, {
                interval: false,
                ride: false,
                touch: false
            });
        };

        obtenerInstancia();

        let punteroActivo = null;
        let inicioX = 0;
        let inicioY = 0;
        let capturado = false;

        const limpiarEstado = () => {
            if (capturado && punteroActivo !== null) {
                try {
                    carrusel.releasePointerCapture(punteroActivo);
                } catch {
                    // Ignora si el puntero ya fue liberado
                }
            }
            punteroActivo = null;
            capturado = false;
            carrusel.classList.remove('is-dragging');
        };

        carrusel.addEventListener('pointerdown', (e) => {
            if (e.target.closest('button, a, .carousel-indicators')) return;
            if (e.pointerType === 'mouse' && e.button !== 0) return;

            punteroActivo = e.pointerId;
            inicioX = e.clientX;
            inicioY = e.clientY;
            capturado = false;
            carrusel.classList.add('is-dragging');
        });

        carrusel.addEventListener('pointermove', (e) => {
            if (punteroActivo === null || e.pointerId !== punteroActivo) return;

            const deltaX = e.clientX - inicioX;
            const deltaY = e.clientY - inicioY;

            // Captura el puntero al detectar arrastre horizontal para no perder el pointerup
            if (!capturado && Math.abs(deltaX) > 10 && Math.abs(deltaX) > Math.abs(deltaY)) {
                try {
                    carrusel.setPointerCapture(e.pointerId);
                    capturado = true;
                } catch {
                    // Continúa sin captura si el navegador no la admite
                }
            }
        });

        carrusel.addEventListener('pointerup', (e) => {
            if (punteroActivo === null || e.pointerId !== punteroActivo) return;

            const deltaX = e.clientX - inicioX;
            const deltaY = e.clientY - inicioY;

            limpiarEstado();

            if (Math.abs(deltaX) >= UMBRAL_PX && Math.abs(deltaX) > Math.abs(deltaY)) {
                const instancia = obtenerInstancia();
                if (!instancia) return;

                if (deltaX < 0) {
                    instancia.next();
                } else {
                    instancia.prev();
                }
            }
        });

        carrusel.addEventListener('pointercancel', (e) => {
            if (punteroActivo === null || e.pointerId !== punteroActivo) return;
            limpiarEstado();
        });
    });
}
