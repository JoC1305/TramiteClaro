import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { INITIAL_USERS } from '../data/mockUsers';

const USERS_STORAGE_KEY = 'tramiteclaro_users_db_v1';
const ACTIVE_USER_ID_KEY = 'tramiteclaro_active_user_id_v1';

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
      localStorage.setItem(ACTIVE_USER_ID_KEY, activeUserId);
    } catch (e) {
      console.warn('Error al guardar activeUserId:', e);
    }
  }, [activeUserId]);

  const activeUser = users.find(u => u.id === activeUserId) || users[0];

  const switchUser = useCallback((userId) => {
    if (users.some(u => u.id === userId)) {
      setActiveUserId(userId);
    }
  }, [users]);

  const createUser = useCallback((userData) => {
    const email = userData.correo.trim().toLowerCase();
    if (users.some((user) => user.correo?.toLowerCase() === email || user.cedula === userData.cedula)) {
      return { ok: false, message: 'Ya existe una cuenta con ese correo o número de cédula. Inicia sesión con esa cuenta.' };
    }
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
  }, [users]);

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
    setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  }, []);

  return (
    <UserContext.Provider
      value={{
        users,
        activeUser,
        activeUserId,
        switchUser,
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
