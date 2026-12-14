import { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authApi.me()
      .then((res) => setUser(res.data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(data) {
    const res = await authApi.login(data);
    setUser(res.data.user);
    return res.data.user;
  }
  async function register(data) {
    const res = await authApi.register(data);
    setUser(res.data.user);
    return res.data.user;
  }
  async function logout() {
    try { await authApi.logout(); } finally { setUser(null); }
  }

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() { return useContext(AuthContext); }
