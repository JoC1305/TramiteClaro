import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { INITIAL_USERS } from '../data/mockUsers';
import { isSupabaseMode, supabase } from '../lib/supabaseClient';
import { getRemoteHistory, getRemoteProfile, saveRemoteHistory, saveRemoteProfileData } from '../services/supabaseRepository';

const USERS_STORAGE_KEY = 'tramiteclaro_users_db_v1';
const ACTIVE_USER_ID_KEY = 'tramiteclaro_active_user_id_v1';
const SESSION_STORAGE_PREFIX = 'tramiteclaro_session_';

const UserContext = createContext(null);

export function UserProvider({ children }) {
  const [users, setUsers] = useState(() => {
    if (isSupabaseMode) return [];
    try {
      const saved = localStorage.getItem(USERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Migración: asegurar que todos los usuarios tengan tramitesHistorial
        return parsed.map(u => ({
          tramitesHistorial: [],
          ...u
        }));
      }
    } catch (e) {
      console.warn('Error al recuperar usuarios de localStorage:', e);
    }
    return INITIAL_USERS;
  });

  const [activeUserId, setActiveUserId] = useState(() => {
    if (isSupabaseMode) return null;
    try {
      const saved = localStorage.getItem(ACTIVE_USER_ID_KEY);
      if (saved && users.some(u => u.id === saved)) {
        return saved;
      }
    } catch (e) {
      console.warn('Error al recuperar usuario activo:', e);
    }
    return users[0]?.id || 'user-comun';
  });

  const [lastSavedTime, setLastSavedTime] = useState(null);
  const [remoteUser, setRemoteUser] = useState(null);
  const [demoShortcutSession, setDemoShortcutSession] = useState(false);
  const isRemoteMode = isSupabaseMode && !demoShortcutSession;
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [persistActiveUser, setPersistActiveUser] = useState(() => {
    if (isSupabaseMode) return false;
    try {
      return Boolean(localStorage.getItem(ACTIVE_USER_ID_KEY));
    } catch {
      return false;
    }
  });

  // Persistir usuarios
  useEffect(() => {
    if (isRemoteMode) return;
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    } catch (e) {
      console.warn('Error al guardar usuarios:', e);
    }
  }, [users, isRemoteMode]);

  // Persistir usuario activo
  useEffect(() => {
    if (isRemoteMode) return;
    try {
      if (persistActiveUser) {
        localStorage.setItem(ACTIVE_USER_ID_KEY, activeUserId);
      } else {
        localStorage.removeItem(ACTIVE_USER_ID_KEY);
      }
    } catch (e) {
      console.warn('Error al guardar activeUserId:', e);
    }
  }, [activeUserId, persistActiveUser, isRemoteMode]);

  useEffect(() => {
    if (!isSupabaseMode || !supabase) return undefined;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) setRemoteUser(null);
      if (event === 'SIGNED_IN' && session?.user) {
        // La pantalla de acceso hidrata el perfil y preferencias antes de entrar.
        setActiveUserId(session.user.id);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const activeUser = isRemoteMode ? remoteUser : (users.find(u => u.id === activeUserId) || users[0]);

  const switchUser = useCallback((userId) => {
    if (isRemoteMode) return;
    if (users.some(u => u.id === userId)) {
      setPersistActiveUser(true);
      setActiveUserId(userId);
    }
  }, [users, isRemoteMode]);

  const enterDemoProfile = useCallback((userId) => {
    let demoUsers = users;
    if (demoUsers.length === 0) {
      try {
        const stored = localStorage.getItem(USERS_STORAGE_KEY);
        demoUsers = stored ? JSON.parse(stored) : INITIAL_USERS;
      } catch { demoUsers = INITIAL_USERS; }
    }
    if (!demoUsers.some((user) => user.id === userId)) {
      demoUsers = [...INITIAL_USERS, ...demoUsers.filter((user) => !INITIAL_USERS.some((seed) => seed.id === user.id))];
    }
    if (!demoUsers.some((user) => user.id === userId)) return false;
    setUsers(demoUsers);
    setRemoteUser(null);
    setDemoShortcutSession(true);
    setPersistActiveUser(true);
    setActiveUserId(userId);
    return true;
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
      window.localStorage.removeItem('tramiteclaro_accessibility_settings_v2');
      if (window.localStorage.getItem(ACTIVE_USER_ID_KEY) === userId) {
        window.localStorage.removeItem(ACTIVE_USER_ID_KEY);
      }
    } catch (e) {
      console.warn('No se pudieron limpiar los datos de sesión heredados:', e);
    }
  }, []);

  const endUserSession = useCallback(() => {
    if (isRemoteMode) {
      setRemoteUser(null);
      setActiveUserId(null);
      supabase?.auth.signOut().catch((error) => console.error('No se pudo cerrar la sesión remota:', error));
      return;
    }
    clearUserSessionData(activeUserId);
    setPersistActiveUser(false);
    if (isSupabaseMode && demoShortcutSession) {
      setDemoShortcutSession(false);
      setActiveUserId(null);
      setUsers([]);
    }
  }, [activeUserId, clearUserSessionData, demoShortcutSession, isRemoteMode]);

  const createUser = useCallback((userData) => {
    const email = userData.correo.trim().toLowerCase();
    if (users.some((user) => user.correo?.toLowerCase() === email || user.cedula === userData.cedula)) {
      return { ok: false, message: 'Ya existe una cuenta con ese correo o número de cédula. Inicia sesión con esa cuenta.' };
    }
    clearUserSessionData(activeUserId);
    const user = {
      id: `user-${Date.now()}`,
      perfilCodigo: 'NUEVO',
      tramitesHistorial: [],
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
    return { ok: true, user };
  }, [users, activeUserId, clearUserSessionData]);

  const resetPassword = useCallback((email, password) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!users.some((user) => user.correo?.toLowerCase() === normalizedEmail)) return false;
    setUsers((previous) => previous.map((user) =>
      user.correo?.toLowerCase() === normalizedEmail ? { ...user, contrasena: password } : user
    ));
    return true;
  }, [users]);

  // Actualizar datos del usuario activo (con simulación de guardado en segundo plano)
  const updateActiveUserData = useCallback((patch) => {
    if (isRemoteMode) {
      if (!remoteUser) return;
      const next = { ...remoteUser, ...patch, fechaActualizacion: new Date().toISOString() };
      setRemoteUser(next);
      setIsAutoSaving(true);
      saveRemoteProfileData(remoteUser.id, patch)
        .then(() => setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })))
        .catch((error) => console.error('No se pudo guardar el perfil remoto:', error))
        .finally(() => setIsAutoSaving(false));
      return;
    }
    setIsAutoSaving(true);
    setUsers(prevUsers =>
      prevUsers.map(u => {
        if (u.id !== activeUserId) return u;
        return { ...u, ...patch, fechaActualizacion: new Date().toISOString() };
      })
    );
    setTimeout(() => {
      setIsAutoSaving(false);
      setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 400);
  }, [activeUserId, remoteUser, isRemoteMode]);

  // Guardar un trámite completado en el historial del usuario activo
  const saveCompletedTramite = useCallback((tramiteData) => {
    if (isRemoteMode) {
      if (!remoteUser) return;
      return saveRemoteHistory(remoteUser.id, tramiteData)
        .then(() => getRemoteHistory(remoteUser.id))
        .then((history) => setRemoteUser((user) => user ? { ...user, tramitesHistorial: history } : user))
        .catch((error) => { console.error('No se pudo guardar el historial remoto:', error); throw error; });
    }
    setUsers(prevUsers =>
      prevUsers.map(u => {
        if (u.id !== activeUserId) return u;
        const historial = Array.isArray(u.tramitesHistorial) ? u.tramitesHistorial : [];
        const entry = {
          id: `hist-${Date.now()}`,
          tramiteId: tramiteData.tramiteId,
          tramiteCodigo: tramiteData.tramiteCodigo,
          tramiteTitulo: tramiteData.tramiteTitulo,
          tramiteInstitucion: tramiteData.tramiteInstitucion,
          tramitePictograma: tramiteData.tramitePictograma || '📄',
          comprobanteCodigo: tramiteData.comprobanteCodigo,
          formData: tramiteData.formData || {},
          fechaCompletado: new Date().toISOString(),
          estado: 'completado'
        };
        return {
          ...u,
          tramitesHistorial: [entry, ...historial],
          fechaActualizacion: new Date().toISOString()
        };
      })
    );
  }, [activeUserId, remoteUser, isRemoteMode]);

  // Actualizar solo las preferencias de accesibilidad guardadas en el perfil del usuario
  const updateActiveUserA11y = useCallback((prefs) => {
    if (isRemoteMode) {
      if (!remoteUser) return;
      setRemoteUser((user) => user ? { ...user, a11yPreferences: { ...(user.a11yPreferences || {}), ...prefs } } : user);
      saveRemoteProfileData(remoteUser.id, { a11yPreferences: prefs })
        .catch((error) => console.error('No se pudieron guardar las preferencias remotas:', error));
      return;
    }
    setUsers(prevUsers =>
      prevUsers.map(u => {
        if (u.id !== activeUserId) return u;
        return {
          ...u,
          a11yPreferences: { ...(u.a11yPreferences || {}), ...prefs },
          fechaActualizacion: new Date().toISOString()
        };
      })
    );
  }, [activeUserId, remoteUser, isRemoteMode]);

  // Restaurar usuarios de demostración iniciales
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
        setRemoteUser,
        enterDemoProfile,
        isRemoteMode,
        switchUser,
        clearUserSessionData,
        endUserSession,
        createUser,
        resetPassword,
        updateActiveUserData,
        saveCompletedTramite,
        updateActiveUserA11y,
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
