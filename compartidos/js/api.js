// Configuración centralizada de API y utilidades de sesión para Apex-Iron.
// En local (Live Server) apunta a http://localhost:8080; en producción usa el mismo origen
// (https://apex-iron.carlosestrchz.me expuesto vía Cloudflare Tunnel -> /api y /uploads).

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

function detectApiOrigin() {
    if (typeof window === 'undefined') return 'http://localhost:8080';

    if (typeof window.__APEX_API_ORIGIN__ === 'string' && window.__APEX_API_ORIGIN__.trim()) {
        return window.__APEX_API_ORIGIN__.trim().replace(/\/+$/, '');
    }

    const { hostname, protocol } = window.location;
    if (protocol === 'file:' || LOCAL_HOSTNAMES.has(hostname)) {
        return 'http://localhost:8080';
    }

    // Mismo origen en producción (evita problemas de CORS y Mixed Content bajo HTTPS)
    return '';
}

export const API_ORIGIN = detectApiOrigin();
export const API_URL = `${API_ORIGIN}/api`;

export function getAuthToken() {
    try {
        const token = localStorage.getItem('apex_token');
        return token && token.trim() ? token.trim() : null;
    } catch {
        return null;
    }
}

export function getStoredUser() {
    try {
        const raw = localStorage.getItem('apex_user');
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return null;
        return parsed.usuario && typeof parsed.usuario === 'object' ? parsed.usuario : parsed;
    } catch {
        return null;
    }
}

/**
 * Comprueba si existe sesión activa.
 * Con `requireToken: false` (por defecto durante la transición desde localStorage)
 * acepta JWT (`apex_token`) o sesión de usuario (`apex_user`).
 * Con `requireToken: true` exige estrictamente el JWT del backend.
 */
export function isAuthenticated({ requireToken = true } = {}) {

    const token = getAuthToken();
    if (token) return true;
    if (requireToken) return false;

    const user = getStoredUser();
    return Boolean(user && (user.id || user.correo || user.email || user.nombre));
}

export function clearSession() {
    try {
        localStorage.removeItem('apex_token');
        localStorage.removeItem('apex_user');
        localStorage.removeItem('token');
    } catch {
        // Ignora errores de almacenamiento restringido
    }
}

/**
 * Resuelve rutas de imágenes de producto:
 * - `/uploads/...` -> antepone API_ORIGIN (servidas por Spring Boot)
 * - `/res/...` o URLs `http(s)://` -> se devuelven tal cual
 */
export function resolverUrlImagen(url, fallback = '/res/logos/apex-simple.png') {
    if (typeof url !== 'string' || !url.trim()) return fallback;
    const limpia = url.trim();
    if (limpia.startsWith('/uploads/')) {
        return `${API_ORIGIN}${limpia}`;
    }
    return limpia;
}

export class ApiError extends Error {
    constructor(message, { status = 0, errors = null, data = null, isNetworkError = false } = {}) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.errors = errors;
        this.data = data;
        this.isNetworkError = isNetworkError;
    }
}

/**
 * Cliente HTTP estándar para consumir la API REST de Apex-Iron.
 */
export async function apiFetch(path, options = {}) {
    const {
        method = 'GET',
        body,
        headers: customHeaders = {},
        auth = true,
        handleUnauthorized = false,
        signal,
    } = options;

    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const url = path.startsWith('http://') || path.startsWith('https://')
        ? path
        : `${API_URL}${cleanPath}`;

    const headers = new Headers(customHeaders);
    headers.set('Accept', 'application/json');

    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    let payload = body;

    if (body !== undefined && body !== null && !isFormData) {
        if (!headers.has('Content-Type')) {
            headers.set('Content-Type', 'application/json');
        }
        if (typeof body !== 'string') {
            payload = JSON.stringify(body);
        }
    }

    if (auth) {
        const token = getAuthToken();
        if (token && !headers.has('Authorization')) {
            headers.set('Authorization', `Bearer ${token}`);
        }
    }

    let response;
    try {
        response = await fetch(url, {
            method,
            headers,
            body: payload,
            signal,
        });
    } catch (networkErr) {
        throw new ApiError('No fue posible conectar con el servidor de Apex-Iron. Intenta nuevamente en unos momentos.', {
            status: 0,
            isNetworkError: true,
            data: networkErr,
        });
    }

    if (response.status === 204) {
        return null;
    }

    const contentType = response.headers.get('content-type') || '';
    let data = null;

    try {
        if (contentType.includes('application/json')) {
            data = await response.json();
        } else {
            const text = await response.text();
            data = text ? { message: text } : null;
        }
    } catch {
        data = null;
    }

    if (!response.ok) {
        if (response.status === 401 && handleUnauthorized) {
            clearSession();
            if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/auth/login')) {
                window.location.href = '/auth/login/';
            }
        }

        const message =
            data?.message ||
            data?.error ||
            `Error en la solicitud (HTTP ${response.status}).`;

        throw new ApiError(message, {
            status: response.status,
            errors: data?.errors && typeof data.errors === 'object' ? data.errors : null,
            data,
        });
    }

    return data;
}
