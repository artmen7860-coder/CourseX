import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setAuthToken } from '../lib/api';
import { DEFAULT_COURSE_PRICE_INR, FAMX_QR_IMAGE_PATH, UPI_ID } from '../lib/courseRules';
import type { SiteSettings, User } from '../types/coursex';

const DEFAULT_SETTINGS: SiteSettings = {
  site_name: 'CourseX',
  tagline: 'Learn Skills. Build Your Future.',
  hero_heading: 'Upgrade Your Skills with CourseX',
  hero_subheading:
    'Structured, project-driven video courses engineered for practical mastery. Unlock full lifetime course access for ₹50 with direct UPI verification.',
  upi_id: UPI_ID,
  qr_image_url: FAMX_QR_IMAGE_PATH,
  default_price_inr: String(DEFAULT_COURSE_PRICE_INR),
  support_email: 'support@coursex.in',
  support_phone: '+91 89307 73885',
  about_text:
    'CourseX was built to make practical, studio-grade technical and creative education accessible to every learner.',
  payment_instructions:
    'Scan the famX QR code using any UPI app or copy 8930773885@fam, pay ₹50, upload your screenshot, and submit your UPI Transaction ID.',
};

interface AuthContextValue {
  user: User | null;
  authLoading: boolean;
  settings: SiteSettings;
  currentPath: string;
  navigate: (to: string) => void;
  refreshAuth: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: { name: string; email: string; password: string; phone?: string }) => Promise<User>;
  logout: () => Promise<void>;
  adminLogin: (email: string, password: string) => Promise<User>;
  adminBootstrap: (payload: { name: string; email: string; password: string }) => Promise<User>;
  setUserState: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [currentPath, setCurrentPath] = useState<string>(
    () => window.location.pathname + window.location.search,
  );

  const navigate = useCallback((to: string) => {
    if (to.startsWith('#')) {
      const target = document.getElementById(to.slice(1));
      if (target) target.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    const [pathnamePart, hashPart] = to.split('#');
    const normalized = pathnamePart || '/';
    if (normalized !== window.location.pathname + window.location.search) {
      window.history.pushState({}, '', normalized);
      setCurrentPath(normalized);
    }
    if (hashPart) {
      setTimeout(() => {
        const el = document.getElementById(hashPart);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: User | null; token: string | null }>('/api/auth/me');
      setAuthToken(data.token || null);
      setUser(data.user || null);
    } catch {
      setAuthToken(null);
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await apiRequest<{ settings: SiteSettings }>('/api/settings');
      if (data?.settings) {
        setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
      }
    } catch {
      // keep defaults
    }
  }, []);

  useEffect(() => {
    refreshAuth();
    refreshSettings();
  }, [refreshAuth, refreshSettings]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<{ user: User; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(
    async (payload: { name: string; email: string; password: string; phone?: string }) => {
      const data = await apiRequest<{ user: User; token: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAuthToken(data.token);
      setUser(data.user);
      return data.user;
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
      setAuthToken(null);
      setUser(null);
    }
  }, []);

  const adminLogin = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<{ user: User; token: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const adminBootstrap = useCallback(
    async (payload: { name: string; email: string; password: string }) => {
      const data = await apiRequest<{ user: User; token: string }>('/api/admin/bootstrap', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAuthToken(data.token);
      setUser(data.user);
      return data.user;
    },
    [],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        settings,
        currentPath,
        navigate,
        refreshAuth,
        refreshSettings,
        login,
        register,
        logout,
        adminLogin,
        adminBootstrap,
        setUserState: setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
