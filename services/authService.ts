const API_URL = 'http://localhost:3001/api';

export interface User {
    id: number;
    email: string;
    username: string;
    display_name?: string;
    avatar_url?: string;
    role: 'admin' | 'user';
    password?: string; // For updates
    currentPassword?: string; // SECURITY SHIELD: Verification field
}

export interface AuthResponse {
    user: User;
    token: string;
}

export const login = async (email: string, password: string): Promise<AuthResponse> => {
    const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Login failed');
    }

    const data = await response.json();
    localStorage.setItem('flixmix_token', data.token);
    localStorage.setItem('flixmix_user', JSON.stringify(data.user));
    return data;
};

export const register = async (email: string, password: string, username: string): Promise<AuthResponse> => {
    const response = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, username }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Registration failed');
    }

    const data = await response.json();
    localStorage.setItem('flixmix_token', data.token);
    localStorage.setItem('flixmix_user', JSON.stringify(data.user));
    return data;
};

export const logout = () => {
    localStorage.removeItem('flixmix_token');
    localStorage.removeItem('flixmix_user');
};

export const getCurrentUser = (): User | null => {
    try {
        const user = localStorage.getItem('flixmix_user');
        return user ? JSON.parse(user) : null;
    } catch (e) {
        console.error("Auth state corruption detected, clearing local storage.");
        localStorage.removeItem('flixmix_user');
        localStorage.removeItem('flixmix_token');
        return null;
    }
};

export const getToken = (): string | null => {
    return localStorage.getItem('flixmix_token');
};

export const updateProfile = async (userData: Partial<User>): Promise<User> => {
    const token = getToken();
    const response = await fetch(`${API_URL}/user`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(userData),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Profile update failed');
    }

    const data = await response.json();
    localStorage.setItem('flixmix_user', JSON.stringify(data.user));
    return data.user;
};
