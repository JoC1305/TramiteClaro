import React, { useState, useRef, useEffect } from 'react';
import {
  Search, Volume2, VolumeX, FileText, GraduationCap, Award, FileCheck,
  CreditCard, BookOpen, CheckCircle2, ArrowRight, HelpCircle, Sparkles,
  Keyboard, X, History, Clock, Download
} from 'lucide-react';
import { TRAMITES_CATALOGO, GLOSARIO_BUROCRATICO } from '../data/tramitesData';
import { useAccessibility } from '../context/AccessibilityContext';
import { useUser } from '../context/UserContext';
import { downloadAccessibleCertificatePdf } from '../utils/accessiblePdf';

const ICON_COMPONENTS = { GraduationCap, Award, FileCheck, CreditCard, FileText };

const normalizeSearchText = (value = '') => value
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

const SEARCH_INTENTS = [
  { phrases: ['ayuda economica', 'no puedo pagar', 'pagar mis estudios', 'apoyo economico', 'necesito ayuda', 'buscar una beca'], term: 'beca' },
  { phrases: ['inscribirme', 'inscripcion', 'constancia de estudiante', 'estoy matriculado'], term: 'matricula' },
  { phrases: ['notas', 'calificaciones', 'record academico', 'historial academico'], term: 'record' },
  { phrases: ['perdi mi carnet', 'credencial', 'documento de identidad', 'carnet'], term: 'carnet' },
  { phrases: ['egresado', 'termine la carrera', 'constancia de egreso'], term: 'egresado' },
];

const SEARCH_SUGGESTIONS = [
  { label: 'Beca o apoyo económico', query: 'beca' },
  { label: 'Certificado de matrícula', query: 'matricula' },
  { label: 'Récord académico', query: 'record' },
  { label: 'Exoneración de matrícula', query: 'exoneracion' },
  { label: 'Carnet estudiantil', query: 'carnet' },
  { label: 'Constancia de egresado', query: 'egresado' },
];

