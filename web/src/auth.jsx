import React, { createContext, useContext, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { SITE } from './config.js';

const Ctx = createContext(null);
export const getToken = () => localStorage.getItem('wl-token') || '';

export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (auth && getToken()) headers.authorization = `Bearer ${getToken()}`;
  const adminToken = sessionStorage.getItem('wl-admin-token');
  if (adminToken && path.startsWith('/api/admin')) headers['x-admin-token'] = adminToken;
  const r = await fetch(`${SITE.apiUrl}${path}`, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(data.error || `Request failed (${r.status})`); e.status = r.status; e.data = data; throw e; }
  return data;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('wl-user') || 'null'); } catch { return null; } });
  const [ready, setReady] = useState(!getToken());
  const save = (token, u) => {
    if (token) localStorage.setItem('wl-token', token);
    localStorage.setItem('wl-user', JSON.stringify(u));
    setUser(u);
  };
  useEffect(() => {
    if (!getToken()) return;
    api('/api/auth/me').then((d) => save(null, d.user))
      .catch(() => { localStorage.removeItem('wl-token'); localStorage.removeItem('wl-user'); setUser(null); })
      .finally(() => setReady(true));
  }, []);
  const login = async (email, password) => { const d = await api('/api/auth/login', { method: 'POST', body: { email, password }, auth: false }); save(d.token, d.user); return d.user; };
  const signup = async (payload) => { const d = await api('/api/auth/signup', { method: 'POST', body: payload, auth: false }); save(d.token, d.user); return d.user; };
  const oauth = async (provider, payload) => { const d = await api(`/api/auth/oauth/${provider}`, { method: 'POST', body: payload, auth: false }); save(d.token, d.user); return d.user; };
  const logout = async () => {
    try { await api('/api/auth/logout', { method: 'POST' }); } catch { /* token cleared locally either way */ }
    localStorage.removeItem('wl-token'); localStorage.removeItem('wl-user'); setUser(null);
  };
  const updateUser = (u) => save(null, u);
  return <Ctx.Provider value={{ user, ready, login, signup, oauth, logout, updateUser }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);

export function Protected({ children }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <main className="wrap" style={{ padding: '90px 0', textAlign: 'center' }}>…</main>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
