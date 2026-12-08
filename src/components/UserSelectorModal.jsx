import React, { useEffect, useRef, useState } from 'react';
import { 
  Users, 
  X, 
  Check, 
  GraduationCap, 
  ShieldCheck, 
  Sparkles,
  Eye,
  Brain,
  UserCheck,
  ShieldAlert
} from 'lucide-react';
import { useUser } from '../context/UserContext';
import { useAccessibility } from '../context/AccessibilityContext';

const DEFAULT_A11Y_PREFERENCES = {
  textSize: 'normal', theme: 'standard', spacing: false,
  plainLanguage: true, focusHighlight: false, readingGuide: false, reducedMotion: false
};

export function UserSelectorModal({ isOpen, onClose, onUserChanged }) {
  const { users, activeUserId, switchUser, clearUserSessionData } = useUser();
  const { applyPreferences } = useAccessibility();
  const [autoApplyA11y, setAutoApplyA11y] = useState(true);
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (isOpen && closeBtnRef.current) {
      setTimeout(() => closeBtnRef.current.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelect = (user) => {
    const isChangingUser = user.id !== activeUserId;
    if (isChangingUser) {
      clearUserSessionData(activeUserId);
      clearUserSessionData(user.id);
    }
    switchUser(user.id);
    if (isChangingUser) {
      applyPreferences(autoApplyA11y ? (user.a11yPreferences || DEFAULT_A11Y_PREFERENCES) : DEFAULT_A11Y_PREFERENCES);
      onUserChanged?.();
    }
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border-2 border-slate-300 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Cabecera del modal */}
        <div className="p-5 bg-blue-900 text-white flex items-center justify-between border-b-2 border-blue-950">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-black flex items-center justify-center font-bold">
              <Users className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 id="user-modal-title" className="text-xl font-black leading-tight">
                Cambiar de Cuenta / Perfil de Usuario
              </h2>
              <p className="text-xs text-blue-100 font-medium">
                Perfiles de usuario modelados conforme al análisis de escenarios (U1, U2, U3)
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            onClick={onClose}
            type="button"
            className="touch-target-min w-10 h-10 rounded-xl bg-blue-800 hover:bg-blue-700 text-white flex items-center justify-center border border-blue-600 focus:outline-none focus:ring-4 focus:ring-amber-400"
            aria-label="Cerrar selección de usuario"
          >
            <X className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>

        {/* Ajuste de accesibilidad automática */}
        <div className="p-4 bg-blue-50 border-b border-blue-200">
          <label className="flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-bold text-blue-950 select-none">
            <input
              type="checkbox"
              checked={autoApplyA11y}
              onChange={(e) => setAutoApplyA11y(e.target.checked)}
              className="w-5 h-5 rounded border-2 border-blue-600 text-blue-700 focus:ring-2 focus:ring-amber-400"
            />
            <span>Adaptar automáticamente la interfaz a las preferencias registradas en cada perfil</span>
          </label>
        </div>

        <div className="mx-5 mt-4 flex items-start gap-3 rounded-xl border-2 border-amber-400 bg-amber-50 p-3 text-amber-950" role="note" aria-label="Aviso de seguridad">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p className="text-xs font-semibold leading-relaxed">
            <strong>Aviso de seguridad:</strong> esta demostración guarda perfiles y datos en el almacenamiento local de este navegador. No ingreses contraseñas ni información personal real. Cerrar sesión no borra los perfiles guardados; en un equipo compartido, elimina los datos del sitio al terminar.
          </p>
        </div>

        {/* Lista de Usuarios (U1, U2, U3) */}
        <div className="p-5 overflow-y-auto space-y-3 flex-1 text-slate-800">
          {users.map((user) => {
            const isSelected = user.id === activeUserId;
            return (
              <div
                key={user.id}
                onClick={() => handleSelect(user)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelect(user);
                  }
                }}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left ${
                  isSelected
                    ? 'border-blue-700 bg-blue-50/80 shadow-md ring-2 ring-blue-300'
                    : 'border-slate-200 hover:border-blue-400 bg-white hover:bg-slate-50'
                }`}
                aria-selected={isSelected}
              >
                <div className="flex items-start gap-3.5">
                  <span className="text-3xl p-1.5 bg-white rounded-xl shadow-xs border border-slate-200 shrink-0" role="img" aria-label="Avatar">
                    {user.avatar || '👤'}
                  </span>
                  
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-base text-slate-900">
                        {user.nombres}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-xs font-black bg-blue-100 text-blue-900 border border-blue-200">
                        {user.perfilTitulo}
                      </span>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-black bg-blue-800 text-white">
                          <Check className="w-3 h-3" /> En sesión
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-700 font-medium leading-relaxed">
                      {user.perfilDescripcion}
                    </p>

                    <div className="flex items-center gap-2 text-xs text-slate-700 pt-0.5">
                      <span className="font-bold">C.I.:</span> {user.cedula}
                      <span>•</span>
                      <span className="font-medium">{user.universidad}</span>
                    </div>
                  </div>
                </div>

                <div className="sm:self-center shrink-0">
                  <button
                    type="button"
                    tabIndex={-1}
                    className={`touch-target-min w-full sm:w-auto px-4 py-2 rounded-xl font-bold text-xs border transition-all ${
                      isSelected
                        ? 'bg-blue-800 text-white border-blue-950'
                        : 'bg-white text-blue-900 border-blue-300 hover:bg-blue-50'
                    }`}
                  >
                    {isSelected ? 'Activo' : 'Iniciar Sesión'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pie */}
        <div className="p-4 bg-slate-100 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="touch-target-min px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs"
          >
            Cerrar
          </button>
        </div>

      </div>
    </div>
  );
}
