import React, { useEffect, useRef } from 'react';
import {
  X,
  RotateCcw,
  Type,
  Sun,
  Moon,
  Eye,
  AlignJustify,
  HelpCircle,
  Volume2,
  VolumeX,
  Keyboard,
  MousePointer,
  Maximize2,
  ShieldCheck,
  Brain,
  Ear,
  Accessibility,
  Bell
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';

export function AccessibilityMenu() {
  const {
    isMenuOpen,
    setIsMenuOpen,
    settings,
    setTextSize,
    setTheme,
    toggleSpacing,
    togglePlainLanguage,
    toggleReducedMotion,
    toggleFocusHighlight,
    toggleReadingGuide,
    toggleSoundAlerts,
    toggleMuteAssistantVoice,
    toggleKeyboardShortcuts,
    resetAccessibility,
    isSpeaking,
    speakText,
    stopSpeech
  } = useAccessibility();

  const closeButtonRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (isMenuOpen && closeButtonRef.current) {
      setTimeout(() => closeButtonRef.current.focus(), 50);
    }
  }, [isMenuOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isMenuOpen) {
        setIsMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen, setIsMenuOpen]);

  if (!isMenuOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm transition-opacity duration-200"
      aria-modal="true"
      role="dialog"
      aria-labelledby="accessibility-menu-title"
      id="accessibility-drawer"
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsMenuOpen(false);
      }}
    >
      <div
        ref={panelRef}
        className="w-full max-w-md sm:max-w-xl bg-white h-full shadow-2xl overflow-y-auto flex flex-col border-l-4 border-blue-800 transition-colors duration-200"
      >
        {/* Cabecera del Panel */}
        <div className="p-5 bg-blue-900 text-white flex items-center justify-between border-b-2 border-blue-950">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-black flex items-center justify-center font-bold">
              <Accessibility className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 id="accessibility-menu-title" className="text-xl font-black leading-tight">
                Menú de Accesibilidad Universal
              </h2>
              <p className="text-xs text-blue-100 font-medium">
                Personaliza la pantalla según tus necesidades de lectura y navegación
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            onClick={() => setIsMenuOpen(false)}
            type="button"
            className="touch-target-min w-11 h-11 rounded-xl bg-blue-800 hover:bg-blue-700 text-white flex items-center justify-center border border-blue-600 focus:outline-none focus:ring-4 focus:ring-amber-400 transition-all"
            aria-label="Cerrar panel de accesibilidad (Escape)"
            title="Cerrar (Escape)"
          >
            <X className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>

        {/* Contenido categorizado WCAG 2.2 */}
        <div className="p-6 space-y-6 flex-1 text-slate-800">
          {/* 1. CATEGORÍA VISUAL */}
          <div className="border-b-2 border-slate-200 pb-2">
            <span className="text-xs font-black uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>Categoría Visual — Perceptible</span>
            </span>
          </div>

          <section aria-labelledby="heading-text-size" className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Type className="w-5 h-5 text-blue-700" aria-hidden="true" />
                <h3 id="heading-text-size" className="font-black text-sm text-slate-900">
                  Tamaño de Texto (rem adaptable sin desborde)
                </h3>
              </div>
              <span className="text-[11px] font-black text-slate-700 uppercase">Texto</span>
            </div>

            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-labelledby="heading-text-size">
              <button
                type="button"
                onClick={() => setTextSize('normal')}
                role="radio"
                aria-checked={settings.textSize === 'normal'}
                className={`touch-target-min p-2.5 rounded-xl border-2 font-bold text-xs flex flex-col items-center justify-center transition-all ${
                  settings.textSize === 'normal'
                    ? 'bg-blue-800 text-white border-blue-950 ring-2 ring-blue-400'
                    : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                }`}
              >
                <span className="text-base font-black">A</span>
                <span className="mt-0.5">Normal (100%)</span>
              </button>

              <button
                type="button"
                onClick={() => setTextSize('large')}
                role="radio"
                aria-checked={settings.textSize === 'large'}
                className={`touch-target-min p-2.5 rounded-xl border-2 font-bold text-xs flex flex-col items-center justify-center transition-all ${
                  settings.textSize === 'large'
                    ? 'bg-blue-800 text-white border-blue-950 ring-2 ring-blue-400'
                    : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                }`}
              >
                <span className="text-lg font-black">A+</span>
                <span className="mt-0.5">Grande (150%)</span>
              </button>

              <button
                type="button"
                onClick={() => setTextSize('xlarge')}
                role="radio"
                aria-checked={settings.textSize === 'xlarge'}
                className={`touch-target-min p-2.5 rounded-xl border-2 font-bold text-xs flex flex-col items-center justify-center transition-all ${
                  settings.textSize === 'xlarge'
                    ? 'bg-blue-800 text-white border-blue-950 ring-2 ring-blue-400'
                    : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                }`}
              >
                <span className="text-xl font-black">A++</span>
                <span className="mt-0.5">Muy grande (200%)</span>
              </button>
            </div>
          </section>

          <section aria-labelledby="heading-contrast" className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sun className="w-5 h-5 text-blue-700" aria-hidden="true" />
                <h3 id="heading-contrast" className="font-black text-sm text-slate-900">
                  Contraste y Color
                </h3>
              </div>
              <span className="text-[11px] font-black text-slate-700">Relación ≥ 7:1</span>
            </div>

            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-labelledby="heading-contrast">
              <button
                type="button"
                onClick={() => setTheme('standard')}
                role="radio"
                aria-checked={settings.theme === 'standard'}
                className={`touch-target-min p-3 rounded-xl border-2 font-bold text-xs flex items-center gap-2 transition-all ${
                  settings.theme === 'standard'
                    ? 'bg-blue-800 text-white border-blue-950 ring-2 ring-blue-400'
                    : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                }`}
              >
                <Sun className="w-4 h-4" aria-hidden="true" />
                <span>Estándar</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme('high-contrast')}
                role="radio"
                aria-checked={settings.theme === 'high-contrast'}
                className={`touch-target-min p-3 rounded-xl border-2 font-bold text-xs flex items-center gap-2 transition-all ${
                  settings.theme === 'high-contrast'
                    ? 'bg-black text-amber-300 border-amber-400 ring-4 ring-amber-300'
                    : 'bg-black text-white hover:bg-slate-900 border-amber-400'
                }`}
              >
                <Moon className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span>Alto Contraste</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme('grayscale')}
                role="radio"
                aria-checked={settings.theme === 'grayscale'}
                className={`touch-target-min p-3 rounded-xl border-2 font-bold text-xs flex items-center gap-2 transition-all ${
                  settings.theme === 'grayscale'
                    ? 'bg-slate-700 text-white border-slate-900'
                    : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                }`}
              >
                <span className="w-3.5 h-3.5 rounded-full bg-slate-400 border border-black" aria-hidden="true" />
                <span>Escala de Grises</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme('daltonism')}
                role="radio"
                aria-checked={settings.theme === 'daltonism'}
                className={`touch-target-min p-3 rounded-xl border-2 font-bold text-xs flex items-center gap-2 transition-all ${
                  settings.theme === 'daltonism'
                    ? 'bg-blue-800 text-white border-blue-950'
                    : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                }`}
              >
                <Eye className="w-4 h-4" aria-hidden="true" />
                <span>Filtro Daltonismo</span>
              </button>
            </div>
          </section>

          {/* 2. CATEGORÍA COGNITIVA */}
          <div className="border-b-2 border-slate-200 pb-2 pt-2">
            <span className="text-xs font-black uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
              <Brain className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>Categoría Cognitiva — Comprensible</span>
            </span>
          </div>

          <section className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-blue-700" aria-hidden="true" />
                <h3 className="font-black text-sm text-slate-900">
                  Lenguaje Claro y Ejemplos Contextuales
                </h3>
              </div>
              <p className="text-xs text-slate-700 font-medium">
                Elimina tecnicismos burocráticos y muestra guías prácticas bajo cada campo.
              </p>
            </div>
            <button
              type="button"
              onClick={togglePlainLanguage}
              role="switch"
              aria-checked={settings.plainLanguage}
              className={`touch-target-min relative inline-flex h-8 w-14 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                settings.plainLanguage ? 'bg-blue-800' : 'bg-slate-300'
              }`}
              aria-label="Activar modo lenguaje claro"
            >
              <span className={`pointer-events-none inline-block h-7 w-7 rounded-full bg-white shadow transition transform ${settings.plainLanguage ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </section>

          <section className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <AlignJustify className="w-5 h-5 text-blue-700" aria-hidden="true" />
                <h3 className="font-black text-sm text-slate-900">
                  Mayor Espaciado e Interlineado (1.8)
                </h3>
              </div>
              <p className="text-xs text-slate-700 font-medium">
                Aumenta separación entre líneas y letras para facilitar lectura sin fatiga.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleSpacing}
              role="switch"
              aria-checked={settings.spacing}
              className={`touch-target-min relative inline-flex h-8 w-14 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                settings.spacing ? 'bg-blue-800' : 'bg-slate-300'
              }`}
              aria-label="Activar mayor espaciado"
            >
              <span className={`pointer-events-none inline-block h-7 w-7 rounded-full bg-white shadow transition transform ${settings.spacing ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </section>

          <section className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Accessibility className="w-5 h-5 text-blue-700" aria-hidden="true" />
                <h3 className="font-black text-sm text-slate-900">Reducir movimiento</h3>
              </div>
              <p className="text-xs text-slate-700 font-medium">
                Reduce animaciones y transiciones de la interfaz.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleReducedMotion}
              role="switch"
              aria-checked={settings.reducedMotion}
              className={`touch-target-min relative inline-flex h-8 w-14 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                settings.reducedMotion ? 'bg-blue-800' : 'bg-slate-300'
              }`}
              aria-label="Activar reducción de movimiento"
            >
              <span className={`pointer-events-none inline-block h-7 w-7 rounded-full bg-white shadow transition transform ${settings.reducedMotion ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </section>

          <section className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Maximize2 className="w-5 h-5 text-blue-700" aria-hidden="true" />
                <h3 className="font-black text-sm text-slate-900">
                  Regla Guía de Lectura
                </h3>
              </div>
              <p className="text-xs text-slate-700 font-medium">
                Franja horizontal que acompaña el cursor para no perder el renglón.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleReadingGuide}
              role="switch"
              aria-checked={settings.readingGuide}
              className={`touch-target-min relative inline-flex h-8 w-14 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                settings.readingGuide ? 'bg-blue-800' : 'bg-slate-300'
              }`}
              aria-label="Activar regla guía de lectura"
            >
              <span className={`pointer-events-none inline-block h-7 w-7 rounded-full bg-white shadow transition transform ${settings.readingGuide ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </section>

          {/* 3. CATEGORÍA AUDITIVA (WCAG 1.4.2, 3.3.1 — RF-19, RF-20, RF-24) */}
          <div className="border-b-2 border-slate-200 pb-2 pt-2">
            <span className="text-xs font-black uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
              <Ear className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>Categoría Auditiva — Perceptible y Control de Audio</span>
            </span>
          </div>

          {/* Silenciar voz propia del asistente (RF-24 / WCAG 1.4.2) */}
          <section className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <VolumeX className="w-5 h-5 text-blue-700" aria-hidden="true" />
                <h3 className="font-black text-sm text-slate-900">
                  Silenciar voz del asistente (Modo Lector de Pantalla)
                </h3>
              </div>
              <p className="text-xs text-slate-700 font-medium">
                Evita que la voz propia del asistente se cruce con tu lector de pantalla.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleMuteAssistantVoice}
              role="switch"
              aria-checked={settings.muteAssistantVoice}
              className={`touch-target-min relative inline-flex h-8 w-14 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                settings.muteAssistantVoice ? 'bg-blue-800' : 'bg-slate-300'
              }`}
              aria-label="Silenciar la voz del asistente para usar con lector de pantalla"
            >
              <span className={`pointer-events-none inline-block h-7 w-7 rounded-full bg-white shadow transition transform ${settings.muteAssistantVoice ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </section>

          {/* Alertas sonoras opcionales de error y éxito (RF-19, RF-20 / WCAG 3.3.1) */}
          <section className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-blue-700" aria-hidden="true" />
                <h3 className="font-black text-sm text-slate-900">
                  Alertas sonoras opcionales de error y éxito
                </h3>
              </div>
              <p className="text-xs text-slate-700 font-medium">
                Emite un tono breve y suave al detectar un error o confirmar un envío.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleSoundAlerts}
              role="switch"
              aria-checked={settings.soundAlerts}
              className={`touch-target-min relative inline-flex h-8 w-14 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                settings.soundAlerts ? 'bg-blue-800' : 'bg-slate-300'
              }`}
              aria-label="Activar alertas sonoras opcionales de error y éxito"
            >
              <span className={`pointer-events-none inline-block h-7 w-7 rounded-full bg-white shadow transition transform ${settings.soundAlerts ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </section>

          <section aria-labelledby="heading-tts" className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className="w-5 h-5 text-blue-700" aria-hidden="true" />
                <h3 id="heading-tts" className="font-black text-sm text-slate-900">
                  Lectura en Voz Alta Nativa (TTS)
                </h3>
              </div>
              {isSpeaking && (
                <span className="text-xs font-black text-amber-950 bg-amber-400 px-2 py-0.5 rounded-full animate-pulse">
                  Reproduciendo
                </span>
              )}
            </div>
            <p className="text-xs text-slate-700 font-medium">
              Voz sintética del navegador para escuchar instrucciones y preguntas sin exigir lectura visual.
            </p>
            <button
              type="button"
              onClick={() => {
                if (isSpeaking) stopSpeech();
                else speakText('TrámiteClaro: sistema accesible para trámites públicos y universitarios.', { force: true });
              }}
              className={`touch-target-min w-full p-2.5 rounded-xl border-2 font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                isSpeaking ? 'bg-amber-400 text-black border-black font-black' : 'bg-blue-800 text-white border-blue-950'
              }`}
            >
              {isSpeaking ? (
                <>
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                  <span>Detener lectura</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                  <span>Probar voz sintética en español</span>
                </>
              )}
            </button>
          </section>

          {/* 4. CATEGORÍA MOTRIZ / TECLADO */}
          <div className="border-b-2 border-slate-200 pb-2 pt-2">
            <span className="text-xs font-black uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
              <Keyboard className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>Categoría Motriz — Operable</span>
            </span>
          </div>

          <section className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <MousePointer className="w-5 h-5 text-blue-700" aria-hidden="true" />
                <h3 className="font-black text-sm text-slate-900">
                  Resaltado de Foco y Enlaces (4px)
                </h3>
              </div>
              <p className="text-xs text-slate-700 font-medium">
                Muestra un contorno más visible en el elemento activo y subraya los enlaces.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleFocusHighlight}
              role="switch"
              aria-checked={settings.focusHighlight}
              className={`touch-target-min relative inline-flex h-8 w-14 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                settings.focusHighlight ? 'bg-blue-800' : 'bg-slate-300'
              }`}
              aria-label="Activar resaltado de foco reforzado"
            >
              <span className={`pointer-events-none inline-block h-7 w-7 rounded-full bg-white shadow transition transform ${settings.focusHighlight ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </section>

          {/* Atajos de teclado (WCAG 2.1.4 · RF-22) */}
          <section className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Keyboard className="w-5 h-5 text-blue-700" aria-hidden="true" />
                <h3 className="font-black text-sm text-slate-900">
                  Atajos de teclado rápidos (Alt+B, Alt+A)
                </h3>
              </div>
              <p className="text-xs text-slate-700 font-medium">
                Activa o desactiva los atajos de teclado para evitar pulsaciones accidentales.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleKeyboardShortcuts}
              role="switch"
              aria-checked={settings.keyboardShortcuts}
              className={`touch-target-min relative inline-flex h-8 w-14 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                settings.keyboardShortcuts ? 'bg-blue-800' : 'bg-slate-300'
              }`}
              aria-label="Activar o desactivar atajos de teclado"
            >
              <span className={`pointer-events-none inline-block h-7 w-7 rounded-full bg-white shadow transition transform ${settings.keyboardShortcuts ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </section>

          <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-xs text-blue-950 space-y-1.5">
            <p className="font-black flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-800" aria-hidden="true" />
              <span>Estándares de Portales Públicos Referenciados:</span>
            </p>
            <p className="text-[11px] text-blue-900">
              Inspirado en los portales públicos de accesibilidad del <strong>Ayuntamiento de Soto del Real (España)</strong> y el <strong>Gobierno de México (gob.mx)</strong>.
            </p>
          </div>
        </div>

        {/* Pie del Panel */}
        <div className="p-5 bg-slate-100 border-t-2 border-slate-300 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={resetAccessibility}
            className="touch-target-min flex-1 px-4 py-3 rounded-xl bg-white hover:bg-rose-50 border-2 border-slate-300 hover:border-rose-400 text-rose-700 font-black text-xs flex items-center justify-center gap-2 shadow-xs transition-all"
            title="Devuelve todos los ajustes a su estado original (Alt + R)"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Restablecer ajustes</span>
          </button>

          <button
            type="button"
            onClick={() => setIsMenuOpen(false)}
            className="touch-target-min px-6 py-3 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-xs shadow-xs"
          >
            Cerrar panel
          </button>
        </div>
      </div>
    </div>
  );
}
