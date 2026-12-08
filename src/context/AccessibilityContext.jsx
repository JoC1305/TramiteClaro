import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'tramiteclaro_accessibility_settings_v1';

const DEFAULT_SETTINGS = {
  textSize: 'normal',       // 'normal' (100%), 'large' (115%), 'xlarge' (130%)
  theme: 'standard',        // 'standard', 'high-contrast', 'grayscale', 'daltonism'
  spacing: false,           // boolean: line-height 1.8, increased letter spacing
  plainLanguage: true,      // boolean: simple explanations and visible examples
  focusHighlight: false,    // boolean: thick focus outlines & link underlines
  readingGuide: false,      // boolean: horizontal reading guide bar for cognitive focus
  reducedMotion: false
};

const AccessibilityContext = createContext(null);

export function AccessibilityProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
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

    // 1. Tamaño del texto
    root.setAttribute('data-text-size', settings.textSize);

    // 2. Tema / Contraste
    root.setAttribute('data-theme', settings.theme);

    // 3. Espaciado aumentado
    root.setAttribute('data-spacing', settings.spacing ? 'true' : 'false');

    // 4. Resaltado de foco
    root.setAttribute('data-focus-highlight', settings.focusHighlight ? 'true' : 'false');

    // 5. Modo lenguaje claro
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

  // Notificador ARIA en vivo
  const announceToScreenReader = useCallback((message) => {
    setAnnouncement('');
    setTimeout(() => {
      setAnnouncement(message);
    }, 50);
  }, []);

  // Text to Speech nativo (window.speechSynthesis)
  const stopSpeech = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setCurrentlySpeakingText('');
    }
  }, []);

  const speakText = useCallback((text) => {
    if (!('speechSynthesis' in window)) {
      alert('Tu navegador no soporta lectura de texto en voz alta.');
      return;
    }

    // Cancelar cualquier audio anterior
    window.speechSynthesis.cancel();

    if (!text || text.trim() === '') return;

    const cleanText = text.replace(/<[^>]*>?/gm, ' ');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'es-EC';
    utterance.rate = 0.95; // ritmo claro y pausado para comprensión cognitiva
    utterance.pitch = 1.0;

    // Intentar buscar una voz en español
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
    announceToScreenReader('Iniciando lectura en voz alta.');
  }, [announceToScreenReader]);

  // Restablecer ajustes
  const resetAccessibility = useCallback(() => {
    stopSpeech();
    setSettings(DEFAULT_SETTINGS);
    announceToScreenReader('Ajustes de accesibilidad restablecidos a los valores predeterminados.');
  }, [stopSpeech, announceToScreenReader]);

  // Actualizadores individuales
  const setTextSize = (textSize) => {
    setSettings(prev => ({ ...prev, textSize }));
    const labels = { normal: '100% normal', large: '150% grande', xlarge: '200% muy grande' };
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
    setSettings(prev => {
      const next = !prev.reducedMotion;
      announceToScreenReader(next ? 'Reducir animaciones activado' : 'Reducir animaciones desactivado');
      return { ...prev, reducedMotion: next };
    });
  };

  const applyPreferences = useCallback((prefs) => {
    if (!prefs) return;
    setSettings(() => ({
      ...DEFAULT_SETTINGS,
      textSize: prefs.textSize || DEFAULT_SETTINGS.textSize,
      theme: prefs.theme || DEFAULT_SETTINGS.theme,
      spacing: prefs.spacing !== undefined ? prefs.spacing : DEFAULT_SETTINGS.spacing,
      plainLanguage: prefs.plainLanguage !== undefined ? prefs.plainLanguage : DEFAULT_SETTINGS.plainLanguage,
      focusHighlight: prefs.focusHighlight !== undefined ? prefs.focusHighlight : DEFAULT_SETTINGS.focusHighlight
    }));
    announceToScreenReader('Preferencias de accesibilidad del perfil aplicadas con éxito.');
  }, [announceToScreenReader]);

  // Atajos de teclado accesibles globales
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Alt + A: Abrir o cerrar menú de accesibilidad
      if (e.altKey && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        setIsMenuOpen(prev => !prev);
      }
      // Alt + R: Restablecer accesibilidad
      if (e.altKey && (e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        resetAccessibility();
      }
      // Escape: Cerrar menú si está abierto o detener lectura
      if (e.key === 'Escape') {
        if (isMenuOpen) {
          setIsMenuOpen(false);
        }
        if (isSpeaking) {
          stopSpeech();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen, isSpeaking, resetAccessibility, stopSpeech]);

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
        resetAccessibility,
        applyPreferences,
        isMenuOpen,
        setIsMenuOpen,
        isSpeaking,
        currentlySpeakingText,
        speakText,
        stopSpeech,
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

      {/* Región ARIA Live para anunciar cambios a lectores de pantalla */}
      <div
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {announcement}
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
