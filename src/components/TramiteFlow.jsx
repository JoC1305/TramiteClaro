import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  ArrowLeft, ArrowRight, Upload, FileText, CheckCircle2, AlertCircle,
  Bot, Mic, MicOff, Download, Volume2, VolumeX, Clock, ShieldCheck,
  Trash2, Keyboard, Check, AlertTriangle, Image, BookOpen, Video, Captions
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { useUser } from '../context/UserContext';
import { ErrorSummaryBanner } from './ErrorSummaryBanner';
import { downloadAccessibleCertificatePdf, extractDataFromFile } from '../utils/accessiblePdf';
import { GLOSARIO_BUROCRATICO } from '../data/tramitesData';
import { isSupabaseMode } from '../lib/supabaseClient';
import {
  confirmRemoteDocument, deleteRemoteDocument, findOrCreateDraft, listRemoteDocuments,
  getDocumentMimeType, processRemoteDocument, saveRemoteDraft, uploadRemoteDocument
} from '../services/supabaseRepository';

// ─── Barra de progreso visual del trámite ─────────────────────────────────────
const FASES = [
  { n: 1, label: 'Requisitos', icon: BookOpen },
  { n: 2, label: 'Documento',  icon: Upload },
  { n: 3, label: 'Formulario', icon: FileText },
  { n: 4, label: 'Revisión',   icon: CheckCircle2 },
  { n: 5, label: 'Resultado',  icon: Check },
];

