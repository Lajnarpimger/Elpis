const API_URL = "http://127.0.0.1:8000";

// cookies handling (disbale localstorage)
export const getHeaders = () => {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };
};

export const api = {
    get: async (endpoint: string) => {
        const res = await fetch(`${API_URL}${endpoint}`, { headers: getHeaders() });
        if (res.status === 401) handleAuthError();
        return res;
    },
    post: async (endpoint: string, body: any) => {
        const res = await fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(body)
        });
        if (res.status === 401) handleAuthError();
        return res;
    },
    patch: async (endpoint: string, body: any) => {
        const res = await fetch(`${API_URL}${endpoint}`, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(body)
        });
        if (res.status === 401) handleAuthError();
        return res;
    },
    delete: async (endpoint: string) => {
        const res = await fetch(`${API_URL}${endpoint}`, {
            method: 'DELETE',
            headers: getHeaders()
        });
        if (res.status === 401) handleAuthError();
        return res;
    },
    // 2️⃣ Security: Fix OAuth2 token URL mismatch format

    //  application/json instead of this  application/x-www-form-urlencoded
    login: async (formData: URLSearchParams) => {
        return fetch(`${API_URL}/auth/token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData
        });
    }
};

const handleAuthError = () => {
    localStorage.clear();
    window.location.href = '/';
};
