import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '../types';
import toast from 'react-hot-toast';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<User | null>;
  signOut: () => void;
  demoLogin: () => Promise<User | null>;
}

const API_URL = import.meta.env.VITE_API_URL;

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      fetchUserProfile(token);
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUserProfile = async (token: string): Promise<User | null> => {
    try {
      const response = await fetch(`${API_URL}/v1/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to fetch user profile');

      const profile: User = await response.json();
      setUser(profile);
      return profile;
    } catch (error) {
      console.error(error);
      localStorage.removeItem('authToken');
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string): Promise<User | null> => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Login failed' }));
        throw new Error(errorData.message);
      }

      const { token } = await response.json();

      localStorage.setItem('authToken', token);
      const profile = await fetchUserProfile(token);
      toast.success('Signed in successfully');
      return profile;
    } catch (error: unknown) {
      const errorMessage =
        typeof error === 'object' && error !== null && 'message' in error
          ? (error as { message?: string }).message
          : 'An unknown error occurred';
      toast.error(errorMessage || 'An unknown error occurred');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const signOut = () => {
    setUser(null);
    localStorage.removeItem('authToken');
    toast.success('Signed out successfully');
  };

  const demoLogin = async (): Promise<User | null> => {
    const demoEmail = import.meta.env.VITE_DEMO_ADMIN_EMAIL || 'admin@telecom.demo';
    const demoPassword = import.meta.env.VITE_DEMO_ADMIN_PASSWORD || 'demo123456';
    return signIn(demoEmail, demoPassword);
  };

  const value: AuthContextType = {
    user,
    loading,
    signIn,
    signOut,
    demoLogin,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