function ProgressBar({ fase }) {
  return (
    <nav aria-label="Progreso del trámite" className="bg-white rounded-2xl border-2 border-slate-200 px-4 py-3">
      <ol className="flex items-center justify-between gap-1">
        {FASES.map((f, i) => {
          const done    = fase > f.n;
          const active  = fase === f.n;
          const Icon    = f.icon;
          return (
            <React.Fragment key={f.n}>
              <li className="flex flex-col items-center gap-1 min-w-0">
                <span
                  className={`w-9 h-9 rounded-full flex items-center justify-center border-2 text-xs font-black transition-all ${
                    done   ? 'bg-emerald-600 border-emerald-700 text-white' :
                    active ? 'bg-blue-800 border-blue-900 text-white ring-4 ring-blue-200' :
                             'bg-slate-100 border-slate-300 text-slate-500'
                  }`}
                  aria-current={active ? 'step' : undefined}
                  aria-label={`Paso ${f.n}: ${f.label}${done ? ', completado' : active ? ', actual' : ', pendiente'}`}
                >
                  {done ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-4 h-4" aria-hidden="true" />}
                </span>
                <span className={`hidden sm:block text-[10px] font-black truncate max-w-[64px] text-center ${
                  active ? 'text-blue-900' : done ? 'text-emerald-700' : 'text-slate-500'
                }`}>{f.label}</span>
              </li>
              {i < FASES.length - 1 && (
                <li aria-hidden="true" className={`flex-1 h-1 rounded-full mx-1 ${done ? 'bg-emerald-400' : 'bg-slate-200'}`} />
              )}
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

// ─── Diálogo de confirmación para salir con progreso guardado ─────────────────
function ExitConfirmDialog({ onConfirm, onCancel }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="exit-dlg-title"
        aria-describedby="exit-dlg-desc"
        tabIndex={-1}
        className="w-full max-w-md bg-white rounded-3xl border-2 border-amber-400 shadow-2xl p-6 space-y-5 focus:outline-none"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-8 h-8 text-amber-600 shrink-0" aria-hidden="true" />
          <div>
            <h2 id="exit-dlg-title" className="text-lg font-black text-slate-900">¿Salir del trámite?</h2>
            <p id="exit-dlg-desc" className="text-sm text-slate-700 font-medium mt-1">
              Tu progreso está guardado automáticamente en este navegador. Puedes retomarlo cuando quieras desde el catálogo.
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="touch-target-min flex-1 px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 text-slate-800 font-black text-sm"
          >
            Seguir con el trámite
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="touch-target-min flex-1 px-4 py-3 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm"
          >
            Sí, salir y guardar
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Componente principal ──────────────────────────────────────────────────────
export function TramiteFlow({ tramite, onBackToCatalog }) {
  const {
    speakText, isSpeaking, stopSpeech, settings,
    playSoundAlert, announceToScreenReader
  } = useAccessibility();
  const { activeUser, saveCompletedTramite } = useUser();

  const isPictograma = activeUser.formatoInstrucciones === 'pictogramas';
  const isAudioTTS   = activeUser.formatoInstrucciones === 'audio_tts';
  const isLsec       = activeUser.formatoInstrucciones === 'lsec';

  // ── Estado de fases ──
  const [fase, setFase] = useState(1);
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [progressRestored, setProgressRestored] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [confirmedSubmission, setConfirmedSubmission] = useState(false);
  const [showLsecTranscript, setShowLsecTranscript] = useState(false);
  const [submissionError, setSubmissionError] = useState('');

  // ── Fase 2: Documento ──
  const [fileUploaded, setFileUploaded] = useState(null);
  const [savedAttachmentName, setSavedAttachmentName] = useState('');
  const [fileError, setFileError] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionCompleted, setExtractionCompleted] = useState(false);
  const [ocrRaw, setOcrRaw] = useState('');
  const [remoteDraftId, setRemoteDraftId] = useState(null);
  const [remoteDocuments, setRemoteDocuments] = useState([]);
  const [pendingReviewDocumentId, setPendingReviewDocumentId] = useState(null);

  // ── Fase 3: Formulario — pre-selección inteligente desde el perfil del usuario ──
  const getInitialFormData = () => {
    // Para cada campo del trámite, si el perfil ya tiene un valor que encaje
    // en las opciones del select lo pre-selecciona; si es texto libre lo pre-llena.
    const defaults = {
      cedula:          activeUser.cedula  || '',
      nombres:         activeUser.nombres || '',
      carrera:         activeUser.carrera || '',
      semestre:        '',
      motivo:          '',
      ingresoFamiliar: '',
      tipoAyuda:       '',
      justificacion:   '',
      porcentaje:      activeUser.porcentajeDiscapacidad ? String(activeUser.porcentajeDiscapacidad) : '',
      numeroCarnet:    activeUser.carnetNumero || '',
      campus:          '',
      tipoRelieve:     '',
    };

    // Intentar pre-seleccionar "semestre" buscando coincidencia en las opciones del trámite
    const semestresField = tramite.camposRequeridos?.find(c => c.id === 'semestre');
    if (semestresField?.opciones && activeUser.carrera) {
      // Extrae el semestre de la carrera del perfil si tiene formato "Carrera — Xmo Semestre"
      const matchSemestre = activeUser.carrera.match(/(\d+[a-z]*\s*(?:semestre|semester|nivel|ciclo))/i);
      if (matchSemestre) {
        const found = semestresField.opciones.find(op =>
          op.toLowerCase().includes(matchSemestre[1].toLowerCase().trim())
        );
        if (found) defaults.semestre = found;
      }
      // Si no encontró por carrera, toma la primera opción como valor por defecto
      if (!defaults.semestre && semestresField.opciones.length > 0) {
        defaults.semestre = semestresField.opciones[0];
      }
    }

    // Pre-seleccionar "motivo" con la primera opción disponible
    const motivoField = tramite.camposRequeridos?.find(c => c.id === 'motivo');
    if (motivoField?.opciones?.length > 0) defaults.motivo = motivoField.opciones[0];

    // Pre-seleccionar "tipoAyuda" con la primera opción si el usuario tiene discapacidad
    const tipoAyudaField = tramite.camposRequeridos?.find(c => c.id === 'tipoAyuda');
    if (tipoAyudaField?.opciones?.length > 0) defaults.tipoAyuda = tipoAyudaField.opciones[0];

    // Pre-seleccionar "campus" con la primera opción
    const campusField = tramite.camposRequeridos?.find(c => c.id === 'campus');
    if (campusField?.opciones?.length > 0) defaults.campus = campusField.opciones[0];

    // Pre-seleccionar "tipoRelieve" según el tipo de discapacidad del usuario
    const tipoRelieveField = tramite.camposRequeridos?.find(c => c.id === 'tipoRelieve');
    if (tipoRelieveField?.opciones?.length > 0) {
      const tieneVisual = activeUser.tiposDiscapacidad?.includes('visual');
      defaults.tipoRelieve = tieneVisual
        ? (tipoRelieveField.opciones.find(op => op.toLowerCase().includes('braille')) || tipoRelieveField.opciones[0])
        : tipoRelieveField.opciones[0];
    }

    // Pre-llenar justificación si el usuario tiene apoyos registrados
    if (activeUser.apoyosRequeridos?.length > 0) {
      defaults.justificacion = `Requiero apoyo para: ${activeUser.apoyosRequeridos.join(', ')}.`;
    }

    return defaults;
  };

  const [formData, setFormData] = useState(getInitialFormData);
  const [formErrors, setFormErrors] = useState({});

  // ── Fase 3: Asistente IA / Dictado ──
  const [aiQuestionIndex, setAiQuestionIndex]       = useState(0);
  const [pendingAiAnswer, setPendingAiAnswer]       = useState('');
  const [isReviewingAiAnswer, setIsReviewingAiAnswer] = useState(false);
  const [isAiAssistantComplete, setIsAiAssistantComplete] = useState(false);
  const [userSpeechInput, setUserSpeechInput]       = useState('');
  const [isListening, setIsListening]               = useState(false);
  const [dictationStatus, setDictationStatus]       = useState('');
  const recognitionRef = useRef(null);

  // ── Fase 5 ──
  const [isSubmitting, setIsSubmitting]       = useState(false);
  const [comprobanteCodigo, setComprobanteCodigo] = useState('');
  const [pdfDownloadedName, setPdfDownloadedName] = useState('');

  const fileInputRef        = useRef(null);
  const uploadButtonRef     = useRef(null);
  const downloadPdfButtonRef = useRef(null);
  const fieldRefs = {
    cedula:  useRef(null),
    nombres: useRef(null),
    carrera: useRef(null),
    semestre:useRef(null),
    motivo:  useRef(null),
  };

  const tramiteFieldIds = new Set((tramite.camposRequeridos || []).map(c => c.id));
  const ALL_AI_QUESTIONS = [
    { field: 'cedula',          question: '¿Cuál es tu número de cédula de 10 dígitos?',              sample: activeUser.cedula  || '1723456789' },
    { field: 'nombres',         question: '¿Cuáles son tus nombres y apellidos completos?',           sample: activeUser.nombres || 'Sofía Mendoza' },
    { field: 'carrera',         question: '¿Qué carrera universitaria estás cursando actualmente?',   sample: activeUser.carrera || 'Derecho' },
    { field: 'motivo',          question: '¿Para qué necesitas este documento?',                      sample: tramite.camposRequeridos?.find(c => c.id === 'motivo')?.opciones?.[0] || 'Uso Personal' },
    { field: 'ingresoFamiliar', question: '¿Cuál es el ingreso mensual aproximado de tu hogar (USD)?',sample: '450' },
    { field: 'justificacion',   question: '¿Qué apoyo necesitas prioritariamente para estudiar?',     sample: 'Requiero apoyo técnico y adaptaciones accesibles.' },
    { field: 'porcentaje',      question: '¿Qué porcentaje figura en tu carnet de discapacidad?',     sample: String(activeUser.porcentajeDiscapacidad || 50) },
    { field: 'numeroCarnet',    question: '¿Cuál es el código de tu carnet MSP o CONADIS?',           sample: activeUser.carnetNumero || 'MSP-09-441289' },
    { field: 'campus',          question: '¿En qué campus o sede retirarás tu carnet?',               sample: 'Campus Central' },
  ];
  const AI_QUESTIONS = ALL_AI_QUESTIONS.filter(q => tramiteFieldIds.has(q.field));
  const currentAiQuestion = AI_QUESTIONS[Math.min(aiQuestionIndex, AI_QUESTIONS.length - 1)];
  const progressKey = `tramiteclaro-progress-${isSupabaseMode ? activeUser.id : (activeUser.cedula || activeUser.id || 'demo')}-${tramite.codigo}`;

  // ── Auto-reproducir audio-guía al entrar a fase 1 si el perfil es audio_tts ──
  useEffect(() => {
    if (fase === 1 && isAudioTTS && tramite.audioGuia) {
      speakText(tramite.audioGuia);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, isAudioTTS]);

  // ── Restaurar progreso ──
  useEffect(() => {
    if (isSupabaseMode) {
      let cancelled = false;
      setProgressLoaded(false);
      (async () => {
        try {
          const draft = await findOrCreateDraft(activeUser.id, tramite.codigo);
          if (cancelled) return;
          setRemoteDraftId(draft.id);
          if (draft.status === 'draft') {
            setFase(Math.min(4, Math.max(1, draft.current_step || 1)));
            setFormData((current) => ({ ...current, ...(draft.form_data || {}) }));
            const assistant = draft.assistant_state || {};
            if (Number.isInteger(assistant.aiQuestionIndex)) setAiQuestionIndex(assistant.aiQuestionIndex);
            if (typeof assistant.pendingAiAnswer === 'string') setPendingAiAnswer(assistant.pendingAiAnswer);
            if (typeof assistant.userSpeechInput === 'string') setUserSpeechInput(assistant.userSpeechInput);
            if (typeof assistant.isAiAssistantComplete === 'boolean') setIsAiAssistantComplete(assistant.isAiAssistantComplete);
          }
          const documents = await listRemoteDocuments(draft.id);
          if (cancelled) return;
          setRemoteDocuments(documents);
          const processed = documents.find((document) => document.processing_status === 'processed');
          const needsReview = documents.find((document) => document.processing_status === 'review_required');
          setExtractionCompleted(Boolean(processed));
          const restoredFields = processed?.extracted_data || needsReview?.extracted_data;
          if (restoredFields) setFormData((current) => ({
            ...current,
            cedula: restoredFields.cedula?.value || current.cedula,
            nombres: restoredFields.nombres?.value || current.nombres,
            carrera: restoredFields.carrera?.value || current.carrera,
            semestre: restoredFields.semestre?.value || current.semestre
          }));
          if (needsReview) setPendingReviewDocumentId(needsReview.id);
          setSavedAttachmentName(documents.map((document) => document.original_name).join(', '));
          setProgressRestored(Boolean(draft.form_data && Object.keys(draft.form_data).length));
        } catch (error) {
          if (!cancelled) setFileError(`No se pudo recuperar el borrador remoto: ${error.message}`);
        } finally { if (!cancelled) setProgressLoaded(true); }
      })();
      return () => { cancelled = true; };
    }
    try {
      const raw = localStorage.getItem(progressKey);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (p.completed) { localStorage.removeItem(progressKey); return; }
      setProgressRestored(true);
      if (p.formData)                                      setFormData(c => ({ ...c, ...p.formData }));
      if (Number.isInteger(p.fase) && p.fase >= 1 && p.fase <= 4) setFase(p.fase);
      if (Number.isInteger(p.aiQuestionIndex))             setAiQuestionIndex(Math.min(p.aiQuestionIndex, AI_QUESTIONS.length - 1));
      if (typeof p.attachmentName === 'string')            setSavedAttachmentName(p.attachmentName);
      if (typeof p.pendingAiAnswer === 'string')           setPendingAiAnswer(p.pendingAiAnswer);
      if (typeof p.isReviewingAiAnswer === 'boolean')      setIsReviewingAiAnswer(p.isReviewingAiAnswer);
      if (typeof p.isAiAssistantComplete === 'boolean')    setIsAiAssistantComplete(p.isAiAssistantComplete);
      if (typeof p.userSpeechInput === 'string')           setUserSpeechInput(p.userSpeechInput);
    } catch { /* continúa sin borrador */ }
    finally { setProgressLoaded(true); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressKey, activeUser.id, tramite.codigo]);

  // ── Guardar progreso en localStorage ──
  useEffect(() => {
    if (!progressLoaded) return;
    if (isSupabaseMode) {
      if (!remoteDraftId || fase === 5) return;
      const timer = setTimeout(() => {
        saveRemoteDraft(remoteDraftId, {
          current_step: Math.min(4, Math.max(1, fase)),
          form_data: formData,
          assistant_state: { aiQuestionIndex, pendingAiAnswer, isReviewingAiAnswer, userSpeechInput, isAiAssistantComplete }
        }).catch((error) => setFileError(`No se pudo guardar el progreso: ${error.message}`));
      }, 700);
      return () => clearTimeout(timer);
    }
    try {
      if (fase === 5) { localStorage.setItem(progressKey, JSON.stringify({ completed: true })); return; }
      localStorage.setItem(progressKey, JSON.stringify({
        fase, formData, aiQuestionIndex,
        attachmentName: fileUploaded?.name || savedAttachmentName,
        pendingAiAnswer, isReviewingAiAnswer, userSpeechInput, isAiAssistantComplete,
      }));
    } catch { /* localStorage lleno */ }
  }, [progressLoaded, progressKey, remoteDraftId, fase, formData, aiQuestionIndex,
      fileUploaded, savedAttachmentName, pendingAiAnswer,
      isReviewingAiAnswer, userSpeechInput, isAiAssistantComplete]);

  // ── Foco al botón PDF al entrar a fase 5 ──
  useEffect(() => {
    if (fase === 5) setTimeout(() => downloadPdfButtonRef.current?.focus(), 120);
  }, [fase]);

  // ── Limpiar reconocimiento de voz al desmontar ──
  useEffect(() => () => { try { recognitionRef.current?.stop?.(); } catch (_) {} }, []);

  // ── Manejar "Volver al catálogo" con confirmación si hay progreso ──
  const handleRequestBack = () => {
    if (fase > 1 && fase < 5) { setShowExitDialog(true); }
    else { onBackToCatalog(); }
  };

  // ── OCR: procesar archivo adjunto ──────────────────────────────────────────
  const processSelectedFile = useCallback(async (file) => {
    setFileError('');
    const isTxtByExt = file.name?.toLowerCase().endsWith('.txt');
    const mimeType = !isSupabaseMode && isTxtByExt ? 'text/plain' : getDocumentMimeType(file);
    const allowedTypes = isSupabaseMode
      ? ['application/pdf', 'image/png', 'image/jpeg']
      : ['application/pdf', 'image/png', 'image/jpeg', 'text/plain'];
    const maxBytes = 5 * 1024 * 1024;

    if (!allowedTypes.includes(mimeType)) {
      const msg = 'Formato no compatible. Selecciona un archivo PDF, JPG, PNG o TXT.';
      setFileError(msg); playSoundAlert('error');
      announceToScreenReader(`Error al adjuntar archivo: ${msg}`, 'assertive');
      return;
    }
    if (file.size && file.size > maxBytes) {
      const msg = 'El archivo supera el tamaño máximo de 5 megabytes.';
      setFileError(msg); playSoundAlert('error');
      announceToScreenReader(`Error: ${msg}`, 'assertive');
      return;
    }

    const sizeKB = file.size ? Math.max(1, Math.round(file.size / 1024)) : 128;
    setFileUploaded({ name: file.name, sizeKB, type: mimeType });
    setSavedAttachmentName(file.name);
    setIsExtracting(true);
    setExtractionCompleted(false);

    announceToScreenReader(
      `Archivo adjuntado: ${file.name}, ${sizeKB} kilobytes. Extrayendo datos del documento...`, 'polite'
    );

    let extracted;
    if (isSupabaseMode) {
      try {
        if (!remoteDraftId) throw new Error('El borrador aún no está listo. Espera e inténtalo otra vez.');
        const document = await uploadRemoteDocument(activeUser.id, remoteDraftId, file);
        setRemoteDocuments((current) => [...current, document]);
        const result = await processRemoteDocument(document.id);
        const updatedDocument = { ...document, processing_status: result.status, extracted_data: result.extractedData };
        setRemoteDocuments((current) => current.map((item) => item.id === document.id ? updatedDocument : item));
        if (result.status === 'failed') throw new Error('La imagen no se pudo leer. Elimínala y sube una foto más nítida.');
        extracted = {
          cedula: result.extractedData?.cedula?.value || '',
          nombres: result.extractedData?.nombres?.value || '',
          carrera: result.extractedData?.carrera?.value || '',
          semestre: result.extractedData?.semestre?.value || '',
          raw: '', status: result.status
        };
        if (result.status === 'review_required') setPendingReviewDocumentId(document.id);
        setExtractionCompleted(result.status === 'processed');
      } catch (error) {
        setExtractionCompleted(false);
        setFileError(error.message || 'No se pudo guardar o procesar el archivo.');
        setIsExtracting(false);
        return;
      }
    } else {
      // Demo: lectura de texto y datos simulados para PDF/imagen.
      extracted = await extractDataFromFile(file, activeUser);
    }
    setOcrRaw(extracted.raw);

    // Emparejar semestre extraído con las opciones válidas del trámite (si aplica)
    let matchedSemestre = extracted.semestre;
    const semField = tramite.camposRequeridos?.find(c => c.id === 'semestre');
    if (extracted.semestre && semField?.opciones) {
      const foundOp = semField.opciones.find(op =>
        op.toLowerCase().includes(extracted.semestre.toLowerCase().trim())
      );
      if (foundOp) matchedSemestre = foundOp;
    }

    // Precarga los campos con lo que se extrajo
    setFormData(prev => ({
      ...prev,
      cedula:   extracted.cedula   || prev.cedula,
      nombres:  extracted.nombres  || prev.nombres,
      carrera:  extracted.carrera  || prev.carrera,
      semestre: matchedSemestre    || prev.semestre,
    }));

    setIsExtracting(false);
    if (!isSupabaseMode) setExtractionCompleted(true);
    playSoundAlert('success');

    const fieldsFound = [extracted.cedula && 'cédula', extracted.nombres && 'nombres', extracted.carrera && 'carrera']
      .filter(Boolean).join(', ');
    const msg = fieldsFound
      ? `Documento leído. Se precargaron los campos: ${fieldsFound}. Revisa que los datos sean correctos antes de continuar.`
      : `Documento adjuntado. Los datos de tu perfil fueron precargados en el formulario. Revísalos antes de continuar.`;

    announceToScreenReader(msg, 'polite');
    speakText(msg);
  }, [activeUser, remoteDraftId, playSoundAlert, announceToScreenReader, speakText]);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) processSelectedFile(file);
  };

  const handleRemoveFile = async (documentToRemove = null) => {
    const name = fileUploaded?.name;
    if (isSupabaseMode && documentToRemove) {
      try {
        await deleteRemoteDocument(documentToRemove);
        const remaining = remoteDocuments.filter((item) => item.id !== documentToRemove.id);
        setRemoteDocuments(remaining);
        setExtractionCompleted(remaining.some((item) => item.processing_status === 'processed'));
        if (pendingReviewDocumentId === documentToRemove.id) setPendingReviewDocumentId(null);
        setFileUploaded((current) => current?.name === documentToRemove.original_name ? null : current);
        setSavedAttachmentName(remaining.map((item) => item.original_name).join(', '));
      } catch (error) { setFileError(`No se pudo borrar el documento: ${error.message}`); }
      return;
    }
    setFileUploaded(null); setExtractionCompleted(false); setFileError(''); setOcrRaw('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    announceToScreenReader(`Archivo ${name || ''} eliminado.`, 'polite');
    uploadButtonRef.current?.focus();
  };

  const handleConfirmExtractedData = async () => {
    if (!pendingReviewDocumentId) return;
    if (!/^\d{10}$/.test(formData.cedula) || !/^[\p{L} .'-]{2,}$/u.test(formData.nombres.trim())) {
      setFileError('Corrige la cédula (10 dígitos) y los nombres antes de confirmar la lectura.');
      return;
    }
    try {
      await confirmRemoteDocument(pendingReviewDocumentId, {
        cedula: { value: formData.cedula, confidence: null },
        nombres: { value: formData.nombres, confidence: null },
        carrera: { value: formData.carrera, confidence: null },
        semestre: { value: formData.semestre, confidence: null }
      });
      setRemoteDocuments((current) => current.map((item) => item.id === pendingReviewDocumentId
        ? { ...item, processing_status: 'processed' } : item));
      setPendingReviewDocumentId(null);
      setExtractionCompleted(true);
    } catch (error) { setFileError(`No se pudieron confirmar los datos: ${error.message}`); }
  };

  const canContinueFromDocuments = isSupabaseMode
    ? remoteDocuments.some((document) => document.processing_status === 'processed') &&
      !remoteDocuments.some((document) => ['failed', 'uploaded', 'processing', 'review_required'].includes(document.processing_status))
    : extractionCompleted && Boolean(fileUploaded);

  // ── Dictado por voz ────────────────────────────────────────────────────────
  const handleToggleVoiceDictation = () => {
    if (isListening) {
      try { recognitionRef.current?.stop?.(); } catch (_) {}
      setIsListening(false); setDictationStatus('Dictado detenido.');
      announceToScreenReader('Dictado detenido.', 'polite');
      return;
    }
    stopSpeech();
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const q = AI_QUESTIONS[aiQuestionIndex];
    if (SpeechRecognition) {
      try {
        const rec = new SpeechRecognition();
        rec.lang = 'es-EC'; rec.interimResults = false; rec.maxAlternatives = 1;
        recognitionRef.current = rec;
        setIsListening(true); setDictationStatus('Escuchando... habla ahora.');
        announceToScreenReader('Micrófono activo.', 'polite');
        rec.onresult = (e) => {
          const t = e.results?.[0]?.[0]?.transcript?.trim() || '';
          if (t) { setUserSpeechInput(t); setDictationStatus(`Reconocido: "${t}"`); announceToScreenReader(`Texto dictado: ${t}. Pulsa Confirmar para insertar.`, 'polite'); }
          setIsListening(false);
        };
        rec.onerror = () => {
          setUserSpeechInput(q.sample); setDictationStatus(`Demo: "${q.sample}"`);
          announceToScreenReader(`Respuesta demo: ${q.sample}.`, 'polite'); setIsListening(false);
        };
        rec.onend = () => setIsListening(false);
        rec.start(); return;
      } catch (_) { /* cae al demo */ }
    }
    setIsListening(true); setDictationStatus('Escuchando...');
    setTimeout(() => {
      setUserSpeechInput(q.sample); setIsListening(false);
      setDictationStatus(`Demo: "${q.sample}"`);
      announceToScreenReader(`Demo: ${q.sample}. Pulsa Confirmar.`, 'polite');
    }, 1000);
  };

  // ── Actualizar campo del formulario ───────────────────────────────────────
  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Limpiar error en tiempo real si el campo ya es válido
    setFormErrors(prev => {
      const next = { ...prev };
      if (field === 'cedula' && /^\d{10}$/.test(value.trim())) delete next.cedula;
      if (field === 'nombres' && value.trim().length >= 3)      delete next.nombres;
      if (field === 'carrera' && value.trim().length >= 3)      delete next.carrera;
      return next;
    });
  };

  const handleAiConfirmAnswer = (field, answer) => {
    updateField(field, answer);
    setPendingAiAnswer(''); setIsReviewingAiAnswer(false);
    announceToScreenReader(`"${answer}" insertado en el campo ${field}.`, 'polite');
    if (aiQuestionIndex < AI_QUESTIONS.length - 1) setAiQuestionIndex(aiQuestionIndex + 1);
    else setIsAiAssistantComplete(true);
  };

  // ── Validación (RF-19, RF-25) ──────────────────────────────────────────────
  const validateForm = () => {
    const errs = {};
    if (tramiteFieldIds.has('cedula') && (!formData.cedula || !/^\d{10}$/.test(formData.cedula.trim())))
      errs.cedula = { fieldLabel: 'Cédula de Identidad', pictogram: '🪪', message: 'La cédula debe tener exactamente 10 números.', howToFix: 'Escribe los 10 dígitos sin espacios ni guiones.' };
    if (tramiteFieldIds.has('nombres') && (!formData.nombres || formData.nombres.trim().length < 3))
      errs.nombres = { fieldLabel: 'Nombres y Apellidos', pictogram: '👤', message: 'Escribe tus nombres y apellidos.', howToFix: 'Al menos 3 letras, tal como en tu cédula.' };
    if (tramiteFieldIds.has('carrera') && (!formData.carrera || formData.carrera.trim().length < 3))
      errs.carrera = { fieldLabel: 'Carrera Universitaria', pictogram: '🎓', message: 'Indica tu carrera.', howToFix: 'Escribe el nombre de tu carrera.' };

    setFormErrors(errs);
    const keys = Object.keys(errs);
    if (keys.length > 0) {
      playSoundAlert('error');
      setTimeout(() => { const t = fieldRefs[keys[0]]?.current; if (t) { t.focus(); t.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 60);
      announceToScreenReader(`${keys.length} error${keys.length > 1 ? 'es' : ''}. Campo: ${errs[keys[0]].fieldLabel}: ${errs[keys[0]].message}`, 'assertive');
      return false;
    }
    return true;
  };

  // ── Envío final y guardado en historial ───────────────────────────────────
  const handleFinalSubmit = () => {
    if (!confirmedSubmission || isSubmitting) return;
    setIsSubmitting(true);
    setSubmissionError('');
    setTimeout(async () => {
      const codigo = `TC-${Math.floor(100000 + Math.random() * 900000)}`;
      try {
        await saveCompletedTramite({
          draftId: remoteDraftId,
          tramiteId: tramite.id,
          tramiteCodigo: tramite.codigo,
          tramiteTitulo: tramite.titulo,
          tramiteInstitucion: tramite.institucion,
          tramitePictograma: tramite.pictograma,
          comprobanteCodigo: codigo,
          formData,
        });
        setComprobanteCodigo(codigo);
        setPdfDownloadedName('');
        setFase(5);
        playSoundAlert('success');
        announceToScreenReader(`Simulación completada. Código: ${codigo}. Puedes descargar el PDF de demostración.`, 'polite');
        speakText(`Trámite simulado con éxito. Tu código es ${codigo}.`);
      } catch (error) {
        setSubmissionError(`No se pudo guardar la finalización: ${error.message || 'revisa tu conexión e inténtalo otra vez.'}`);
      } finally { setIsSubmitting(false); }
    }, 800);
  };

  const handleDownloadPdf = () => {
    const fileName = downloadAccessibleCertificatePdf({ tramite, comprobanteCodigo, formData, activeUser });
    setPdfDownloadedName(fileName);
    playSoundAlert('success');
    announceToScreenReader(`PDF descargado: ${fileName}.`, 'polite');
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <div className="space-y-5">
      {/* Diálogo de confirmación de salida */}
      {showExitDialog && (
        <ExitConfirmDialog
          onConfirm={() => { setShowExitDialog(false); onBackToCatalog(); }}
          onCancel={() => setShowExitDialog(false)}
        />
      )}

      {/* Barra de navegación superior */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <button
          type="button"
          onClick={handleRequestBack}
          className="touch-target-min px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border-2 border-slate-300 font-bold text-xs text-slate-800 flex items-center gap-2 shadow-sm transition-all"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Volver al Catálogo</span>
        </button>

        {/* Badge de modo de formato del usuario */}
        {(isPictograma || isAudioTTS || isLsec) && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black border-2 bg-amber-50 border-amber-300 text-amber-950">
            {isPictograma ? <Image className="w-3.5 h-3.5" aria-hidden="true" /> : isLsec ? <Video className="w-3.5 h-3.5" aria-hidden="true" /> : <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />}
            Modo {isPictograma ? 'pictogramas' : isLsec ? 'LSEC (Lengua de Señas)' : 'audio activado'}
          </span>
        )}
      </div>

      {/* Barra de progreso visual */}
      <ProgressBar fase={fase} />

      {/* Aviso de borrador restaurado */}
      {progressRestored && (
        <p role="status" aria-live="polite" className="rounded-xl border-2 border-emerald-300 bg-emerald-50 p-3 text-sm font-semibold text-emerald-950">
          ✅ Borrador recuperado: retomaste el paso {fase} de 5. Tu avance se guarda automáticamente.
        </p>
      )}

      {/* Encabezado del trámite */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border-2 border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-2xl" aria-hidden="true">{tramite.pictograma}</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-blue-100 text-blue-900 border border-blue-200">{tramite.codigo}</span>
            <span className="text-xs text-slate-700 font-semibold">{tramite.institucion}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">{tramite.titulo}</h1>
          {isPictograma && (
            <p className="text-sm text-slate-700 font-semibold mt-1">
              {settings.plainLanguage ? tramite.descripcionSencilla : tramite.descripcionCorta}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => { if (isSpeaking) stopSpeech(); else speakText(`${tramite.titulo}. ${tramite.audioGuia}`, { force: true }); }}
          className={`touch-target-min shrink-0 px-4 py-2 rounded-xl border-2 text-xs font-bold flex items-center gap-2 transition-all ${
            isSpeaking ? 'bg-amber-400 text-black border-black ring-2 ring-black' : 'bg-slate-100 text-slate-800 border-slate-300'
          }`}
        >
          {isSpeaking ? <VolumeX className="w-4 h-4" aria-hidden="true" /> : <Volume2 className="w-4 h-4 text-blue-700" aria-hidden="true" />}
          <span>{isSpeaking ? 'Detener voz' : 'Escuchar instrucciones'}</span>
        </button>
      </div>

      {/* ════════════════════════════════════════════════════════
          FASE 1 — REQUISITOS
          ════════════════════════════════════════════════════════ */}
      {fase === 1 && (
        <section aria-labelledby="fase1-h" className="bg-white rounded-3xl border-2 border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
          <h2 id="fase1-h" className="text-xl font-black text-slate-900">
            {isPictograma ? '📋 Paso 1: ¿Qué necesitas?' : 'Paso 1: Requisitos del Trámite en Lenguaje Claro'}
          </h2>

          <div className="bg-blue-50/70 p-5 rounded-2xl border-2 border-blue-200 space-y-3">
            <h3 className="text-sm font-black text-blue-950 uppercase tracking-wider">
              {isPictograma ? '✅ Lista de cosas que necesitas:' : '¿Qué necesitas para este trámite?'}
            </h3>
            <ul className="space-y-2.5">
              {tramite.requisitos.map((req, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-slate-800 font-medium">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Tiempo estimado */}
          <div className="flex items-center gap-2 text-sm text-slate-700 font-semibold">
            <Clock className="w-4 h-4 text-blue-700" aria-hidden="true" />
            <span>Tiempo estimado: <strong>{tramite.tiempoEstimado}</strong></span>
          </div>

          {/* Placeholder de Video en Lengua de Señas Ecuatoriana (LSEC) — Punto 7 */}
          <div
            role="region"
            aria-labelledby="lsec-placeholder-title"
            className={`rounded-2xl border-2 p-5 space-y-4 ${
              isLsec ? 'bg-indigo-50 border-indigo-400 ring-2 ring-indigo-200' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 border border-indigo-300 text-indigo-800 flex items-center justify-center shrink-0" aria-hidden="true">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="lsec-placeholder-title" className="text-sm font-black text-slate-900">
                    Explicación en Lengua de Señas Ecuatoriana (LSEC)
                  </h3>
                  <p className="text-xs text-slate-700 font-medium">
                    Apoyo visual con intérprete para personas sordas o con discapacidad auditiva
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 self-start sm:self-center px-2.5 py-1 rounded-full bg-indigo-100 border border-indigo-300 text-indigo-950 text-[11px] font-black">
                <Captions className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Subtítulos incluidos</span>
              </span>
            </div>

            <div className="rounded-2xl border-2 border-dashed border-indigo-300 bg-white p-6 text-center space-y-2">
              <div className="w-14 h-14 rounded-full bg-indigo-100 text-indigo-800 flex items-center justify-center mx-auto border-2 border-indigo-200" aria-hidden="true">
                <Video className="w-7 h-7" />
              </div>
              <p className="text-sm font-black text-slate-900">
                Video en LSEC próximamente disponible para: {tramite.titulo}
              </p>
              <p className="text-xs text-slate-700 font-medium max-w-lg mx-auto">
                Este espacio está reservado para el reproductor accesible con intérprete oficial en Lengua de Señas Ecuatoriana (LSEC) y subtítulos sincronizados. Mientras tanto, puedes revisar la transcripción completa en texto claro.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowLsecTranscript((prev) => !prev)}
                  aria-expanded={showLsecTranscript}
                  aria-controls="lsec-transcript-box"
                  className="touch-target-min px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-black text-xs inline-flex items-center gap-2 focus:ring-4 focus:ring-amber-400"
                >
                  <Captions className="w-4 h-4" aria-hidden="true" />
                  <span>{showLsecTranscript ? 'Ocultar transcripción del video' : 'Ver transcripción del video en texto claro'}</span>
                </button>
              </div>
            </div>

            {showLsecTranscript && (
              <div
                id="lsec-transcript-box"
                className="p-4 rounded-xl bg-white border-2 border-indigo-200 text-sm text-slate-800 space-y-1.5"
              >
                <p className="text-xs font-black uppercase tracking-wider text-indigo-900">
                  Transcripción en lenguaje claro:
                </p>
                <p className="leading-relaxed font-medium">{tramite.audioGuia}</p>
              </div>
            )}
          </div>

          {/* Glosario */}
          <details className="rounded-2xl border-2 border-slate-200 p-4">
            <summary className="cursor-pointer font-bold text-slate-900 select-none">
              📖 Glosario: palabras difíciles explicadas
            </summary>
            <dl className="mt-3 space-y-3 text-sm text-slate-800">
              {GLOSARIO_BUROCRATICO.map((item) => (
                <div key={item.termino}>
                  <dt className="font-black">{item.termino}</dt>
                  <dd className="text-slate-700">{item.significadoClaro}</dd>
                  <dd className="text-slate-500 text-xs italic">Ejemplo: {item.ejemplo}</dd>
                </div>
              ))}
            </dl>
          </details>

          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-xs font-medium text-amber-950 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold">Aviso de demostración:</p>
              <p>Esta simulación no se conecta con ninguna institución. Los datos no se envían ni verifican en línea.</p>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setFase(2)}
              className="touch-target-min px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm flex items-center gap-2 shadow-md focus:ring-4 focus:ring-amber-400"
            >
              <span>{isPictograma ? '📄 Siguiente: subir documento' : 'Continuar: Cargar Documento'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* ════════════════════════════════════════════════════════
          FASE 2 — DOCUMENTO + OCR
          ════════════════════════════════════════════════════════ */}
      {fase === 2 && (
        <section aria-labelledby="fase2-h" className="bg-white rounded-3xl border-2 border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900 text-[11px] font-black uppercase">
              <Keyboard className="w-3.5 h-3.5" aria-hidden="true" /> Carga compatible con teclado
            </span>
            <h2 id="fase2-h" className="text-xl font-black text-slate-900">
              {isPictograma ? '📎 Paso 2: Sube tu documento' : 'Paso 2: Adjuntar Documento con Extracción de Datos'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 font-medium">
              {isPictograma
                ? 'Sube una foto de tu cédula o un PDF. El sistema leerá los datos automáticamente.'
                : 'El sistema leerá el archivo y completará los campos del formulario con los datos encontrados. Puedes revisar y corregir antes de continuar.'}
            </p>
          </div>

          {savedAttachmentName && !fileUploaded && (
            <p role="status" className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-950">
              ⚠️ Borrador restaurado. El archivo «{savedAttachmentName}» no se guarda en el navegador por seguridad; selecciónalo de nuevo para continuar.
            </p>
          )}

          <div className="p-6 rounded-2xl border-2 border-dashed border-blue-400 bg-blue-50/50 text-center space-y-4">
            <input ref={fileInputRef} type="file" id="file-upload" accept={isSupabaseMode ? '.pdf,image/png,image/jpeg' : '.pdf,.txt,image/png,image/jpeg'}
              onChange={handleFileUpload} tabIndex={-1} aria-hidden="true" className="sr-only" />

            <div className="w-16 h-16 rounded-2xl bg-blue-100 text-blue-800 flex items-center justify-center mx-auto border border-blue-300" aria-hidden="true">
              <Upload className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <button ref={uploadButtonRef} type="button" disabled={isSupabaseMode && !progressLoaded} onClick={() => fileInputRef.current?.click()}
                aria-label="Examinar y adjuntar documento de identidad desde mi equipo"
                className="touch-target-min inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm shadow-md focus:ring-4 focus:ring-amber-400">
                <Upload className="w-5 h-5" aria-hidden="true" />
                <span>Examinar archivo desde mi equipo</span>
              </button>
              <p className="text-xs text-slate-700 font-semibold">{isSupabaseMode ? 'PDF, JPG o PNG — máximo 5 MB' : 'PDF, JPG, PNG o TXT — máximo 5 MB'}</p>
            </div>

            {/* Botón de demo con archivo de perfil */}
            {!isSupabaseMode && <button type="button"
              onClick={() => processSelectedFile({ name: `${activeUser.nombres.split(' ')[0]}_Cedula.pdf`, size: 148 * 1024, type: 'application/pdf' })}
              className="touch-target-min px-4 py-2 rounded-xl bg-white hover:bg-blue-100 border-2 border-blue-300 text-xs font-black text-blue-900">
              Usar documento guardado en mi perfil (demostración)
            </button>}
          </div>

          {isSupabaseMode && remoteDocuments.length > 0 && (
            <section aria-label="Documentos guardados en este trámite" className="space-y-2">
              <h3 className="font-black text-slate-900">Documentos de este trámite</h3>
              {remoteDocuments.map((document) => {
                const statusLabel = {
                  uploaded: 'Pendiente de lectura', processing: 'Leyendo documento…',
                  processed: 'Procesado', review_required: 'Requiere que revises los datos', failed: 'No se pudo leer; bórralo para continuar'
                }[document.processing_status] || document.processing_status;
                return <div key={document.id} className="flex items-center justify-between gap-3 rounded-xl border-2 border-slate-200 bg-white p-3">
                  <div className="min-w-0"><p className="truncate text-sm font-bold text-slate-900">{document.original_name}</p>
                    <p className={`text-xs font-semibold ${document.processing_status === 'failed' ? 'text-rose-800' : 'text-slate-600'}`}>{statusLabel}</p></div>
                  <button type="button" onClick={() => handleRemoveFile(document)} aria-label={`Borrar ${document.original_name}`}
                    className="touch-target-min rounded-lg border border-rose-300 p-2 text-rose-800 hover:bg-rose-50"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                </div>;
              })}
            </section>
          )}

          {/* Error de archivo */}
          {fileError && (
            <div role="alert" className="p-4 rounded-xl bg-rose-50 border-2 border-rose-500 text-rose-950 font-bold text-sm flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-700 shrink-0" aria-hidden="true" />
              <span>{fileError}</span>
            </div>
          )}

          {/* Extracción en curso */}
          {isExtracting && (
            <div role="status" aria-live="polite" className="p-4 rounded-xl bg-blue-50 border-2 border-blue-300 text-blue-950 font-semibold text-sm flex items-center gap-3">
              <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" aria-hidden="true" />
              <span>Leyendo el documento y extrayendo datos... Por favor espera.</span>
            </div>
          )}

          {/* Resultado de extracción */}
          {!isSupabaseMode && extractionCompleted && fileUploaded && (
            <div role="status" aria-live="polite" className="p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-400 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                  <span className="font-black text-emerald-950 text-sm">{fileUploaded.name}</span>
                  <span className="text-xs text-emerald-800 font-semibold">({fileUploaded.sizeKB} KB)</span>
                </div>
                <button type="button" onClick={handleRemoveFile}
                  className="touch-target-min p-1.5 rounded-lg hover:bg-rose-100 text-rose-700 border border-rose-300"
                  aria-label="Eliminar archivo adjunto">
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {formData.cedula && <div className="bg-white rounded-lg p-2 border border-emerald-200"><span className="font-black text-slate-700">Cédula:</span> <span className="font-semibold">{formData.cedula}</span></div>}
                {formData.nombres && <div className="bg-white rounded-lg p-2 border border-emerald-200"><span className="font-black text-slate-700">Nombres:</span> <span className="font-semibold">{formData.nombres}</span></div>}
                {formData.carrera && <div className="bg-white rounded-lg p-2 border border-emerald-200 col-span-2"><span className="font-black text-slate-700">Carrera:</span> <span className="font-semibold">{formData.carrera}</span></div>}
                {formData.semestre && <div className="bg-white rounded-lg p-2 border border-emerald-200 col-span-2"><span className="font-black text-slate-700">Semestre detectado:</span> <span className="font-semibold">{formData.semestre}</span></div>}
              </div>

              <p className="text-xs text-emerald-900 font-semibold">
                ✅ Datos precargados en el formulario. Revísalos en el siguiente paso y corrige si algo no es correcto.
              </p>
            </div>
          )}

          {isSupabaseMode && pendingReviewDocumentId && (
            <div className="rounded-xl border-2 border-amber-400 bg-amber-50 p-4 space-y-3">
              <p className="text-sm font-semibold text-amber-950">Revisa y corrige estos datos detectados. La baja confianza requiere confirmación manual.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-bold text-slate-800">Cédula<input value={formData.cedula} onChange={(event) => setFormData((current) => ({ ...current, cedula: event.target.value.replace(/\D/g, '').slice(0, 10) }))} inputMode="numeric" maxLength={10} className="mt-1 w-full rounded-lg border border-amber-500 bg-white p-2 text-sm" /></label>
                <label className="text-xs font-bold text-slate-800">Nombres<input value={formData.nombres} onChange={(event) => setFormData((current) => ({ ...current, nombres: event.target.value }))} className="mt-1 w-full rounded-lg border border-amber-500 bg-white p-2 text-sm" /></label>
              </div>
              <button type="button" onClick={handleConfirmExtractedData}
                className="touch-target-min rounded-xl bg-amber-500 px-4 py-2 font-black text-amber-950 hover:bg-amber-400">
                Confirmar datos revisados
              </button>
            </div>
          )}

          <div className="flex justify-between gap-3 pt-2">
            <button type="button" onClick={() => setFase(1)}
              className="touch-target-min px-5 py-3 rounded-xl bg-white border-2 border-slate-300 text-slate-800 font-bold text-sm flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Volver
            </button>
            <button type="button" disabled={!canContinueFromDocuments} onClick={() => { if (canContinueFromDocuments) setFase(3); else { playSoundAlert('error'); announceToScreenReader(isSupabaseMode && remoteDocuments.some((doc) => ['failed', 'uploaded', 'processing', 'review_required'].includes(doc.processing_status)) ? 'Borra los documentos que no se pudieron leer o termina su revisión antes de continuar.' : 'Adjunta y procesa al menos un documento antes de continuar.', 'assertive'); } }}
              aria-disabled={!canContinueFromDocuments}
              className="touch-target-min px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm flex items-center gap-2 shadow-md focus:ring-4 focus:ring-amber-400">
              <span>{isPictograma ? '📝 Siguiente: llenar datos' : 'Continuar: Completar Formulario'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* ════════════════════════════════════════════════════════
          FASE 3 — FORMULARIO + ASISTENTE IA
          ════════════════════════════════════════════════════════ */}
      {fase === 3 && (
        <section aria-labelledby="fase3-h" className="space-y-5">
          <div className="bg-white rounded-3xl border-2 border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
            <h2 id="fase3-h" className="text-xl font-black text-slate-900">
              {isPictograma ? '✏️ Paso 3: Revisa y completa tus datos' : 'Paso 3: Formulario del Trámite'}
            </h2>

            {/* Banner de error accesible */}
            <ErrorSummaryBanner errors={formErrors} onFocusField={(k) => { const t = fieldRefs[k]?.current; if (t) { t.focus(); t.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }} autoFocusBanner={false} />

            {/* Campos dinámicos del trámite */}
            <div className="space-y-5">
              {tramite.camposRequeridos.map((campo) => {
                const isError = formErrors[campo.id];
                const baseInput = 'touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 text-base font-semibold transition-all';
                const errorClass = isError ? 'border-rose-600 bg-rose-50 focus:ring-4 focus:ring-rose-300' : 'border-slate-300 focus:border-blue-700 focus:ring-4 focus:ring-blue-200';

                return (
                  <div key={campo.id} className="space-y-1.5">
                    <label htmlFor={`field-${campo.id}`} className="block text-sm font-extrabold text-slate-900">
                      {isPictograma ? `${campo.label}` : campo.label}
                      {['cedula','nombres','carrera'].includes(campo.id) && <span className="text-rose-600 ml-1">*</span>}
                    </label>

                    {settings.plainLanguage && campo.ayuda && (
                      <p className="text-xs text-slate-600 font-medium">💡 {campo.ayuda}</p>
                    )}

                    {campo.tipo === 'select' ? (
                      <select
                        id={`field-${campo.id}`}
                        ref={fieldRefs[campo.id]}
                        value={formData[campo.id] || ''}
                        onChange={e => updateField(campo.id, e.target.value)}
                        className={`${baseInput} ${errorClass}`}
                        aria-invalid={Boolean(isError)}
                      >
                        <option value="">— Selecciona una opción —</option>
                        {(campo.opciones || []).map(op => <option key={op} value={op}>{op}</option>)}
                      </select>
                    ) : campo.tipo === 'textarea' ? (
                      <textarea
                        id={`field-${campo.id}`}
                        ref={fieldRefs[campo.id]}
                        rows={3}
                        value={formData[campo.id] || ''}
                        onChange={e => updateField(campo.id, e.target.value)}
                        placeholder={campo.placeholder}
                        className={`${baseInput} ${errorClass} resize-none`}
                        aria-invalid={Boolean(isError)}
                      />
                    ) : (
                      <input
                        id={`field-${campo.id}`}
                        ref={fieldRefs[campo.id]}
                        type={campo.tipo || 'text'}
                        value={formData[campo.id] || ''}
                        onChange={e => updateField(campo.id, e.target.value)}
                        placeholder={campo.placeholder}
                        className={`${baseInput} ${errorClass}`}
                        aria-invalid={Boolean(isError)}
                        inputMode={campo.tipo === 'number' ? 'numeric' : undefined}
                      />
                    )}

                    {isError && (
                      <p role="alert" className="text-xs font-bold text-rose-700 flex items-center gap-1">
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{isError.message}</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Panel del Asistente IA */}
          {!isAiAssistantComplete && AI_QUESTIONS.length > 0 && (
            <div className="bg-blue-950 rounded-3xl border-2 border-blue-800 p-5 sm:p-6 space-y-4 shadow-md">
              <div className="flex items-center gap-2">
                <Bot className="w-6 h-6 text-amber-400" aria-hidden="true" />
                <h3 className="font-black text-white text-base">
                  {isPictograma ? '🤖 Asistente: te hago una pregunta' : 'Asistente IA: completar campos con dictado'}
                </h3>
              </div>

              <div className="bg-blue-900/60 rounded-2xl p-4 space-y-3">
                <p className="text-sm font-bold text-blue-100">
                  {isPictograma ? `Pregunta ${aiQuestionIndex + 1}:` : `Pregunta ${aiQuestionIndex + 1} de ${AI_QUESTIONS.length}:`}
                </p>
                <p className="text-base font-black text-white">{currentAiQuestion.question}</p>

                <div className="flex gap-2">
                  <button type="button" onClick={handleToggleVoiceDictation}
                    className={`touch-target-min px-4 py-2.5 rounded-xl border-2 text-sm font-black flex items-center gap-2 transition-all ${
                      isListening ? 'bg-rose-500 text-white border-rose-700 animate-pulse' : 'bg-blue-800 text-white border-blue-600 hover:bg-blue-700'
                    }`}
                    aria-label={isListening ? 'Detener dictado por voz' : 'Iniciar dictado por voz'}>
                    {isListening ? <MicOff className="w-4 h-4" aria-hidden="true" /> : <Mic className="w-4 h-4" aria-hidden="true" />}
                    <span>{isListening ? 'Escuchando...' : 'Dictar respuesta'}</span>
                  </button>
                </div>

                {dictationStatus && (
                  <p role="status" aria-live="polite" className="text-xs text-blue-200 font-semibold">{dictationStatus}</p>
                )}

                {userSpeechInput && !isReviewingAiAnswer && (
                  <div className="space-y-2">
                    <label htmlFor="ai-captured-answer" className="block text-xs text-blue-200 font-semibold">Respuesta capturada:</label>
                    <input id="ai-captured-answer" type="text" value={userSpeechInput} onChange={e => setUserSpeechInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white text-slate-900 font-semibold text-sm border-2 border-blue-300 focus:ring-2 focus:ring-amber-400" />
                    <button type="button"
                      onClick={() => { handleAiConfirmAnswer(currentAiQuestion.field, userSpeechInput); setUserSpeechInput(''); setDictationStatus(''); }}
                      className="touch-target-min w-full px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-sm flex items-center justify-center gap-2">
                      <Check className="w-4 h-4" aria-hidden="true" />
                      Confirmar e insertar en el formulario
                    </button>
                  </div>
                )}
              </div>

              <button type="button" onClick={() => setIsAiAssistantComplete(true)}
                className="touch-target-min text-xs text-blue-300 underline font-semibold hover:text-white">
                Omitir asistente, completaré los campos manualmente
              </button>
            </div>
          )}

          {isAiAssistantComplete && (
            <p role="status" className="rounded-xl border-2 border-emerald-300 bg-emerald-50 p-3 text-sm font-semibold text-emerald-950">
              ✅ Asistente completado. Revisa los datos en el formulario de arriba y continúa.
            </p>
          )}

          <div className="flex justify-between gap-3">
            <button type="button" onClick={() => setFase(2)}
              className="touch-target-min px-5 py-3 rounded-xl bg-white border-2 border-slate-300 text-slate-800 font-bold text-sm flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Volver
            </button>
            <button type="button"
              onClick={() => { if (validateForm()) { playSoundAlert('success'); setFase(4); announceToScreenReader('Formulario correcto. Pasando al resumen.', 'polite'); } }}
              className="touch-target-min px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm flex items-center gap-2 shadow-md focus:ring-4 focus:ring-amber-400">
              <span>{isPictograma ? '👁️ Ver resumen' : 'Continuar: Ver Resumen'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* ════════════════════════════════════════════════════════
          FASE 4 — RESUMEN Y CONFIRMACIÓN
          ════════════════════════════════════════════════════════ */}
      {fase === 4 && (
        <section aria-labelledby="fase4-h" className="bg-white rounded-3xl border-2 border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
          <h2 id="fase4-h" className="text-xl font-black text-slate-900">
            {isPictograma ? '👁️ Paso 4: Revisa todo antes de enviar' : 'Paso 4: Revisión Final del Trámite'}
          </h2>

          <div className="bg-slate-50 rounded-2xl border-2 border-slate-200 divide-y divide-slate-200">
            <div className="p-4 flex justify-between items-center">
              <span className="text-xs font-black text-slate-700 uppercase tracking-wider">Trámite</span>
              <span className="text-sm font-black text-slate-900">{tramite.titulo}</span>
            </div>
            {tramite.camposRequeridos.map(campo => (
              <div key={campo.id} className="p-4 flex justify-between items-start gap-4">
                <span className="text-xs font-bold text-slate-600 shrink-0">{campo.label}</span>
                <span className="text-sm font-semibold text-slate-900 text-right break-words max-w-[60%]">
                  {formData[campo.id] || <em className="text-slate-400 font-normal">— no completado —</em>}
                </span>
              </div>
            ))}
          </div>

          <label className="flex items-start gap-3 p-4 bg-blue-50 rounded-xl border-2 border-blue-200 cursor-pointer select-none">
            <input type="checkbox" checked={confirmedSubmission}
              onChange={e => setConfirmedSubmission(e.target.checked)}
              className="w-5 h-5 mt-0.5 accent-blue-800 shrink-0" />
            <span className="text-sm font-semibold text-blue-950">
              Confirmo que los datos son correctos y autorizo el envío de esta solicitud de demostración.
            </span>
          </label>

          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-950 font-medium flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>Esta es una demostración. No se envía ninguna solicitud a ninguna institución.</span>
          </div>

          {submissionError && <p role="alert" className="rounded-xl border-2 border-rose-400 bg-rose-50 p-3 text-sm font-semibold text-rose-900">{submissionError}</p>}

          <div className="flex justify-between gap-3 flex-wrap">
            <button type="button" onClick={() => setFase(3)}
              className="touch-target-min px-5 py-3 rounded-xl bg-white border-2 border-slate-300 text-slate-800 font-bold text-sm flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Volver a editar
            </button>
            <button type="button" onClick={handleFinalSubmit} disabled={!confirmedSubmission || isSubmitting}
              className="touch-target-min px-6 py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-black text-sm flex items-center gap-2 shadow-md focus:ring-4 focus:ring-amber-400 transition-all">
              {isSubmitting
                ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" /><span>Procesando...</span></>
                : <><Check className="w-4 h-4" aria-hidden="true" /><span>{isPictograma ? '🚀 Enviar' : 'Enviar Solicitud de Demostración'}</span></>}
            </button>
          </div>
        </section>
      )}

      {/* ════════════════════════════════════════════════════════
          FASE 5 — RESULTADO Y PDF
          ════════════════════════════════════════════════════════ */}
      {fase === 5 && (
        <section
          aria-labelledby="fase5-h"
          className="bg-white rounded-3xl border-4 border-emerald-500 p-6 sm:p-10 space-y-7 text-center shadow-md"
        >
          <div className="flex flex-col items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-950 border border-emerald-300 text-xs font-black uppercase">
              <Check className="w-4 h-4" aria-hidden="true" /> Trámite finalizado
            </span>
            <div className="w-24 h-24 rounded-full bg-emerald-100 border-4 border-emerald-600 text-emerald-700 flex items-center justify-center shadow-sm" aria-hidden="true">
              <CheckCircle2 className="w-14 h-14" />
            </div>
          </div>

          <div className="space-y-2 max-w-xl mx-auto">
            <h2 id="fase5-h" className="text-2xl sm:text-3xl font-black text-slate-950">
              {isPictograma ? '🎉 ¡Listo!' : 'Simulación completada con éxito'}
            </h2>
            <p className="text-sm sm:text-base text-slate-700 font-semibold leading-relaxed">
              {isPictograma
                ? 'Tu trámite fue enviado. No es real, es una práctica. Puedes descargar el comprobante.'
                : 'Se generó un resultado de demostración. No se envió ninguna solicitud a ninguna institución. Puedes descargar un PDF de ejemplo.'}
            </p>
            {comprobanteCodigo && (
              <div className="mt-3 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 border-2 border-slate-300">
                <span className="text-xs font-bold text-slate-700">Código de demostración:</span>
                <code className="font-black text-blue-900 text-sm">{comprobanteCodigo}</code>
              </div>
            )}
          </div>

          {/* Resumen visual de 3 pasos completados */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto text-left" aria-label="Pasos completados">
            {[
              { emoji: '📎', label: 'Documento adjuntado', desc: savedAttachmentName || 'Documento de perfil' },
              { emoji: '✏️', label: 'Formulario completado', desc: formData.nombres || activeUser.nombres },
              { emoji: '✅', label: 'Solicitud enviada',    desc: comprobanteCodigo },
            ].map((step, i) => (
              <div key={i} className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-200 space-y-1">
                <span className="text-2xl" aria-hidden="true">{step.emoji}</span>
                <p className="font-black text-emerald-950 text-sm">{step.label}</p>
                <p className="text-xs text-emerald-800 font-semibold truncate">{step.desc}</p>
              </div>
            ))}
          </div>

          {/* Acciones finales */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <button
              ref={downloadPdfButtonRef}
              type="button"
              onClick={handleDownloadPdf}
              className="touch-target-min w-full sm:w-auto px-7 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md focus:ring-4 focus:ring-amber-400"
            >
              <Download className="w-5 h-5" aria-hidden="true" />
              <span>Descargar PDF Accesible</span>
            </button>
            <button
              type="button"
              onClick={onBackToCatalog}
              className="touch-target-min w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white border-2 border-slate-300 text-slate-800 font-black text-sm flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Volver al Catálogo</span>
            </button>
          </div>

          {pdfDownloadedName && (
            <p role="status" aria-live="polite" className="text-xs font-semibold text-emerald-800">
              ✅ PDF descargado: {pdfDownloadedName}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