export function DashboardTramites({ onSelectTramite }) {
  const { speakText, isSpeaking, stopSpeech, settings, announceToScreenReader, playSoundAlert } = useAccessibility();
  const { activeUser } = useUser();
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [catalogPage, setCatalogPage] = useState(0);
  const [isGlosarioOpen, setIsGlosarioOpen] = useState(false);
  const [tramiteAudioId, setTramiteAudioId] = useState(null);
  const [voiceMessage, setVoiceMessage] = useState('');
  const [showHistorial, setShowHistorial] = useState(false);
  const [savedDrafts, setSavedDrafts] = useState({});
  const searchInputRef = useRef(null);

  useEffect(() => {
    try {
      const drafts = {};
      TRAMITES_CATALOGO.forEach((tramite) => {
        const key = `tramiteclaro-progress-${activeUser.cedula || activeUser.id || 'demo'}-${tramite.codigo}`;
        const saved = localStorage.getItem(key);
        if (!saved) return;
        const progress = JSON.parse(saved);
        if (progress && !progress.completed && Number.isInteger(progress.fase)) drafts[tramite.codigo] = progress;
      });
      setSavedDrafts(drafts);
    } catch {
      setSavedDrafts({});
    }
  }, [activeUser.id, activeUser.cedula]);

  // Atajo de teclado: presionar Alt + B para enfocar la barra de búsqueda (RF-22)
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
  const normalizedQuery = normalizeSearchText(searchTerm);
  const matchingIntent = SEARCH_INTENTS.find(({ phrases }) => phrases.some((phrase) => normalizedQuery.includes(phrase)));
  const effectiveQuery = matchingIntent?.term || normalizedQuery;
  const ignoredWords = new Set(['quiero', 'necesito', 'solicitar', 'solicito', 'tramite', 'hacer', 'para', 'por', 'favor', 'como', 'puedo', 'obtener', 'sacar', 'un', 'una', 'el', 'la', 'de', 'mi', 'me', 'que', 'del']);
  const usefulTerms = effectiveQuery.split(' ').filter((term) => term.length > 2 && !ignoredWords.has(term));
  const filteredTramites = TRAMITES_CATALOGO.filter((tramite) => {
    if (!effectiveQuery) return true;
    const searchableText = normalizeSearchText([
      tramite.titulo,
      tramite.descripcionCorta,
      tramite.categoria,
      tramite.descripcionSencilla,
      ...(tramite.requisitos || [])
    ].join(' '));
    return searchableText.includes(effectiveQuery) || usefulTerms.some((term) => searchableText.includes(term));
  });
  const pageSize = 4;
  const pageCount = Math.max(1, Math.ceil(filteredTramites.length / pageSize));
  const visibleTramites = filteredTramites.slice(catalogPage * pageSize, (catalogPage + 1) * pageSize);

  useEffect(() => {
    setCatalogPage((page) => Math.min(page, pageCount - 1));
  }, [pageCount]);

  const startVoiceSearch = () => {
    const SpeechRecognitionApi = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionApi) {
      setVoiceMessage('La búsqueda por voz no está disponible en este navegador. Escribe tu consulta en el campo de búsqueda.');
      searchInputRef.current?.focus();
      return;
    }
    const recognition = new SpeechRecognitionApi();
    recognition.lang = 'es-EC';
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.trim();
      setSearchTerm(transcript);
      setVoiceMessage(`Entendí: «${transcript}». ${normalizeSearchText(transcript) ? 'Revisa las opciones o sugerencias que aparecen debajo.' : 'No alcancé a reconocer la consulta; intenta otra vez o escríbela.'}`);
    };
    recognition.onerror = () => setVoiceMessage('No pudimos reconocer la voz. Puedes escribir la consulta.');
    recognition.start();
    setVoiceMessage('Escuchando. Di el nombre del trámite o explica qué necesitas.');
  };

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
              onChange={(e) => { setSearchTerm(e.target.value); setCatalogPage(0); }}
              placeholder="Ej. Beca, matrícula, exoneración, notas, carnet..."
              className="touch-target-min w-full pl-12 pr-10 py-3.5 rounded-2xl border-2 border-slate-300 focus:border-blue-700 focus:ring-4 focus:ring-blue-200 text-base font-bold transition-all text-slate-900"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => { setSearchTerm(''); setCatalogPage(0); }}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                aria-label="Limpiar búsqueda"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
          </div>
          <button type="button" onClick={startVoiceSearch} className="touch-target-min mt-3 px-4 py-2 rounded-xl border-2 border-slate-300 bg-white text-slate-900 font-bold" aria-label="Buscar trámite por voz">🎙️ Buscar por voz</button>
          {voiceMessage && <p role="status" aria-live="polite" className="mt-2 text-sm font-semibold text-blue-900">{voiceMessage}</p>}
        </div>
      </section>

      {/* 2b. Banner de trámites en progreso */}
      {(() => {
        const inProgress = Object.entries(savedDrafts);
        if (inProgress.length === 0) return null;
        return (
          <div role="status" aria-live="polite" className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-black text-amber-950 text-sm">
                  Tienes {inProgress.length} trámite{inProgress.length > 1 ? 's' : ''} en progreso
                </p>
                <p className="text-xs text-amber-800 font-semibold mt-0.5">
                  {inProgress.map(([codigo, p]) => {
                    const t = TRAMITES_CATALOGO.find(tr => tr.codigo === codigo);
                    return t ? `${t.pictograma} ${t.titulo} (paso ${p.fase} de 5)` : codigo;
                  }).join(' · ')}
                </p>
              </div>
            </div>
            <span className="text-xs text-amber-700 font-bold shrink-0">Pulsa «Continuar trámite» en la tarjeta correspondiente →</span>
          </div>
        );
      })()}

      {/* 3. Lista de Trámites con Pictogramas y Audio */}
      <section aria-labelledby="catalog-list-heading">
        {searchTerm && filteredTramites.length > 1 && <p className="mb-3 p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-950 text-sm" role="status" aria-live="polite">Encontramos varias opciones. ¿Cuál describe mejor lo que necesitas? Revisa los nombres y sus explicaciones para elegir.</p>}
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
              ¿Qué necesitas hacer? Prueba palabras como «beca», «matrícula», «exoneración» o «carnet», o elige una sugerencia.
            </p>
            <div className="flex flex-wrap justify-center gap-2" aria-label="Sugerencias de búsqueda">
              {SEARCH_SUGGESTIONS.map((suggestion) => <button key={suggestion.query} type="button" onClick={() => { setSearchTerm(suggestion.query); setVoiceMessage(''); }} className="touch-target-min px-3 py-2 rounded-xl border-2 border-blue-300 bg-blue-50 text-blue-950 font-bold text-xs">{suggestion.label}</button>)}
            </div>
            <button
              type="button"
              onClick={() => { setSearchTerm(''); setCatalogPage(0); }}
              className="touch-target-min px-4 py-2 rounded-xl bg-blue-700 text-white font-bold text-xs"
            >
              Ver todos los trámites
            </button>
          </div>
        ) : (
          <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-live="polite">
            {visibleTramites.map((tramite) => {
              const IconComp = ICON_COMPONENTS[tramite.icono] || FileText;
              const isPlayingThis = isSpeaking && tramiteAudioId === tramite.id;
              const savedDraft = savedDrafts[tramite.codigo];

              return (
                <article
                  key={tramite.id}
                  className="bg-white rounded-3xl border-2 border-slate-200 hover:border-blue-500 shadow-sm hover:shadow-md transition-all p-6 flex flex-col justify-between gap-5 relative"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-900 border-2 border-blue-200 flex items-center justify-center gap-0.5 shrink-0 shadow-xs" aria-hidden="true">
                          <span className="text-xl">{tramite.pictograma}</span>
                          <IconComp className="w-5 h-5" />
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

                    {/* Botón para iniciar o reanudar el trámite */}
                    <button
                      type="button"
                      onClick={() => onSelectTramite(tramite)}
                      className="touch-target-min px-5 py-2.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-xs sm:text-sm flex items-center gap-2 shadow-sm transition-all focus:ring-4 focus:ring-amber-400"
                    >
                      <span>{savedDraft ? `Continuar trámite (paso ${savedDraft.fase} de 5)` : 'Iniciar trámite'}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          <nav className="mt-5 flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3" aria-label="Páginas de trámites">
            <button type="button" onClick={() => setCatalogPage(page => Math.max(0, page - 1))} disabled={catalogPage === 0} className="touch-target-min rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-800 disabled:opacity-50">
              Trámites anteriores
            </button>
            <p className="text-sm font-bold text-slate-800" aria-live="polite">Página {catalogPage + 1} de {pageCount}. Se muestran hasta {pageSize} opciones.</p>
            <button type="button" onClick={() => setCatalogPage(page => Math.min(pageCount - 1, page + 1))} disabled={catalogPage >= pageCount - 1} className="touch-target-min rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-800 disabled:opacity-50">
              Más trámites
            </button>
          </nav>
          </>
        )}
      </section>

      {/* ── HISTORIAL DE TRÁMITES REALIZADOS ───────────────────────────────── */}
      {(() => {
        const historial = Array.isArray(activeUser.tramitesHistorial) ? activeUser.tramitesHistorial : [];
        if (historial.length === 0) return null;
        return (
          <section aria-labelledby="historial-heading" className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <h2 id="historial-heading" className="text-xl font-black text-slate-900 flex items-center gap-2">
                <History className="w-5 h-5 text-blue-700" aria-hidden="true" />
                Mis Trámites Realizados ({historial.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowHistorial(h => !h)}
                className="touch-target-min px-4 py-2 rounded-xl border-2 border-slate-300 bg-white text-slate-800 font-bold text-xs hover:bg-slate-50"
                aria-expanded={showHistorial}
              >
                {showHistorial ? 'Ocultar historial' : 'Ver historial completo'}
              </button>
            </div>

            {/* Vista compacta: solo los 2 más recientes, o todos si showHistorial */}
            <div className="space-y-3">
              {(showHistorial ? historial : historial.slice(0, 2)).map((entry) => (
                <article
                  key={entry.id}
                  className="bg-white rounded-2xl border-2 border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <span className="text-2xl shrink-0" aria-hidden="true">{entry.tramitePictograma || '📄'}</span>
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-black text-slate-900 text-sm truncate">{entry.tramiteTitulo}</p>
                      <p className="text-xs text-slate-600 font-semibold">{entry.tramiteInstitucion}</p>
                      <div className="flex items-center gap-2 flex-wrap mt-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[11px] font-black border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> Completado
                        </span>
                        <span className="text-[11px] text-slate-500 font-semibold flex items-center gap-1">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          {new Date(entry.fechaCompletado).toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </span>
                        <code className="text-[11px] font-mono text-blue-800 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">{entry.comprobanteCodigo}</code>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const tramiteObj = TRAMITES_CATALOGO.find(t => t.id === entry.tramiteId) || { titulo: entry.tramiteTitulo, codigo: entry.tramiteCodigo, pictograma: entry.tramitePictograma };
                      downloadAccessibleCertificatePdf({ tramite: tramiteObj, comprobanteCodigo: entry.comprobanteCodigo, formData: entry.formData || {}, activeUser });
                      playSoundAlert('success');
                      announceToScreenReader(`PDF de ${entry.tramiteTitulo} descargado.`, 'polite');
                    }}
                    className="touch-target-min shrink-0 px-4 py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-xs flex items-center gap-1.5 shadow-sm"
                    aria-label={`Descargar PDF de ${entry.tramiteTitulo}`}
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Descargar PDF</span>
                  </button>
                </article>
              ))}
            </div>

            {!showHistorial && historial.length > 2 && (
              <button
                type="button"
                onClick={() => setShowHistorial(true)}
                className="touch-target-min w-full py-2.5 rounded-xl border-2 border-dashed border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-50"
              >
                Ver {historial.length - 2} trámite{historial.length - 2 > 1 ? 's' : ''} más...
              </button>
            )}
          </section>
        );
      })()}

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
