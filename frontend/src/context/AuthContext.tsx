'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export interface User {
  id: string;
  email: string;
  role: 'STUDENT' | 'COORDINATOR' | 'HOD' | 'ADMIN';
  name: string;
  profileId?: string;
  department?: string;
  studentDetails?: {
    registerNumber: string;
    year: number;
    section: string;
  };
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (fields: any) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  apiFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const API_BASE = 'http://localhost:5000/api';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Login failed' };
      }

      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      // Redirect based on role
      redirectUser(data.user.role);

      return { success: true };
    } catch (err) {
      return { success: false, error: 'Cannot connect to backend server.' };
    }
  };

  const register = async (fields: any) => {
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Registration failed' };
      }

      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      redirectUser(data.user.role);

      return { success: true };
    } catch (err) {
      return { success: false, error: 'Cannot connect to backend server.' };
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/login');
  };

  const redirectUser = (role: string) => {
    if (role === 'STUDENT') {
      router.push('/student/dashboard');
    } else if (role === 'COORDINATOR') {
      router.push('/coordinator/dashboard');
    } else if (role === 'HOD') {
      router.push('/hod/dashboard');
    } else if (role === 'ADMIN') {
      router.push('/admin/dashboard');
    } else {
      router.push('/');
    }
  };

  const apiFetch = async (url: string, options: RequestInit = {}) => {
    const activeToken = token || localStorage.getItem('token');
    const headers = {
      ...(options.headers || {}),
    } as any;

    if (activeToken) {
      headers['Authorization'] = `Bearer ${activeToken}`;
    }

    // Don't override headers if FormData is used (which needs dynamic boundaries)
    if (!(options.body instanceof FormData)) {
      if (!headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }
    }

    const targetUrl = url.startsWith('http') ? url : `${API_BASE}${url}`;
    const response = await fetch(targetUrl, {
      ...options,
      headers,
    });

    if (response.status === 401 || response.status === 403) {
      // Auto logout on token expiration
      logout();
    }

    return response;
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, apiFetch }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    return {
      user: null,
      token: null,
      loading: true,
      login: async () => ({ success: false, error: '' }),
      register: async () => ({ success: false, error: '' }),
      logout: () => {},
      apiFetch: async () => new Response()
    } as AuthContextType;
  }
  return context;
}
