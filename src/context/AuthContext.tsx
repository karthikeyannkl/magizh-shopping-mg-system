import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile } from '../types';

interface AdminUser {
  id: string;
  member_id?: string;
  name: string;
  email: string;
  role: 'ADMIN';
  token: string;
}

interface AuthContextType {
  user: UserProfile | null;
  admin: AdminUser | null;
  isLoading: boolean;
  login: (identifier: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  adminLogin: (username: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  adminLogout: () => void;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const stored = localStorage.getItem('mg_auth_user');
      return stored ? JSON.parse(stored) : null;
    } catch (_) {
      return null;
    }
  });

  const [admin, setAdmin] = useState<AdminUser | null>(() => {
    try {
      const stored = localStorage.getItem('mg_auth_admin');
      return stored ? JSON.parse(stored) : null;
    } catch (_) {
      return null;
    }
  });

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (user) {
      localStorage.setItem('mg_auth_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('mg_auth_user');
    }
  }, [user]);

  useEffect(() => {
    if (admin) {
      localStorage.setItem('mg_auth_admin', JSON.stringify(admin));
    } else {
      localStorage.removeItem('mg_auth_admin');
    }
  }, [admin]);

  const login = async (identifier: string, pass: string) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password: pass })
      });
      const data = await res.json();
      if (data.success && data.user) {
        setUser(data.user);
        return { success: true };
      }
      return { success: false, error: data.error || 'Login failed' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
  };

  const adminLogin = async (username: string, pass: string) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password: pass })
      });
      const data = await res.json();
      if (data.success && data.admin) {
        setAdmin(data.admin);
        return { success: true };
      }
      return { success: false, error: data.error || 'Admin login failed' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    } finally {
      setIsLoading(false);
    }
  };

  const adminLogout = () => {
    setAdmin(null);
  };

  const refreshUser = async () => {
    if (!user?.member_id) return;
    try {
      const res = await fetch(`/api/user/profile/${user.member_id}`);
      const data = await res.json();
      if (data.success && data.profile) {
        setUser(data.profile);
      }
    } catch (err) {
      console.error('Failed to refresh user:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        admin,
        isLoading,
        login,
        logout,
        adminLogin,
        adminLogout,
        refreshUser,
        setUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
