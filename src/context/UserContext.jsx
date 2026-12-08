import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { INITIAL_USERS } from '../data/mockUsers';

const USERS_STORAGE_KEY = 'tramiteclaro_users_db_v1';
const ACTIVE_USER_ID_KEY = 'tramiteclaro_active_user_id_v1';
const SESSION_STORAGE_PREFIX = 'tramiteclaro_session_';

const UserContext = createContext(null);

export function UserProvider({ children }) {
  const [users, setUsers] = useState(() => {
    try {
      const saved = localStorage.getItem(USERS_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Error al recuperar usuarios de localStorage:', e);
    }
    return INITIAL_USERS;
  });

  const [activeUserId, setActiveUserId] = useState(() => {
    try {
      const saved = localStorage.getItem(ACTIVE_USER_ID_KEY);
      if (saved && users.some(u => u.id === saved)) {
        return saved;
      }
    } catch (e) {
      console.warn('Error al recuperar usuario activo:', e);
    }
    return users[0]?.id || 'user-sofia';
  });

  const [lastSavedTime, setLastSavedTime] = useState(null);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [persistActiveUser, setPersistActiveUser] = useState(() => {
    try {
      return Boolean(localStorage.getItem(ACTIVE_USER_ID_KEY));
    } catch {
      return false;
    }
  });

  // Persistir usuarios
  useEffect(() => {
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    } catch (e) {
      console.warn('Error al guardar usuarios:', e);
    }
  }, [users]);

  // Persistir usuario activo
  useEffect(() => {
    try {
      if (persistActiveUser) {
        localStorage.setItem(ACTIVE_USER_ID_KEY, activeUserId);
      } else {
        localStorage.removeItem(ACTIVE_USER_ID_KEY);
      }
    } catch (e) {
      console.warn('Error al guardar activeUserId:', e);
    }
  }, [activeUserId, persistActiveUser]);

  const activeUser = users.find(u => u.id === activeUserId) || users[0];

  const switchUser = useCallback((userId) => {
    if (users.some(u => u.id === userId)) {
      setPersistActiveUser(true);
      setActiveUserId(userId);
    }
  }, [users]);

  const clearUserSessionData = useCallback((userId) => {
    if (!userId || typeof window === 'undefined') return;

    const prefix = `${SESSION_STORAGE_PREFIX}${encodeURIComponent(userId)}_`;
    [window.localStorage, window.sessionStorage].forEach((storage) => {
      try {
        const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index))
          .filter((key) => key?.startsWith(prefix));
        keys.forEach((key) => storage.removeItem(key));
      } catch (e) {
        console.warn('No se pudieron limpiar los datos temporales de la sesión:', e);
      }
    });
    // La antigua clave global podía dejar visibles los ajustes del usuario anterior.
    try {
      window.localStorage.removeItem('tramiteclaro_accessibility_settings_v1');
      if (window.localStorage.getItem(ACTIVE_USER_ID_KEY) === userId) {
        window.localStorage.removeItem(ACTIVE_USER_ID_KEY);
      }
    } catch (e) {
      console.warn('No se pudieron limpiar los datos de sesión heredados:', e);
    }
  }, []);

  const endUserSession = useCallback(() => {
    clearUserSessionData(activeUserId);
    setPersistActiveUser(false);
  }, [activeUserId, clearUserSessionData]);

  const createUser = useCallback((userData) => {
    const email = userData.correo.trim().toLowerCase();
    if (users.some((user) => user.correo?.toLowerCase() === email || user.cedula === userData.cedula)) {
      return { ok: false, message: 'Ya existe una cuenta con ese correo o número de cédula. Inicia sesión con esa cuenta.' };
    }
    clearUserSessionData(activeUserId);
    setPersistActiveUser(true);
    const user = {
      id: `user-${Date.now()}`,
      perfilCodigo: 'NUEVO',
      cedula: userData.cedula,
      nombres: userData.nombres.trim(),
      correo: email,
      contrasena: userData.contrasena,
      telefono: userData.telefono || '',
      ciudad: '',
      universidad: 'Por completar',
      carrera: 'Por completar',
      avatar: '👤',
      perfilTitulo: 'Cuenta nueva',
      perfilDescripcion: 'Completa tu información y personaliza tus apoyos de accesibilidad.',
      tieneDiscapacidad: '',
      tiposDiscapacidad: [],
      descripcionDiscapacidad: '',
      porcentajeDiscapacidad: '',
      carnetNumero: '',
      formatoInstrucciones: 'texto_claro',
      apoyosRequeridos: [],
      personaApoyo: null,
      consentimiento: false,
      fechaActualizacion: new Date().toISOString(),
      a11yPreferences: { textSize: 'normal', theme: 'standard', spacing: false, plainLanguage: true, focusHighlight: false }
    };
    setUsers((previous) => [...previous, user]);
    setActiveUserId(user.id);
    return { ok: true, user };
  }, [users, activeUserId, clearUserSessionData]);

  const resetPassword = useCallback((email, password) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!users.some((user) => user.correo?.toLowerCase() === normalizedEmail)) return false;
    setUsers((previous) => previous.map((user) => user.correo?.toLowerCase() === normalizedEmail ? { ...user, contrasena: password } : user));
    return true;
  }, [users]);

  // Actualizar datos del usuario activo (con simulación de guardado en segundo plano)
  const updateActiveUserData = useCallback((patch) => {
    setIsAutoSaving(true);
    setUsers(prevUsers => {
      return prevUsers.map(u => {
        if (u.id === activeUserId) {
          return {
            ...u,
            ...patch,
            fechaActualizacion: new Date().toISOString()
          };
        }
        return u;
      });
    });

    setTimeout(() => {
      setIsAutoSaving(false);
      setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 400);
  }, [activeUserId]);

  // Crear o clonar usuario
  const resetToInitialUsers = useCallback(() => {
    setUsers(INITIAL_USERS);
    setActiveUserId(INITIAL_USERS[0].id);
    setPersistActiveUser(true);
    setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  }, []);

  return (
    <UserContext.Provider
      value={{
        users,
        activeUser,
        activeUserId,
        switchUser,
        clearUserSessionData,
        endUserSession,
        createUser,
        resetPassword,
        updateActiveUserData,
        resetToInitialUsers,
        isAutoSaving,
        lastSavedTime
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser debe usarse dentro de un UserProvider');
  }
  return context;
}
