import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { playAccessibilityTone } from '../utils/accessiblePdf';

const STORAGE_KEY = 'tramiteclaro_accessibility_settings_v2';
const LEGACY_STORAGE_KEY = 'tramiteclaro_accessibility_settings_v1';

const DEFAULT_SETTINGS = {
  textSize: 'normal',        // 'normal' (100%), 'large' (115%), 'xlarge' (130%)
  theme: 'standard',         // 'standard', 'high-contrast', 'grayscale', 'daltonism'
  spacing: false,            // boolean: line-height 1.8, increased letter spacing
  plainLanguage: true,       // boolean: simple explanations and visible examples
  focusHighlight: false,     // boolean: thick focus outlines & link underlines
  readingGuide: false,       // boolean: horizontal reading guide bar for cognitive focus
  reducedMotion: false,
  soundAlerts: true,         // boolean: señal sonora opcional de error/éxito (RF-19, RF-20, WCAG 3.3.1)
  muteAssistantVoice: false, // boolean: silenciar voz sintetizada propia si lector de pantalla está activo (RF-24, WCAG 1.4.2)
  keyboardShortcuts: true    // boolean: activar/desactivar atajos de teclado (RF-22, WCAG 2.1.4)
};

const AccessibilityContext = createContext(null);

export function AccessibilityProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.warn('No se pudo cargar la configuración de accesibilidad de localStorage:', e);
    }
    return DEFAULT_SETTINGS;
  });

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentlySpeakingText, setCurrentlySpeakingText] = useState('');
  const [readingGuideY, setReadingGuideY] = useState(200);
  const [announcement, setAnnouncement] = useState('');
  const [assertiveAnnouncement, setAssertiveAnnouncement] = useState('');

  // Persistir en localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (e) {
      console.warn('Error al guardar en localStorage:', e);
    }
  }, [settings]);

  // Aplicar clases y atributos en el DOM en tiempo real
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-text-size', settings.textSize);
    root.setAttribute('data-theme', settings.theme);
    root.setAttribute('data-spacing', settings.spacing ? 'true' : 'false');
    root.setAttribute('data-focus-highlight', settings.focusHighlight ? 'true' : 'false');
    root.setAttribute('data-plain-language', settings.plainLanguage ? 'true' : 'false');
    root.setAttribute('data-reduced-motion', settings.reducedMotion ? 'true' : 'false');
  }, [settings]);

  // Manejo de la guía de lectura cognitiva con el puntero
  useEffect(() => {
    if (!settings.readingGuide) return;
    const handleMouseMove = (e) => {
      setReadingGuideY(e.clientY - 16);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [settings.readingGuide]);

  // Notificador ARIA en vivo (polite o assertive para errores RF-25 y carga RF-23)
  const announceToScreenReader = useCallback((message, priority = 'polite') => {
    if (!message) return;
    if (priority === 'assertive') {
      setAssertiveAnnouncement('');
      setTimeout(() => setAssertiveAnnouncement(message), 40);
    } else {
      setAnnouncement('');
      setTimeout(() => setAnnouncement(message), 40);
    }
  }, []);

  // Señal sonora opcional (RF-19, RF-20)
  const playSoundAlert = useCallback((type = 'success') => {
    if (!settings.soundAlerts) return;
    playAccessibilityTone(type);
  }, [settings.soundAlerts]);

  // Text to Speech nativo (window.speechSynthesis)
  const stopSpeech = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setCurrentlySpeakingText('');
    }
  }, []);

  /**
   * Lee texto en voz alta respetando RF-24:
   * Si muteAssistantVoice está activo (modo lector de pantalla), NO emite voz sintetizada propia
   * a menos que se pase { force: true } (por ejemplo, cuando el usuario pide escuchar su OTP).
   */
  const speakText = useCallback((text, options = {}) => {
    const { force = false, rate = 0.95 } = options;

    if (!text || text.trim() === '') return;

    if (settings.muteAssistantVoice && !force) {
      announceToScreenReader(text, 'polite');
      return;
    }

    if (!('speechSynthesis' in window)) {
      announceToScreenReader(text, 'polite');
      return;
    }

    window.speechSynthesis.cancel();

    const cleanText = text.replace(/<[^>]*>?/gm, ' ');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'es-EC';
    utterance.rate = rate;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const spanishVoice = voices.find(v => v.lang.startsWith('es')) || null;
    if (spanishVoice) {
      utterance.voice = spanishVoice;
    }

    utterance.onstart = () => {
      setIsSpeaking(true);
      setCurrentlySpeakingText(cleanText);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setCurrentlySpeakingText('');
    };

    utterance.onerror = (e) => {
      console.warn('Error en SpeechSynthesis:', e);
      setIsSpeaking(false);
      setCurrentlySpeakingText('');
    };

    window.speechSynthesis.speak(utterance);
  }, [settings.muteAssistantVoice, announceToScreenReader]);

  // Restablecer ajustes
  const resetAccessibility = useCallback(() => {
    stopSpeech();
    setSettings(DEFAULT_SETTINGS);
    announceToScreenReader('Ajustes de accesibilidad restablecidos a los valores predeterminados.');
  }, [stopSpeech, announceToScreenReader]);

  // Actualizadores individuales
  const setTextSize = (textSize) => {
    setSettings(prev => ({ ...prev, textSize }));
    const labels = { normal: '100% normal', large: '115% grande', xlarge: '130% extra grande' };
    announceToScreenReader(`Tamaño de texto cambiado a ${labels[textSize] || textSize}`);
  };

  const setTheme = (theme) => {
    setSettings(prev => ({ ...prev, theme }));
    const labels = {
      'standard': 'estándar limpio',
      'high-contrast': 'alto contraste oscuro con amarillo',
      'grayscale': 'escala de grises',
      'daltonism': 'filtro para daltonismo'
    };
    announceToScreenReader(`Contraste cambiado a modo ${labels[theme] || theme}`);
  };

  const toggleSpacing = () => {
    setSettings(prev => {
      const next = !prev.spacing;
      announceToScreenReader(next ? 'Espaciado aumentado activado' : 'Espaciado normal activado');
      return { ...prev, spacing: next };
    });
  };

  const togglePlainLanguage = () => {
    setSettings(prev => {
      const next = !prev.plainLanguage;
      announceToScreenReader(next ? 'Modo lenguaje claro y ejemplos activado' : 'Modo lenguaje claro desactivado');
      return { ...prev, plainLanguage: next };
    });
  };

  const toggleFocusHighlight = () => {
    setSettings(prev => {
      const next = !prev.focusHighlight;
      announceToScreenReader(next ? 'Resaltado de foco reforzado activado' : 'Resaltado de foco desactivado');
      return { ...prev, focusHighlight: next };
    });
  };

  const toggleReadingGuide = () => {
    setSettings(prev => {
      const next = !prev.readingGuide;
      announceToScreenReader(next ? 'Guía de lectura visual activada' : 'Guía de lectura visual desactivada');
      return { ...prev, readingGuide: next };
    });
  };

  const toggleReducedMotion = () => {
    setSettings((previous) => {
      const next = !previous.reducedMotion;
      announceToScreenReader(next ? 'Reducir animaciones activado' : 'Reducir animaciones desactivado');
      return { ...previous, reducedMotion: next };
    });
  };

  const toggleSoundAlerts = () => {
    setSettings(prev => {
      const next = !prev.soundAlerts;
      announceToScreenReader(next ? 'Alertas sonoras de error y éxito activadas' : 'Alertas sonoras desactivadas');
      return { ...prev, soundAlerts: next };
    });
  };

  const toggleMuteAssistantVoice = () => {
    setSettings(prev => {
      const next = !prev.muteAssistantVoice;
      if (next) stopSpeech();
      announceToScreenReader(
        next
          ? 'Modo compatible con lector de pantalla activado: voz propia del asistente silenciada'
          : 'Voz sintetizada del asistente reactivada'
      );
      return { ...prev, muteAssistantVoice: next };
    });
  };

  const toggleKeyboardShortcuts = () => {
    setSettings(prev => {
      const next = !prev.keyboardShortcuts;
      announceToScreenReader(next ? 'Atajos de teclado activados' : 'Atajos de teclado desactivados');
      return { ...prev, keyboardShortcuts: next };
    });
  };

  const applyPreferences = useCallback((prefs) => {
    if (!prefs) return;
    setSettings(prev => ({
      ...prev,
      textSize: prefs.textSize || prev.textSize,
      theme: prefs.theme || prev.theme,
      spacing: prefs.spacing !== undefined ? prefs.spacing : prev.spacing,
      plainLanguage: prefs.plainLanguage !== undefined ? prefs.plainLanguage : prev.plainLanguage,
      focusHighlight: prefs.focusHighlight !== undefined ? prefs.focusHighlight : prev.focusHighlight,
      reducedMotion: prefs.reducedMotion !== undefined ? prefs.reducedMotion : prev.reducedMotion,
      soundAlerts: prefs.soundAlerts !== undefined ? prefs.soundAlerts : prev.soundAlerts,
      muteAssistantVoice: prefs.muteAssistantVoice !== undefined ? prefs.muteAssistantVoice : prev.muteAssistantVoice
    }));
    announceToScreenReader('Preferencias de accesibilidad del perfil aplicadas con éxito.');
  }, [announceToScreenReader]);

  // Atajos de teclado accesibles globales
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (settings.keyboardShortcuts) {
        if (e.altKey && (e.key === 'a' || e.key === 'A')) {
          e.preventDefault();
          setIsMenuOpen(prev => !prev);
        }
        if (e.altKey && (e.key === 'r' || e.key === 'R')) {
          e.preventDefault();
          resetAccessibility();
        }
      }
      if (e.key === 'Escape') {
        if (isMenuOpen) setIsMenuOpen(false);
        if (isSpeaking) stopSpeech();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settings.keyboardShortcuts, isMenuOpen, isSpeaking, resetAccessibility, stopSpeech]);

  return (
    <AccessibilityContext.Provider
      value={{
        settings,
        setTextSize,
        setTheme,
        toggleSpacing,
        togglePlainLanguage,
        toggleFocusHighlight,
        toggleReadingGuide,
        toggleReducedMotion,
        toggleSoundAlerts,
        toggleMuteAssistantVoice,
        toggleKeyboardShortcuts,
        resetAccessibility,
        applyPreferences,
        isMenuOpen,
        setIsMenuOpen,
        isSpeaking,
        currentlySpeakingText,
        speakText,
        stopSpeech,
        playSoundAlert,
        announceToScreenReader
      }}
    >
      {/* Guía visual de lectura para atención cognitiva */}
      {settings.readingGuide && (
        <div
          className="reading-guide-line"
          style={{ top: `${readingGuideY}px` }}
          aria-hidden="true"
        />
      )}

      {/* Regiones ARIA Live para anunciar cambios (polite) y errores críticos (assertive) */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
      <div className="sr-only" role="alert" aria-live="assertive" aria-atomic="true">
        {assertiveAnnouncement}
      </div>

      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error('useAccessibility debe usarse dentro de un AccessibilityProvider');
  }
  return context;
}
