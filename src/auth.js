const API_URL = 'http://localhost:5000/api/admin';

const SESSION_KEY = 'floodlog_admin_session';
const TOKEN_KEY = 'floodlog_admin_token';

// ADMIN REGISTRATION
export async function registerAdmin({ name, username, password, code }) {
    try {
        const response = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name,
                username,
                password,
                code
            })
        });

        const data = await response.json();

        if (!response.ok) {
            return {
                ok: false,
                error: data.message || 'Registration failed.'
            };
        }

        return { ok: true };

    } catch (error) {
        console.error('Registration error:', error);

        return {
            ok: false,
            error: 'Cannot connect to the FloodLog server.'
        };
    }
}


// ADMIN LOGIN
export async function loginAdmin(username, password) {
    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                username,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            return {
                ok: false,
                error: data.message || 'Wrong username or password.'
            };
        }

        // Save the authenticated admin session
        sessionStorage.setItem(TOKEN_KEY, data.token);

        sessionStorage.setItem(
            SESSION_KEY,
            JSON.stringify(data.admin)
        );

        return {
            ok: true,
            admin: data.admin
        };

    } catch (error) {
        console.error('Login error:', error);

        return {
            ok: false,
            error: 'Cannot connect to the FloodLog server.'
        };
    }
}


// GET CURRENT ADMIN SESSION
export function getSession() {
    try {
        const token = sessionStorage.getItem(TOKEN_KEY);
        const admin = sessionStorage.getItem(SESSION_KEY);

        if (!token || !admin) {
            return null;
        }

        return JSON.parse(admin);

    } catch {
        return null;
    }
}


// GET JWT TOKEN
export function getAuthToken() {
    return sessionStorage.getItem(TOKEN_KEY);
}


// ADMIN LOGOUT
export function logoutAdmin() {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(SESSION_KEY);
}