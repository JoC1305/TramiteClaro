import React, { useState } from 'react';
import { 
  Accessibility, 
  Volume2, 
  VolumeX, 
  ChevronDown, 
  CheckCircle2, 
  LogOut,
  Menu,
  X,
  FileText,
  User
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { useUser } from '../context/UserContext';

export function Header({ currentView, onNavigate, onLogout }) {
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { 
    isMenuOpen, 
    setIsMenuOpen, 
    settings, 
    isSpeaking, 
    stopSpeech, 
    speakText 
  } = useAccessibility();
  
  const { activeUser, isAutoSaving, lastSavedTime } = useUser();

  const activeAdjustmentsCount = [
    settings.textSize !== 'normal',
    settings.theme !== 'standard',
    settings.spacing,
    !settings.plainLanguage,
    settings.focusHighlight,
    settings.readingGuide
  ].filter(Boolean).length;

  const handleReadHeader = () => {
    if (isSpeaking) {
      stopSpeech();
    } else {
      speakText(`Estás en TrámiteClaro, asistente accesible para trámites públicos. Usuario en sesión: ${activeUser.nombres}. Pulsa Alt más A para abrir los ajustes de accesibilidad.`);
    }
  };

  const navItems = [
    { key: 'dashboard', label: 'Catálogo de Trámites', icon: FileText },
    { key: 'ficha', label: 'Mi Ficha de Inclusión', icon: User },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white border-b-2 border-slate-200 shadow-xs transition-colors duration-200">
      {/* Enlace de salto accesible para lectores de pantalla y teclado (WCAG 2.4.1) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-3 focus:bg-amber-400 focus:text-black focus:font-extrabold focus:rounded-xl focus:shadow-xl focus:outline-none focus:ring-4 focus:ring-blue-600"
      >
        Saltar al contenido principal (Skip to content)
      </a>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-3">
          
          {/* Logo y Nombre Institucional */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="flex items-center gap-3 text-left focus:outline-none focus:ring-2 focus:ring-blue-600 rounded-xl"
              aria-label="TrámiteClaro - Ir a inicio"
            >
              <div className="w-12 h-12 rounded-2xl bg-blue-800 text-white flex items-center justify-center shadow-sm font-black text-2xl tracking-tighter" aria-hidden="true">
                TC
              </div>
              <div>
                <span className="text-2xl font-black tracking-tight text-blue-900 leading-none">
                  Trámite<span className="text-teal-600">Claro</span>
                </span>
                <p className="text-[11px] text-slate-700 font-extrabold uppercase tracking-wider mt-0.5 hidden sm:block">
                  Asistente Accesible de Trámites Públicos
                </p>
              </div>
            </button>
          </div>

          {/* Navegación Principal y Acciones */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Pestañas de Navegación — solo visible en pantallas grandes */}
            <nav aria-label="Navegación principal del portal" className="hidden lg:flex items-center gap-1.5 mr-2">
              {navItems.map(item => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onNavigate(item.key)}
                  className={`touch-target-min px-3 py-2 rounded-xl text-xs font-black transition-all ${
                    currentView === item.key || (item.key === 'dashboard' && currentView === 'tramite')
                      ? 'bg-blue-100 text-blue-950 border border-blue-300'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {/* Botón rápido de Lectura en Voz Alta */}
            <button
              onClick={handleReadHeader}
              type="button"
              className={`touch-target-min px-3 py-2 rounded-xl font-bold text-xs border flex items-center gap-1.5 transition-all ${
                isSpeaking 
                  ? 'bg-amber-400 text-black border-amber-500 shadow-md animate-pulse ring-2 ring-black font-black' 
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
              }`}
              title={isSpeaking ? 'Detener lectura en voz alta (Esc)' : 'Escuchar presentación de la página'}
              aria-label={isSpeaking ? 'Detener lectura en voz alta' : 'Escuchar presentación'}
            >
              {isSpeaking ? (
                <>
                  <VolumeX className="w-4 h-4 text-black" aria-hidden="true" />
                  <span className="hidden md:inline">Detener Audio</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-blue-700" aria-hidden="true" />
                  <span className="hidden md:inline">Escuchar</span>
                </>
              )}
            </button>

            {/* Usuario en Sesión */}
            <div className="relative hidden sm:block">
              <button
                onClick={() => setIsAccountOpen((open) => !open)}
                type="button"
                className="touch-target-min flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 hover:bg-blue-50 border-2 border-slate-300 hover:border-blue-500 text-slate-900 transition-all text-left"
                aria-label={`Usuario en sesión: ${activeUser.nombres}. Ver información de cuenta.`}
                aria-expanded={isAccountOpen}
                aria-haspopup="dialog"
              >
                <span className="text-xl leading-none" role="img" aria-label="Avatar de usuario">
                  {activeUser.avatar || '👤'}
                </span>
                <div className="hidden md:block">
                  <span className="block text-xs font-black leading-tight truncate max-w-[140px]">
                    {activeUser.nombres.split(' ')[0]} {activeUser.nombres.split(' ')[1] || ''}
                  </span>
                  <span className="block text-[11px] text-slate-700 font-semibold truncate max-w-[140px]">
                    {activeUser.perfilTitulo || 'Usuario registrado'}
                  </span>
                </div>
                <ChevronDown className="w-4 h-4 text-slate-700 ml-0.5" aria-hidden="true" />
              </button>
              {isAccountOpen && (
                <section role="dialog" aria-label="Información de la cuenta" className="absolute right-0 top-full mt-2 z-50 w-72 rounded-2xl border-2 border-slate-200 bg-white shadow-xl p-4 space-y-3">
                  <div><h2 className="font-black text-slate-900">Tu cuenta</h2><p className="text-sm text-slate-700">Sesión actual</p></div>
                  <dl className="space-y-2 text-sm">
                    <div><dt className="font-bold text-slate-600">Nombre</dt><dd className="text-slate-900">{activeUser.nombres}</dd></div>
                    <div><dt className="font-bold text-slate-600">Correo</dt><dd className="text-slate-900 break-all">{activeUser.correo}</dd></div>
                    <div><dt className="font-bold text-slate-600">Cédula</dt><dd className="text-slate-900">{activeUser.cedula}</dd></div>
                    {activeUser.telefono && <div><dt className="font-bold text-slate-600">Teléfono</dt><dd className="text-slate-900">{activeUser.telefono}</dd></div>}
                  </dl>
                  <button type="button" onClick={onLogout} className="touch-target-min w-full rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black flex items-center justify-center gap-2 px-4 py-2.5">
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>Cerrar sesión</span>
                  </button>
                </section>
              )}
            </div>

            {/* Menú de Accesibilidad Global */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              type="button"
              className={`touch-target-min px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm flex items-center gap-2 border-2 transition-all shadow-sm ${
                isMenuOpen
                  ? 'bg-amber-400 text-black border-black ring-4 ring-amber-300'
                  : 'bg-blue-800 hover:bg-blue-900 text-white border-blue-950'
              }`}
              aria-haspopup="dialog"
              aria-expanded={isMenuOpen}
              aria-controls="accessibility-drawer"
              title="Abrir menú de accesibilidad (Atajo: Alt + A)"
            >
              <Accessibility className="w-5 h-5" aria-hidden="true" />
              <span className="hidden sm:inline">Accesibilidad</span>
              {activeAdjustmentsCount > 0 && (
                <span 
                  className="w-5 h-5 rounded-full bg-amber-400 text-black font-black text-xs flex items-center justify-center border border-black"
                  aria-label={`${activeAdjustmentsCount} ajustes de accesibilidad activos`}
                >
                  {activeAdjustmentsCount}
                </span>
              )}
              <span className="hidden xl:inline text-[11px] opacity-80 font-normal">(Alt+A)</span>
            </button>

            {/* Botón hamburguesa — solo visible en pantallas pequeñas */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(open => !open)}
              className="lg:hidden touch-target-min p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 text-slate-800"
              aria-label={isMobileMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
            </button>

          </div>
        </div>
      </div>

      {/* Menú móvil desplegable */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-t-2 border-slate-200 bg-white shadow-lg">
          <div className="max-w-7xl mx-auto px-4 py-3 space-y-2">

            {/* ── Tarjeta del usuario activo (prominente en móvil) ── */}
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-blue-50 border-2 border-blue-200">
              <span className="text-3xl shrink-0 w-12 h-12 flex items-center justify-center bg-white rounded-xl border border-blue-200 shadow-sm" role="img" aria-label="Avatar">
                {activeUser.avatar || '👤'}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-black text-slate-900 truncate">{activeUser.nombres}</p>
                <p className="text-[11px] text-slate-600 font-semibold truncate">{activeUser.correo}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`inline-block w-2 h-2 rounded-full ${activeUser.tieneDiscapacidad === 'si' ? 'bg-amber-500' : 'bg-emerald-500'}`} aria-hidden="true" />
                  <span className="text-[10px] font-bold text-slate-500">
                    {activeUser.perfilTitulo || 'Usuario registrado'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { onLogout(); setIsMobileMenuOpen(false); }}
                className="touch-target-min px-3 py-2 rounded-xl bg-blue-800 text-white font-black text-xs flex items-center gap-1.5 shrink-0"
                aria-label="Cerrar sesión"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Salir</span>
              </button>
            </div>

            {/* ── Navegación ── */}
            <nav aria-label="Navegación principal móvil" className="space-y-1">
              {navItems.map(item => {
                const Icon = item.icon;
                const isActive = currentView === item.key || (item.key === 'dashboard' && currentView === 'tramite');
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => { onNavigate(item.key); setIsMobileMenuOpen(false); }}
                    className={`touch-target-min w-full text-left px-4 py-3 rounded-xl flex items-center gap-3 font-black text-sm transition-all ${
                      isActive
                        ? 'bg-blue-100 text-blue-950 border-2 border-blue-300'
                        : 'text-slate-800 hover:bg-slate-100 border-2 border-transparent'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                    {isActive && <CheckCircle2 className="w-4 h-4 text-blue-700 ml-auto" aria-hidden="true" />}
                  </button>
                );
              })}
            </nav>

          </div>
        </div>
      )}
    </header>
  );
}
