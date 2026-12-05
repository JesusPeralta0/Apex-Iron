import { apiFetch } from '/js/api.js';

function extraerErroresApi(error, mensajeFallback) {
    if (error?.status === 401) {
        return ['Tu sesión ha expirado. Inicia sesión nuevamente como administrador.'];
    }
    if (error?.status === 403) {
        return ['No tienes permisos de administrador para realizar esta acción.'];
    }
    if (error?.status === 409) {
        return [error.message || 'No se puede eliminar este producto porque aparece en pedidos registrados.'];
    }
    if (error?.errors && typeof error.errors === 'object') {
        return Object.values(error.errors);
    }
    return [error?.message || mensajeFallback];
}

function normalizarTextoOpcional(valor) {
    if (typeof valor !== 'string') return null;
    const limpio = valor.replace(/\r\n/g, '\n').trim();
    return limpio.length > 0 ? limpio : null;
}

export function validarProductoJSON(datos = {}, { cantidadArchivosNuevos = 0 } = {}) {
    const nombre = datos.nombre?.trim() || '';
    const marca = datos.marca?.trim() || '';
    const modelo = datos.modelo?.trim() || '';
    const descripcion = datos.descripcion?.trim() || '';
    const precio = Number(datos.precio);
    const stock = Number(datos.stock);
    const categoriaId = Number(datos.categoriaId);

    const imagenesExistentes = Array.isArray(datos.imagenes)
        ? datos.imagenes.filter((img) => typeof img === 'string' && img.trim())
        : [];
    const totalImagenes = imagenesExistentes.length + Number(cantidadArchivosNuevos || 0);

    const reglas = [
        { error: nombre.length < 3 || nombre.length > 150, msg: 'El nombre debe tener entre 3 y 150 caracteres.' },
        { error: !Number.isInteger(categoriaId) || categoriaId <= 0, msg: 'Selecciona una categoría válida.' },
        { error: !marca || marca.length > 60, msg: 'La marca es obligatoria (máximo 60 caracteres).' },
        { error: !modelo || modelo.length > 80, msg: 'El modelo es obligatorio (máximo 80 caracteres).' },
        { error: descripcion.length < 10, msg: 'La descripción debe contener al menos 10 caracteres.' },
        { error: !Number.isFinite(precio) || precio <= 0 || precio > 99999999.99, msg: 'El precio debe ser un número mayor a 0.' },
        { error: !Number.isInteger(stock) || stock < 0, msg: 'El stock debe ser un número entero mayor o igual a 0.' },
        { error: totalImagenes === 0, msg: 'Se requiere al menos una imagen válida.' },
    ];

    return reglas.filter((r) => r.error).map((r) => r.msg);
}

export async function obtenerCategoriasController() {
    const data = await apiFetch('/categorias', { auth: false });
    return Array.isArray(data) ? data : [];
}

export async function obtenerProductosController() {
    const data = await apiFetch('/productos', { auth: false });
    return Array.isArray(data) ? data : [];
}

export async function subirImagenesController(fileList) {
    const archivos = Array.from(fileList || []);
    if (archivos.length === 0) return [];

    const formData = new FormData();
    archivos.forEach((archivo) => formData.append('files', archivo));

    const data = await apiFetch('/productos/imagenes', {
        method: 'POST',
        body: formData,
        handleUnauthorized: true,
    });

    return Array.isArray(data?.urls) ? data.urls : [];
}

export async function crearProductoController(payload) {
    const errores = validarProductoJSON(payload);
    if (errores.length > 0) {
        return { exito: false, producto: null, errores };
    }

    try {
        const producto = await apiFetch('/productos', {
            method: 'POST',
            handleUnauthorized: true,
            body: {
                nombre: payload.nombre.trim(),
                descripcion: payload.descripcion.trim(),
                caracteristicasTecnicas: normalizarTextoOpcional(payload.caracteristicasTecnicas),
                precio: Number(payload.precio),
                stock: Number(payload.stock),
                categoriaId: Number(payload.categoriaId),
                marca: payload.marca.trim(),
                modelo: payload.modelo.trim(),
                calificacion: null,
                imagenes: payload.imagenes,
            },
        });
        return { exito: true, producto, errores: [] };
    } catch (error) {
        return {
            exito: false,
            producto: null,
            errores: extraerErroresApi(error, 'No se pudo registrar el producto.'),
        };
    }
}

export async function actualizarProductoController(idProducto, payload) {
    const id = Number(idProducto);
    if (!Number.isInteger(id) || id <= 0) {
        return { exito: false, producto: null, errores: ['Debes seleccionar un producto válido para modificar.'] };
    }

    const errores = validarProductoJSON(payload);
    if (errores.length > 0) {
        return { exito: false, producto: null, errores };
    }

    try {
        const producto = await apiFetch(`/productos/${id}`, {
            method: 'PUT',
            handleUnauthorized: true,
            body: {
                nombre: payload.nombre.trim(),
                descripcion: payload.descripcion.trim(),
                caracteristicasTecnicas: normalizarTextoOpcional(payload.caracteristicasTecnicas),
                precio: Number(payload.precio),
                stock: Number(payload.stock),
                categoriaId: Number(payload.categoriaId),
                marca: payload.marca.trim(),
                modelo: payload.modelo.trim(),
                calificacion: payload.calificacion ?? null,
                imagenes: payload.imagenes,
            },
        });
        return { exito: true, producto, errores: [] };
    } catch (error) {
        return {
            exito: false,
            producto: null,
            errores: extraerErroresApi(error, 'No se pudo actualizar el producto.'),
        };
    }
}

export async function eliminarProductoController(idProducto) {
    const id = Number(idProducto);
    if (!Number.isInteger(id) || id <= 0) {
        return { exito: false, producto: null, errores: ['Debes seleccionar un producto válido para eliminar.'] };
    }

    try {
        await apiFetch(`/productos/${id}`, {
            method: 'DELETE',
            handleUnauthorized: true,
        });
        return { exito: true, producto: { idProducto: id }, errores: [] };
    } catch (error) {
        return {
            exito: false,
            producto: null,
            errores: extraerErroresApi(error, 'No se pudo eliminar el producto.'),
        };
    }
}
