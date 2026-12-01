import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Volume2,
  VolumeX,
  FileText,
  GraduationCap,
  Award,
  FileCheck,
  CreditCard,
  BookOpen,
  CheckCircle2,
  ArrowRight,
  HelpCircle,
  Sparkles,
  Keyboard,
  X
} from 'lucide-react';
import { TRAMITES_CATALOGO, GLOSARIO_BUROCRATICO } from '../data/tramitesData';
import { useAccessibility } from '../context/AccessibilityContext';
import { useUser } from '../context/UserContext';

const ICON_COMPONENTS = {
  GraduationCap,
  Award,
  FileCheck,
  CreditCard
};

export function DashboardTramites({ onSelectTramite }) {
  const { speakText, isSpeaking, stopSpeech, settings, announceToScreenReader } = useAccessibility();
  const { activeUser } = useUser();
  const [searchTerm, setSearchTerm] = useState('');
  const [isGlosarioOpen, setIsGlosarioOpen] = useState(false);
  const [tramiteAudioId, setTramiteAudioId] = useState(null);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchInputRef = useRef(null);

  // RF-22: Ubicar el foco automáticamente en la barra de búsqueda al ingresar al panel
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInputRef.current) {
        searchInputRef.current.focus();
        announceToScreenReader(
          `Panel de trámites cargado para ${activeUser?.nombres || 'usuario'}. Foco ubicado automáticamente en la barra de búsqueda. Escribe el trámite que buscas o pulsa Alt más B en cualquier momento para regresar al buscador.`,
          'polite'
        );
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [activeUser?.nombres, announceToScreenReader]);

  // RF-22 / WCAG 2.1.4: Atajo de teclado Alt + B (siempre activo si keyboardShortcuts=true) o '/'
  useEffect(() => {
    if (!settings.keyboardShortcuts) return;

    const handleKeyDown = (e) => {
      if (e.altKey && (e.key === 'b' || e.key === 'B')) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select?.();
        announceToScreenReader('Foco movido a la barra de búsqueda de trámites.', 'polite');
        return;
      }
      if (e.key === '/') {
        const tag = document.activeElement?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          e.preventDefault();
          searchInputRef.current?.focus();
          announceToScreenReader('Foco movido a la barra de búsqueda de trámites.', 'polite');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settings.keyboardShortcuts, announceToScreenReader]);

  // Filtrado de trámites en lenguaje natural (RF-03, RF-04)
  const filteredTramites = TRAMITES_CATALOGO.filter((t) => {
    const query = searchTerm.toLowerCase().trim();
    if (!query) return true;
    return (
      t.titulo.toLowerCase().includes(query) ||
      t.descripcionCorta.toLowerCase().includes(query) ||
      t.categoria.toLowerCase().includes(query) ||
      t.descripcionSencilla.toLowerCase().includes(query)
    );
  });

  const handlePlayAudioGuia = (tramite) => {
    if (isSpeaking && tramiteAudioId === tramite.id) {
      stopSpeech();
      setTramiteAudioId(null);
    } else {
      setTramiteAudioId(tramite.id);
      speakText(tramite.audioGuia, { force: true });
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. Encabezado Principal Accesible (H1) + Barra de Búsqueda con Foco Automático (RF-22) */}
      <section aria-labelledby="dashboard-heading" className="bg-white rounded-3xl border-2 border-slate-200 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-900 text-xs font-black uppercase tracking-wider border border-blue-200">
              <Sparkles className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
              <span>Plataforma Ciudadana de Trámites Accesibles</span>
            </div>

            <h1 id="dashboard-heading" className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Catálogo de Trámites Disponibles
            </h1>

            <p className="text-sm text-slate-700 font-medium max-w-2xl leading-relaxed">
              Selecciona el trámite que deseas realizar. Todos los procesos cuentan con asistencia paso a paso, lenguaje claro, extracción asistida de documentos y formatos adaptados.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsGlosarioOpen(true)}
              className="touch-target-min px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border-2 border-amber-300 text-amber-950 font-black text-xs flex items-center gap-2 shadow-xs transition-all"
              aria-haspopup="dialog"
              title="Abre el diccionario con palabras difíciles explicadas de forma sencilla"
            >
              <BookOpen className="w-4 h-4 text-amber-700" aria-hidden="true" />
              <span>Glosario en Lenguaje Claro</span>
            </button>
          </div>
        </div>

        {/* 2. Buscador Rápido con Foco Automático y Atajo de Teclado (RF-22) */}
        <div className="mt-6 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="search-tramites" className="block text-xs font-black text-slate-800 uppercase tracking-wider">
              Buscar trámite por nombre o palabras cotidianas:
            </label>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-black border ${
                isSearchFocused
                  ? 'bg-emerald-100 text-emerald-950 border-emerald-400'
                  : 'bg-slate-100 text-slate-800 border-slate-300'
              }`}
            >
              <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                Atajo de búsqueda: <kbd className="px-1 rounded bg-white border border-slate-400 font-mono">Alt+B</kbd> o <kbd className="px-1 rounded bg-white border border-slate-400 font-mono">/</kbd>
              </span>
            </span>
          </div>

          <div className="relative">
            <Search className="w-5 h-5 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              ref={searchInputRef}
              id="search-tramites"
              type="search"
              value={searchTerm}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-describedby="search-results-status"
              placeholder="Ej. Certificado de Matrícula, beca, exoneración, carnet..."
              className="touch-target-min w-full pl-12 pr-12 py-3.5 rounded-2xl border-2 border-blue-500 focus:border-blue-800 focus:ring-4 focus:ring-amber-300 text-base font-bold transition-all text-slate-900"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  searchInputRef.current?.focus();
                  announceToScreenReader('Búsqueda limpiada. Mostrando todos los trámites.', 'polite');
                }}
                className="touch-target-min absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-600 hover:text-slate-900 rounded-lg"
                aria-label="Limpiar búsqueda"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
          </div>

          <p id="search-results-status" role="status" aria-live="polite" className="text-xs font-semibold text-slate-700">
            {searchTerm
              ? `Se encontraron ${filteredTramites.length} ${filteredTramites.length === 1 ? 'trámite' : 'trámites'} para "${searchTerm}".`
              : `Mostrando ${filteredTramites.length} trámites disponibles.`}
          </p>
        </div>
      </section>

      {/* 3. Lista de Trámites con Pictogramas y Audio */}
      <section aria-labelledby="catalog-list-heading">
        <h2 id="catalog-list-heading" className="text-xl font-black text-slate-900 mb-4 flex items-center justify-between">
          <span>Trámites Institucionales ({filteredTramites.length})</span>
          {searchTerm && (
            <span className="text-xs font-semibold text-slate-700">
              Resultados para: "{searchTerm}"
            </span>
          )}
        </h2>

        {filteredTramites.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center space-y-3" role="status">
            <HelpCircle className="w-12 h-12 text-slate-400 mx-auto" aria-hidden="true" />
            <h3 className="text-lg font-bold text-slate-800">No encontramos trámites con esa palabra</h3>
            <p className="text-xs text-slate-700 max-w-md mx-auto">
              Intenta buscar con términos más sencillos como "beca", "matrícula", "exoneración" o revisa el Glosario de términos.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                searchInputRef.current?.focus();
              }}
              className="touch-target-min px-4 py-2 rounded-xl bg-blue-700 text-white font-bold text-xs"
            >
              Ver todos los trámites
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredTramites.map((tramite) => {
              const IconComp = ICON_COMPONENTS[tramite.icono] || FileText;
              const isPlayingThis = isSpeaking && tramiteAudioId === tramite.id;

              return (
                <article
                  key={tramite.id}
                  className="bg-white rounded-3xl border-2 border-slate-200 hover:border-blue-500 shadow-sm hover:shadow-md transition-all p-6 flex flex-col justify-between gap-5 relative"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-900 border-2 border-blue-200 flex items-center justify-center shrink-0 shadow-xs" aria-hidden="true">
                          <IconComp className="w-8 h-8" />
                        </div>
                        <div>
                          <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 block">
                            {tramite.categoria} • {tramite.tiempoEstimado}
                          </span>
                          <h3 className="text-lg font-black text-slate-900 leading-tight mt-0.5">
                            {tramite.titulo}
                          </h3>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-700 font-medium leading-relaxed">
                      {settings.plainLanguage ? tramite.descripcionSencilla : tramite.descripcionCorta}
                    </p>

                    <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200 space-y-1.5">
                      <span className="text-[11px] font-black uppercase text-slate-700 block">
                        Requisitos principales:
                      </span>
                      <ul className="text-xs text-slate-800 space-y-1">
                        {tramite.requisitos.map((req, i) => (
                          <li key={i} className="flex items-start gap-2 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{req}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handlePlayAudioGuia(tramite)}
                      className={`touch-target-min px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
                        isPlayingThis
                          ? 'bg-amber-400 text-black border-black ring-2 ring-black font-black'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                      }`}
                      aria-label={isPlayingThis ? `Detener audio de ${tramite.titulo}` : `Escuchar audio-guía de ${tramite.titulo}`}
                    >
                      {isPlayingThis ? (
                        <>
                          <VolumeX className="w-4 h-4 text-black" aria-hidden="true" />
                          <span>Detener</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-4 h-4 text-blue-700" aria-hidden="true" />
                          <span>Escuchar audio</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectTramite(tramite)}
                      className="touch-target-min px-5 py-2.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-xs sm:text-sm flex items-center gap-2 shadow-sm transition-all focus:ring-4 focus:ring-amber-400"
                    >
                      <span>Iniciar trámite</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Modal Glosario Visual */}
      {isGlosarioOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="glosario-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsGlosarioOpen(false);
          }}
        >
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border-2 border-slate-300 overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-5 bg-amber-500 text-black flex items-center justify-between border-b-2 border-amber-600">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-black text-amber-300 flex items-center justify-center font-bold">
                  <BookOpen className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 id="glosario-modal-title" className="text-xl font-black leading-tight">
                    Glosario en Lenguaje Claro
                  </h2>
                  <p className="text-xs font-bold text-amber-950">
                    Palabras difíciles de la burocracia explicadas de forma sencilla
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsGlosarioOpen(false)}
                type="button"
                className="touch-target-min w-10 h-10 rounded-xl bg-amber-400 hover:bg-amber-300 text-black flex items-center justify-center border-2 border-amber-700"
                aria-label="Cerrar glosario de términos"
              >
                <X className="w-6 h-6" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-slate-800 flex-1">
              {GLOSARIO_BUROCRATICO.map((item, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 space-y-1.5">
                  <h3 className="text-base font-black text-blue-900">{item.termino}</h3>
                  <p className="text-xs sm:text-sm text-slate-800 font-medium leading-relaxed">
                    👉 <strong>¿Qué significa?</strong> {item.significadoClaro}
                  </p>
                  <p className="text-xs text-slate-700 italic">💡 Ejemplo: {item.ejemplo}</p>
                </div>
              ))}
            </div>

            <div className="p-4 bg-slate-100 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setIsGlosarioOpen(false)}
                className="touch-target-min px-6 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs"
              >
                Entendido, cerrar glosario
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
