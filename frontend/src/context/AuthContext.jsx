import { createContext, useContext, useMemo, useState } from 'react';
import { api, clearSession, readUser, saveSession } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser);
  const [token, setToken] = useState(() => localStorage.getItem('c4r_token'));

  const value = useMemo(() => {
    async function login(email, password) {
      const data = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      saveSession(data.token, data.user);
      setToken(data.token);
      setUser(data.user);
      return data.user;
    }

    async function register(payload) {
      return api('/auth/register', { method: 'POST', body: JSON.stringify(payload) });
    }

    function logout() {
      clearSession();
      setToken(null);
      setUser(null);
    }

    const role = user?.role;
    return {
      user,
      token,
      login,
      register,
      logout,
      isStaff: ['STAFF', 'FLEET_MANAGER', 'MANAGER', 'ADMIN'].includes(role),
      canFleet: ['FLEET_MANAGER', 'ADMIN'].includes(role),
      canReports: ['MANAGER', 'ADMIN'].includes(role),
    };
  }, [user, token]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
