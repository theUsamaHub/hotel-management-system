import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/auth.api.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  const userRef = useRef(null);
  useEffect(() => {
    userRef.current = user;
  }, [user]);
  useEffect(() => {
    let active = true;
    queryClient
      .fetchQuery({ queryKey: ['auth', 'me'], queryFn: authApi.me, retry: false, staleTime: 0 })
      .then((current) => {
        if (active) setUser(current);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    const expire = () => {
      // Anonymous visitors also trigger this (their /auth/me → refresh fails).
      // Clearing then would orphan in-flight public website queries, so only
      // wipe the cache when a signed-in session actually expired.
      if (userRef.current) queryClient.clear();
      setUser(null);
    };
    window.addEventListener('auth:expired', expire);
    return () => {
      active = false;
      window.removeEventListener('auth:expired', expire);
    };
  }, [queryClient]);
  const authenticate = async (method, values) => {
    const current = await authApi[method](values);
    queryClient.clear();
    setUser(current);
    return current;
  };
  const logout = async () => {
    await authApi.logout();
    queryClient.clear();
    setUser(null);
  };
  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthed: Boolean(user),
        login: (values) => authenticate('login', values),
        register: (values) => authenticate('register', values),
        logout,
        updateUser: (current) => {
          setUser(current);
          queryClient.setQueryData(['auth', 'me'], current);
        },
        clearSession: () => {
          setUser(null);
          queryClient.clear();
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
