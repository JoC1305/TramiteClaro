import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  Bot,
  Mic,
  MicOff,
  Download,
  Printer,
  Volume2,
  VolumeX,
  Clock,
  ShieldCheck,
  RefreshCw,
  Trash2,
  Keyboard,
  Bell,
  BellOff,
  Check
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { useUser } from '../context/UserContext';
import { ErrorSummaryBanner } from './ErrorSummaryBanner';
import { downloadAccessibleCertificatePdf } from '../utils/accessiblePdf';
import { GLOSARIO_BUROCRATICO } from '../data/tramitesData';

export function TramiteFlow({ tramite, onBackToCatalog }) {
  const {
    speakText,
    isSpeaking,
    stopSpeech,
    settings,
    toggleMuteAssistantVoice,
    toggleSoundAlerts,
    playSoundAlert,
    announceToScreenReader
  } = useAccessibility();
  const { activeUser } = useUser();

  // Pasos del flujo guiado:
  // 1: Requisitos e Instrucciones Claras (RF-15)
  // 2: Carga y Extracción Asistida Operable por Teclado (RF-05, RF-06, RF-23)
  // 3: Formulario + Validación Cognitiva/Teclado + IA con Dictado sin choque de voz (RF-19, RF-24, RF-25)
  // 4: Resumen y Confirmación Explícita (RF-10, RF-11)
  // 5: Pantalla de Éxito Cognitiva y PDF Etiquetado Descargable por Teclado (RF-20, RF-26)
  const [fase, setFase] = useState(1);
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [progressRestored, setProgressRestored] = useState(false);
  const [savedAttachmentName, setSavedAttachmentName] = useState('');
  const [confirmedSubmission, setConfirmedSubmission] = useState(false);
  const [pendingAiAnswer, setPendingAiAnswer] = useState('');
  const [isReviewingAiAnswer, setIsReviewingAiAnswer] = useState(false);
  const [isAiAssistantComplete, setIsAiAssistantComplete] = useState(false);

  // Fase 2: Carga de archivo accesible (RF-23)
  const [fileUploaded, setFileUploaded] = useState(null);
  const [fileError, setFileError] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionCompleted, setExtractionCompleted] = useState(false);

  // Fase 3: Datos del formulario y errores (RF-19, RF-25)
  const [formData, setFormData] = useState({
    cedula: activeUser.cedula || '',
    nombres: activeUser.nombres || '',
    carrera: activeUser.carrera || 'Derecho',
    semestre: '5to Semestre',
    motivo: 'Trámite de Beca o Descuento',
    ingresoFamiliar: '450',
    tipoAyuda: 'Subsidio Económico Mensual',
    justificacion: 'Requiero apoyo para cubrir material accesible y transporte adaptado.',
    campus: 'Campus Central',
    tipoRelieve: 'Relieve Braille Grado 1'
  });

  const [formErrors, setFormErrors] = useState({});
  const [focusAnnouncementText, setFocusAnnouncementText] = useState('');

  // Fase 3: Asistente IA y Dictado por Voz (RF-24)
  const [aiQuestionIndex, setAiQuestionIndex] = useState(0);
  const [userSpeechInput, setUserSpeechInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [dictationStatus, setDictationStatus] = useState('');
  const recognitionRef = useRef(null);

  // Fase 4 y 5: Envío, éxito y descarga PDF accesible (RF-20, RF-26)
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [comprobanteCodigo, setComprobanteCodigo] = useState('');
  const [pdfDownloadedName, setPdfDownloadedName] = useState('');

  const fileInputRef = useRef(null);
  const uploadButtonRef = useRef(null);
  const downloadPdfButtonRef = useRef(null);
  const fieldRefs = {
    cedula: useRef(null),
    nombres: useRef(null),
    carrera: useRef(null),
    semestre: useRef(null),
    motivo: useRef(null)
  };

  const AI_QUESTIONS = [
    { field: 'cedula', question: '¿Cuál es tu número de cédula de 10 dígitos?', sample: activeUser.cedula || '1723456789' },
    { field: 'nombres', question: '¿Cuáles son tus nombres y apellidos completos?', sample: activeUser.nombres || 'Sofía Valentina Mendoza Carrera' },
    { field: 'carrera', question: '¿Qué carrera universitaria estás cursando actualmente?', sample: activeUser.carrera || 'Derecho — 5to Semestre' },
    { field: 'motivo', question: '¿Para qué trámite o necesidad requieres este certificado?', sample: 'Trámite de Beca o Descuento' }
  ];
  const progressStorageKey = `tramiteclaro-progress-${activeUser.cedula || activeUser.id || 'demo'}-${tramite.codigo}`;
  const currentAiQuestion = AI_QUESTIONS[Math.min(aiQuestionIndex, AI_QUESTIONS.length - 1)];

  useEffect(() => {
    try {
      const rawProgress = localStorage.getItem(progressStorageKey);
      if (!rawProgress) return;
      const progress = JSON.parse(rawProgress);
      if (progress.completed) {
        localStorage.removeItem(progressStorageKey);
        return;
      }
      setProgressRestored(true);
      if (progress.formData) setFormData((current) => ({ ...current, ...progress.formData }));
      if (Number.isInteger(progress.fase) && progress.fase >= 1 && progress.fase <= 4) setFase(progress.fase);
      if (Number.isInteger(progress.aiQuestionIndex)) setAiQuestionIndex(Math.min(progress.aiQuestionIndex, AI_QUESTIONS.length - 1));
      if (typeof progress.attachmentName === 'string') setSavedAttachmentName(progress.attachmentName);
      if (typeof progress.pendingAiAnswer === 'string') setPendingAiAnswer(progress.pendingAiAnswer);
      if (typeof progress.isReviewingAiAnswer === 'boolean') setIsReviewingAiAnswer(progress.isReviewingAiAnswer);
      if (typeof progress.isAiAssistantComplete === 'boolean') setIsAiAssistantComplete(progress.isAiAssistantComplete);
      if (typeof progress.userSpeechInput === 'string') setUserSpeechInput(progress.userSpeechInput);
    } catch {
      // El formulario sigue disponible aunque el borrador local no se pueda leer.
    } finally {
      setProgressLoaded(true);
    }
  }, [progressStorageKey]);

  useEffect(() => {
    if (!progressLoaded) return;
    try {
      if (fase === 5) {
        localStorage.setItem(progressStorageKey, JSON.stringify({ completed: true }));
        return;
      }
      localStorage.setItem(progressStorageKey, JSON.stringify({
        fase,
        formData,
        aiQuestionIndex,
        attachmentName: fileUploaded?.name || savedAttachmentName,
        pendingAiAnswer,
        isReviewingAiAnswer,
        userSpeechInput,
        isAiAssistantComplete
      }));
    } catch {
      // La persona puede terminar el trámite aunque localStorage esté bloqueado o lleno.
    }
  }, [progressLoaded, progressStorageKey, fase, formData, aiQuestionIndex, fileUploaded, savedAttachmentName, pendingAiAnswer, isReviewingAiAnswer, userSpeechInput, isAiAssistantComplete]);

  // Limpiar reconocimiento de voz al desmontar
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop?.();
      } catch (_) {}
    };
  }, []);

  // Al entrar a Fase 5, enfocar el botón de descarga PDF para acceso directo por teclado (RF-26)
  useEffect(() => {
    if (fase === 5) {
      setTimeout(() => {
        downloadPdfButtonRef.current?.focus();
      }, 120);
    }
  }, [fase]);

  // ============================================================
  // RF-23: Carga de archivo operable 100% por teclado + anuncio ARIA
  // ============================================================
  const processSelectedFile = (file) => {
    setFileError('');
    const allowedTypes = ['application/pdf', 'image/png', 'image/jpeg'];
    const maxBytes = 5 * 1024 * 1024;

    if (file.type && !allowedTypes.includes(file.type)) {
      const msg = 'Formato no compatible. Selecciona un archivo PDF, JPG o PNG.';
      setFileError(msg);
      playSoundAlert('error');
      announceToScreenReader(`Error al adjuntar archivo: ${msg}`, 'assertive');
      return;
    }

    if (file.size && file.size > maxBytes) {
      const msg = 'El archivo supera el tamaño máximo de 5 megabytes.';
      setFileError(msg);
      playSoundAlert('error');
      announceToScreenReader(`Error al adjuntar archivo: ${msg}`, 'assertive');
      return;
    }

    const sizeKB = file.size ? Math.max(1, Math.round(file.size / 1024)) : 128;
    const normalizedFile = { name: file.name, sizeKB, type: file.type || 'application/pdf' };

    setFileUploaded(normalizedFile);
    setSavedAttachmentName(file.name);
    setIsExtracting(true);
    setExtractionCompleted(false);

    announceToScreenReader(
      `Archivo adjuntado correctamente: ${normalizedFile.name}, de ${sizeKB} kilobytes. Iniciando extracción asistida de datos.`,
      'polite'
    );

    setTimeout(() => {
      setIsExtracting(false);
      setExtractionCompleted(true);
      setFormData((prev) => ({
        ...prev,
        cedula: prev.cedula || activeUser.cedula || '1723456789',
        nombres: prev.nombres || activeUser.nombres
      }));
      playSoundAlert('success');
      announceToScreenReader(
        `Archivo ${normalizedFile.name} verificado. Cédula y nombres precargados en el formulario.`,
        'polite'
      );
      // Respeta RF-24: speakText no habla si muteAssistantVoice está activo
      speakText('Documento verificado con éxito. Los datos de tu cédula fueron precargados en el formulario.');
    }, 900);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processSelectedFile(file);
  };

  const handleRemoveFile = () => {
    const oldName = fileUploaded?.name;
    setFileUploaded(null);
    setExtractionCompleted(false);
    setFileError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    announceToScreenReader(`Archivo ${oldName || ''} eliminado. Puedes adjuntar un nuevo documento con el botón Examinar.`, 'polite');
    uploadButtonRef.current?.focus();
  };

  // ============================================================
  // RF-24: Dictado por voz real (Web Speech API + respaldo) sin choque con lector
  // ============================================================
  const handleToggleVoiceDictation = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop?.();
      } catch (_) {}
      setIsListening(false);
      setDictationStatus('Dictado detenido.');
      announceToScreenReader('Dictado por voz detenido.', 'polite');
      return;
    }

    // Siempre detener cualquier voz sintetizada propia antes de dictar (RF-24)
    stopSpeech();

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const currentQ = AI_QUESTIONS[aiQuestionIndex];

    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.lang = 'es-EC';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        recognitionRef.current = recognition;

        setIsListening(true);
        setDictationStatus('Escuchando tu voz... habla ahora.');
        announceToScreenReader('Micrófono activo para dictado por voz.', 'polite');

        recognition.onresult = (event) => {
          const transcript = event.results?.[0]?.[0]?.transcript?.trim() || '';
          if (transcript) {
            setUserSpeechInput(transcript);
            setDictationStatus(`Texto dictado reconocido: "${transcript}"`);
            announceToScreenReader(`Texto dictado: ${transcript}. Revisa y pulsa Confirmar e insertar en el campo.`, 'polite');
          }
          setIsListening(false);
        };

        recognition.onerror = () => {
          // Respaldo accesible si el navegador bloquea micrófono en entorno local
          setUserSpeechInput(currentQ.sample);
          setDictationStatus(`Micrófono no disponible; se completó respuesta dictada de demostración: "${currentQ.sample}".`);
          announceToScreenReader(`Respuesta capturada: ${currentQ.sample}.`, 'polite');
          setIsListening(false);
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognition.start();
        return;
      } catch (_) {
        // continúa al respaldo
      }
    }

    // Respaldo de demostración si el navegador no implementa SpeechRecognition
    setIsListening(true);
    setDictationStatus('Escuchando dictado por voz...');
    announceToScreenReader('Dictado por voz activo.', 'polite');
    setTimeout(() => {
      setUserSpeechInput(currentQ.sample);
      setIsListening(false);
      setDictationStatus(`Dictado completado sin voz sintetizada superpuesta: "${currentQ.sample}"`);
      announceToScreenReader(`Dictado completado: ${currentQ.sample}. Pulsa Confirmar para insertarlo en el campo.`, 'polite');
    }, 1000);
  };

  const updateField = (field, value) => {
    setFormData((previous) => ({ ...previous, [field]: value }));
    const messages = {
      cedula: value.trim().length === 10 && /^\d{10}$/.test(value.trim()) ? null : { fieldLabel: 'Cédula de Identidad', pictogram: '🪪', message: 'La cédula debe tener exactamente 10 números.', howToFix: 'Escribe los 10 dígitos sin espacios ni guiones.' },
      nombres: value.trim().length >= 3 && /^[\p{L} ]+$/u.test(value.trim()) ? null : { fieldLabel: 'Nombres y Apellidos Completos', pictogram: '👤', message: 'Escribe tus nombres usando letras y espacios.', howToFix: 'Ingresa el nombre tal como aparece en tu documento.' },
      carrera: value.trim().length >= 3 ? null : { fieldLabel: 'Carrera Universitaria', pictogram: '🎓', message: 'Indica la carrera que estudias.', howToFix: 'Escribe el nombre de tu carrera.' },
      semestre: value ? null : { fieldLabel: 'Nivel o Semestre Cursado', pictogram: '📚', message: 'Selecciona tu nivel o semestre.', howToFix: 'Elige tu nivel actual.' },
      motivo: value ? null : { fieldLabel: 'Motivo o Finalidad del Trámite', pictogram: '📝', message: 'Selecciona el motivo del trámite.', howToFix: 'Elige una opción de la lista.' }
    };
    if (!(field in messages)) return;
    setFormErrors((previous) => {
      const next = { ...previous };
      if (messages[field]) next[field] = messages[field];
      else delete next[field];
      return next;
    });
  };

  const handleAiConfirmAnswer = (field, answer) => {
    updateField(field, answer);
    setPendingAiAnswer('');
    setIsReviewingAiAnswer(false);
    // Limpiar error si existía en ese campo
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });
    announceToScreenReader(`Dato "${answer}" insertado en el campo ${field}.`, 'polite');
    if (aiQuestionIndex < AI_QUESTIONS.length - 1) {
      setAiQuestionIndex(aiQuestionIndex + 1);
    } else {
      setIsAiAssistantComplete(true);
    }
  };

  // ============================================================
  // RF-19 & RF-25: Validación con pictogramas, señal sonora, salto de foco y anuncio ARIA
  // ============================================================
  const validateForm = () => {
    const errs = {};

    if (!formData.cedula || !/^\d{10}$/.test(formData.cedula.trim())) {
      errs.cedula = {
        fieldLabel: 'Cédula de Identidad',
        pictogram: '🪪',
        message: 'La cédula debe tener exactamente 10 números.',
        howToFix: 'Escribe los 10 dígitos de tu cédula sin espacios ni guiones (ejemplo: 1723456789).'
      };
    }

    if (!formData.nombres || formData.nombres.trim().length < 3) {
      errs.nombres = {
        fieldLabel: 'Nombres y Apellidos Completos',
        pictogram: '👤',
        message: 'Falta escribir tus nombres y apellidos.',
        howToFix: 'Escribe tu nombre y apellido tal como aparecen en tu cédula.'
      };
    }

    if (!formData.carrera || formData.carrera.trim().length < 3) {
      errs.carrera = {
        fieldLabel: 'Carrera Universitaria',
        pictogram: '🎓',
        message: 'Falta indicar la carrera que estudias.',
        howToFix: 'Escribe el nombre de tu carrera (ejemplo: Ingeniería en Software o Derecho).'
      };
    }

    setFormErrors(errs);
    const errorKeys = Object.keys(errs);

    if (errorKeys.length > 0) {
      const firstKey = errorKeys[0];
      const firstErr = errs[firstKey];

      // RF-19: Señal sonora opcional de error
      playSoundAlert('error');

      // RF-25: Mover el foco del teclado automáticamente al primer campo con error
      setTimeout(() => {
        const target = fieldRefs[firstKey]?.current;
        if (target) {
          target.focus();
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 60);

      // RF-25: Anunciar al lector de pantalla qué dato falta o es incorrecto
      const liveMsg = `Se encontraron ${errorKeys.length} ${errorKeys.length === 1 ? 'error' : 'errores'}. Foco movido al campo ${firstErr.fieldLabel}: ${firstErr.message} ${firstErr.howToFix}`;
      setFocusAnnouncementText(liveMsg);
      announceToScreenReader(liveMsg, 'assertive');
      return false;
    }

    setFocusAnnouncementText('');
    return true;
  };

  const handleNextStepFromForm = () => {
    if (validateForm()) {
      playSoundAlert('success');
      setFase(4);
      announceToScreenReader('Formulario validado sin errores. Pasando al resumen final.', 'polite');
    }
  };

  const handleFocusField = (fieldName) => {
    const target = fieldRefs[fieldName]?.current;
    if (target) {
      target.focus();
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const err = formErrors[fieldName];
      if (err) {
        announceToScreenReader(`Foco en ${err.fieldLabel}: ${err.message}`, 'assertive');
      }
    }
  };

  // ============================================================
  // RF-20: Envío y Pantalla de Éxito con pictograma, mensaje claro y audio opcional
  // ============================================================
  const handleFinalSubmit = () => {
    if (!confirmedSubmission || isSubmitting) return;
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      const codigo = `TC-${Math.floor(100000 + Math.random() * 900000)}`;
      setComprobanteCodigo(codigo);
      setPdfDownloadedName('');
      setFase(5);
      try { localStorage.setItem(progressStorageKey, JSON.stringify({ completed: true })); } catch { /* Continúa la simulación sin persistencia local. */ }
      playSoundAlert('success');
      announceToScreenReader(
        `Simulación completada. El código de demostración es ${codigo}. No se envió el trámite a una institución.`,
        'polite'
      );
      // Respeta RF-24: solo habla automáticamente si no está silenciado el asistente
      speakText(`Simulación completada. Tu código de demostración es ${codigo}. No se envió el trámite a una institución.`);
    }, 800);
  };

  // ============================================================
  // RF-26: Generación y descarga real de PDF etiquetado accesible por teclado
  // ============================================================
  const handleDownloadPdf = () => {
    const fileName = downloadAccessibleCertificatePdf({
      tramite,
      comprobanteCodigo,
      formData,
      activeUser
    });
    setPdfDownloadedName(fileName);
    playSoundAlert('success');
    announceToScreenReader(
      `Certificado PDF accesible descargado correctamente con el nombre ${fileName}. El documento contiene texto seleccionable y estructura lógica para lectores de pantalla.`,
      'polite'
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. Barra de Navegación del Trámite */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToCatalog}
          className="touch-target-min px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border-2 border-slate-300 font-bold text-xs text-slate-800 flex items-center gap-2 shadow-xs transition-all"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Volver al Catálogo</span>
        </button>

        <div
          className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200 text-xs font-black text-blue-900"
          role="status"
          aria-live="polite"
        >
          <Clock className="w-4 h-4 text-blue-700" aria-hidden="true" />
          <span>
            Fase {fase} de 5:{' '}
            {fase === 1
              ? 'Requisitos'
              : fase === 2
              ? 'Documentos'
              : fase === 3
              ? 'Formulario y Asistente'
              : fase === 4
              ? 'Resumen'
              : 'Resultado de simulación'}
          </span>
          <span className="font-semibold text-blue-800">Pendiente: {fase === 1 ? 'leer requisitos' : fase === 2 ? 'adjuntar documento' : fase === 3 ? 'completar datos' : fase === 4 ? 'revisar y confirmar' : 'ninguno'}.</span>
          <span className="font-semibold text-blue-800">Siguiente: {fase === 1 ? 'cargar documento' : fase === 2 ? 'completar formulario' : fase === 3 ? 'revisar resumen' : fase === 4 ? 'ver resultado' : 'volver al catálogo'}.</span>
        </div>
      </div>

      {progressRestored && <p role="status" aria-live="polite" className="rounded-xl border-2 border-emerald-300 bg-emerald-50 p-3 text-sm font-semibold text-emerald-950">Borrador recuperado: retomaste el paso {fase} de 5. El avance se guarda automáticamente en este navegador.</p>}

      {/* 2. Encabezado del Trámite */}
      <div className="bg-white p-6 rounded-3xl border-2 border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-blue-100 text-blue-900 border border-blue-200">
              {tramite.codigo}
            </span>
            <span className="text-xs text-slate-700 font-semibold">{tramite.institucion}</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">{tramite.titulo}</h1>
        </div>

        <button
          type="button"
          onClick={() => {
            if (isSpeaking) stopSpeech();
            else speakText(`${tramite.titulo}. ${tramite.audioGuia}`, { force: true });
          }}
          className={`touch-target-min px-4 py-2 rounded-xl border-2 text-xs font-bold flex items-center gap-2 transition-all ${
            isSpeaking ? 'bg-amber-400 text-black border-black ring-2 ring-black' : 'bg-slate-100 text-slate-800 border-slate-300'
          }`}
        >
          {isSpeaking ? <VolumeX className="w-4 h-4" aria-hidden="true" /> : <Volume2 className="w-4 h-4 text-blue-700" aria-hidden="true" />}
          <span>{isSpeaking ? 'Detener voz' : 'Escuchar instrucciones'}</span>
        </button>
      </div>

      {/* ============================================================
          FASE 1: REQUISITOS EN LENGUAJE CLARO
          ============================================================ */}
      {fase === 1 && (
        <section aria-labelledby="fase1-heading" className="bg-white rounded-3xl border-2 border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
          <h2 id="fase1-heading" className="text-xl font-black text-slate-900">
            Paso 1: Requisitos del Trámite en Lenguaje Claro
          </h2>

          <div className="bg-blue-50/70 p-5 rounded-2xl border-2 border-blue-200 space-y-3">
            <h3 className="text-sm font-black text-blue-950 uppercase tracking-wider">
              ¿Qué necesitas para este trámite?
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-800 font-medium">
              {tramite.requisitos.map((req, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>

          <details className="rounded-2xl border-2 border-slate-200 p-4">
            <summary className="cursor-pointer font-bold text-slate-900">Glosario de términos del trámite</summary>
            <dl className="mt-3 space-y-3 text-sm text-slate-800">
              {GLOSARIO_BUROCRATICO.map((item) => <div key={item.termino}><dt className="font-black">{item.termino}</dt><dd>{item.significadoClaro}</dd><dd className="text-slate-600">Ejemplo: {item.ejemplo}</dd></div>)}
            </dl>
          </details>

          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-xs font-medium text-amber-950 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold">Aviso de demostración:</p>
              <p>Esta demostración no se conecta con una institución. La identidad, el correo y los requisitos externos no se verifican en línea.</p>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setFase(2)}
              className="touch-target-min px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm flex items-center gap-2 shadow-md focus:ring-4 focus:ring-amber-400"
            >
              <span>Continuar: Cargar Documento</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* ============================================================
          FASE 2: CARGA DE DOCUMENTOS OPERABLE SOLO POR TECLADO (RF-23)
          ============================================================ */}
      {fase === 2 && (
        <section aria-labelledby="fase2-heading" className="bg-white rounded-3xl border-2 border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900 text-[11px] font-black uppercase">
                <Keyboard className="w-3.5 h-3.5" aria-hidden="true" /> Carga compatible con teclado
              </span>
              <h2 id="fase2-heading" className="text-xl font-black text-slate-900">
                Paso 2: Adjuntar Documento con Extracción Asistida
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 font-medium">
                Pulsa el botón «Examinar archivo» con <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono">Enter</kbd> o <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono">Espacio</kbd>. Tu lector de pantalla anunciará el archivo adjuntado automáticamente.
              </p>
            </div>
          </div>

          {savedAttachmentName && !fileUploaded && <p role="status" className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-950">Borrador restaurado. El archivo «{savedAttachmentName}» no se guarda en el navegador por seguridad; selecciónalo otra vez para continuar.</p>}

          {/* Control real operable 100% por teclado (RF-23 + WCAG 2.5.7 + WCAG 4.1.2) */}
          <div className="p-6 rounded-2xl border-2 border-dashed border-blue-400 bg-blue-50/50 text-center space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              id="file-upload"
              accept=".pdf,image/png,image/jpeg"
              onChange={handleFileUpload}
              tabIndex={-1}
              aria-hidden="true"
              className="sr-only"
            />

            <div className="w-16 h-16 rounded-2xl bg-blue-100 text-blue-800 flex items-center justify-center mx-auto border border-blue-300" aria-hidden="true">
              <Upload className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <button
                ref={uploadButtonRef}
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Examinar y adjuntar documento de identidad desde mi equipo (PDF, JPG o PNG, máximo 5 megabytes)"
                aria-describedby="file-upload-instructions"
                className="touch-target-min inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm shadow-md focus:ring-4 focus:ring-amber-400"
              >
                <Upload className="w-5 h-5" aria-hidden="true" />
                <span>Examinar archivo desde mi equipo</span>
              </button>

              <p id="file-upload-instructions" className="text-xs text-slate-700 font-semibold block">
                Formatos permitidos: PDF, JPG o PNG (máximo 5 MB). Selecciona el archivo directamente con tu teclado o ratón.
              </p>
            </div>

            {/* Botón operable por teclado para demostración con archivo guardado */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() =>
                  processSelectedFile({
                    name: `${activeUser.nombres.split(' ')[0]}_Cedula_Identidad.pdf`,
                    size: 148 * 1024,
                    type: 'application/pdf'
                  })
                }
                className="touch-target-min px-4 py-2 rounded-xl bg-white hover:bg-blue-100 border-2 border-blue-300 text-xs font-black text-blue-900"
              >
                Usar documento guardado en mi perfil: "{activeUser.nombres.split(' ')[0]}_Cedula_Identidad.pdf"
              </button>
            </div>
          </div>

          {fileError && (
            <div role="alert" className="p-4 rounded-xl bg-rose-50 border-2 border-rose-500 text-rose-950 font-bold text-xs flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-700 shrink-0" aria-hidden="true" />
              <span>{fileError}</span>
            </div>
          )}

          {/* Región ARIA en vivo que anuncia el archivo adjuntado al lector de pantalla (RF-23) */}
          <div role="status" aria-live="polite" aria-atomic="true" className="space-y-3">
            {fileUploaded && (
              <div className="p-4 rounded-2xl bg-slate-50 border-2 border-blue-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center shrink-0" aria-hidden="true">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-black uppercase text-blue-900">Archivo adjuntado</p>
                    <p className="text-sm font-black text-slate-900">{fileUploaded.name}</p>
                    <p className="text-xs text-slate-700 font-medium">Tamaño: {fileUploaded.sizeKB} KB · Listo para procesar</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRemoveFile}
                  aria-label={`Quitar archivo adjuntado ${fileUploaded.name}`}
                  className="touch-target-min px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 border-2 border-rose-300 text-rose-800 font-bold text-xs flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Quitar archivo</span>
                </button>
              </div>
            )}

            {isExtracting && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex items-center gap-3">
                <RefreshCw className="w-5 h-5 text-amber-700 animate-spin" aria-hidden="true" />
                <span className="text-xs font-bold text-amber-950">
                  Extrayendo datos de la cédula mediante OCR asistido...
                </span>
              </div>
            )}

            {extractionCompleted && (
              <div className="p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-400 space-y-3">
                <div className="flex items-center gap-2 text-emerald-950 font-black text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                  <span>¡Datos extraídos con éxito! Ya los cargamos en tu formulario.</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-white p-3 rounded-xl border border-emerald-200">
                  <p><strong>Cédula extraída:</strong> {formData.cedula}</p>
                  <p><strong>Titular detectado:</strong> {formData.nombres}</p>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-between items-center pt-2">
            <button
              type="button"
              onClick={() => setFase(1)}
              className="touch-target-min px-4 py-2.5 rounded-xl border-2 border-slate-300 font-bold text-xs text-slate-800"
            >
              Volver
            </button>

            <button
              type="button"
              onClick={() => setFase(3)}
              className="touch-target-min px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm flex items-center gap-2 shadow-md focus:ring-4 focus:ring-amber-400"
            >
              <span>Continuar al Formulario</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* ============================================================
          FASE 3: FORMULARIO + VALIDACIÓN COGNITIVA/FOCO (RF-19, RF-25) + IA SILENCIOSA (RF-24)
          ============================================================ */}
      {fase === 3 && (
        <section aria-labelledby="fase3-heading" className="space-y-6">
          {/* Banner de errores con pictogramas, cómo corregir y señal sonora (RF-19) */}
          <ErrorSummaryBanner
            errors={formErrors}
            onFocusField={handleFocusField}
            autoFocusBanner={false}
          />



          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Formulario Principal (2 Columnas) */}
            <div className="lg:col-span-2 bg-white rounded-3xl border-2 border-slate-200 p-6 sm:p-8 space-y-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="fase3-heading" className="text-xl font-black text-slate-900">
                  Paso 3: Verificación y Completado de Campos
                </h2>

              </div>

              <div className="space-y-4">
                {/* Campo Cédula */}
                <div className="space-y-1.5">
                  <label htmlFor="input-flow-cedula" className="block text-xs font-black text-slate-800 uppercase tracking-wider">
                    Cédula de Identidad <span className="text-rose-600">* (obligatorio)</span>
                  </label>
                  <input
                    ref={fieldRefs.cedula}
                    id="input-flow-cedula"
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    aria-required="true"
                    aria-invalid={Boolean(formErrors.cedula)}
                    aria-describedby={formErrors.cedula ? 'err-flow-cedula' : 'help-flow-cedula'}
                    value={formData.cedula}
                    onChange={(e) => updateField('cedula', e.target.value.replace(/\D/g, '').slice(0, 10))}
                    className={`touch-target-min w-full px-4 py-2.5 rounded-xl border-2 font-bold text-base focus:ring-4 ${
                      formErrors.cedula
                        ? 'border-rose-600 bg-rose-50/40 focus:border-rose-700 focus:ring-rose-200'
                        : 'border-slate-300 focus:border-blue-700 focus:ring-blue-200'
                    }`}
                    placeholder="1723456789"
                  />
                  <p id="help-flow-cedula" className="text-xs text-slate-600">
                    Ejemplo: 1723456789 (10 números sin guiones).
                  </p>
                  {formErrors.cedula && (
                    <div id="err-flow-cedula" role="alert" className="p-3 rounded-xl bg-rose-50 border-2 border-rose-400 text-rose-950 text-xs space-y-1">
                      <p className="font-black flex items-center gap-1.5">
                        <span aria-hidden="true">{formErrors.cedula.pictogram}</span>
                        <span>{formErrors.cedula.message}</span>
                      </p>
                      <p className="font-medium text-rose-900">
                        <strong>Cómo corregirlo:</strong> {formErrors.cedula.howToFix}
                      </p>
                    </div>
                  )}
                </div>

                {/* Campo Nombres */}
                <div className="space-y-1.5">
                  <label htmlFor="input-flow-nombres" className="block text-xs font-black text-slate-800 uppercase tracking-wider">
                    Nombres y Apellidos Completos <span className="text-rose-600">* (obligatorio)</span>
                  </label>
                  <input
                    ref={fieldRefs.nombres}
                    id="input-flow-nombres"
                    type="text"
                    aria-required="true"
                    aria-invalid={Boolean(formErrors.nombres)}
                    aria-describedby={formErrors.nombres ? 'err-flow-nombres' : undefined}
                    value={formData.nombres}
                    onChange={(e) => updateField('nombres', e.target.value)}
                    className={`touch-target-min w-full px-4 py-2.5 rounded-xl border-2 font-bold text-base focus:ring-4 ${
                      formErrors.nombres
                        ? 'border-rose-600 bg-rose-50/40 focus:border-rose-700 focus:ring-rose-200'
                        : 'border-slate-300 focus:border-blue-700 focus:ring-blue-200'
                    }`}
                    placeholder="Ej. Sofía Valentina Mendoza Carrera"
                  />
                  {formErrors.nombres && (
                    <div id="err-flow-nombres" role="alert" className="p-3 rounded-xl bg-rose-50 border-2 border-rose-400 text-rose-950 text-xs space-y-1">
                      <p className="font-black flex items-center gap-1.5">
                        <span aria-hidden="true">{formErrors.nombres.pictogram}</span>
                        <span>{formErrors.nombres.message}</span>
                      </p>
                      <p className="font-medium text-rose-900">
                        <strong>Cómo corregirlo:</strong> {formErrors.nombres.howToFix}
                      </p>
                    </div>
                  )}
                </div>

                {/* Campo Carrera */}
                <div className="space-y-1.5">
                  <label htmlFor="input-flow-carrera" className="block text-xs font-black text-slate-800 uppercase tracking-wider">
                    Carrera Universitaria <span className="text-rose-600">* (obligatorio)</span>
                  </label>
                  <input
                    ref={fieldRefs.carrera}
                    id="input-flow-carrera"
                    type="text"
                    aria-required="true"
                    aria-invalid={Boolean(formErrors.carrera)}
                    aria-describedby={formErrors.carrera ? 'err-flow-carrera' : undefined}
                    value={formData.carrera}
                    onChange={(e) => updateField('carrera', e.target.value)}
                    className={`touch-target-min w-full px-4 py-2.5 rounded-xl border-2 font-bold text-sm focus:ring-4 ${
                      formErrors.carrera
                        ? 'border-rose-600 bg-rose-50/40 focus:border-rose-700 focus:ring-rose-200'
                        : 'border-slate-300 focus:border-blue-700 focus:ring-blue-200'
                    }`}
                  />
                  {formErrors.carrera && (
                    <div id="err-flow-carrera" role="alert" className="p-3 rounded-xl bg-rose-50 border-2 border-rose-400 text-rose-950 text-xs space-y-1">
                      <p className="font-black flex items-center gap-1.5">
                        <span aria-hidden="true">{formErrors.carrera.pictogram}</span>
                        <span>{formErrors.carrera.message}</span>
                      </p>
                      <p className="font-medium text-rose-900">
                        <strong>Cómo corregirlo:</strong> {formErrors.carrera.howToFix}
                      </p>
                    </div>
                  )}
                </div>

                {/* Campo Semestre */}
                <div className="space-y-1.5">
                  <label htmlFor="input-flow-semestre" className="block text-xs font-black text-slate-800 uppercase tracking-wider">
                    Nivel o Semestre Cursado
                  </label>
                  <select
                    ref={fieldRefs.semestre}
                    id="input-flow-semestre"
                    value={formData.semestre}
                    onChange={(e) => updateField('semestre', e.target.value)}
                    className="touch-target-min w-full px-4 py-2.5 rounded-xl border-2 border-slate-300 focus:border-blue-700 font-bold text-sm bg-white"
                  >
                    <option value="1er Semestre">1er Semestre</option>
                    <option value="2do Semestre">2do Semestre</option>
                    <option value="3er Semestre">3er Semestre</option>
                    <option value="4to Semestre">4to Semestre</option>
                    <option value="5to Semestre">5to Semestre</option>
                    <option value="6to Semestre">6to Semestre</option>
                    <option value="7mo Semestre">7mo Semestre</option>
                    <option value="8vo Semestre">8vo Semestre</option>
                  </select>
                </div>

                {/* Campo Motivo */}
                <div className="space-y-1.5">
                  <label htmlFor="input-flow-motivo" className="block text-xs font-black text-slate-800 uppercase tracking-wider">
                    Motivo o Finalidad del Trámite
                  </label>
                  <select
                    ref={fieldRefs.motivo}
                    id="input-flow-motivo"
                    value={formData.motivo}
                    onChange={(e) => updateField('motivo', e.target.value)}
                    className="touch-target-min w-full px-4 py-2.5 rounded-xl border-2 border-slate-300 focus:border-blue-700 font-bold text-sm bg-white"
                  >
                    <option value="Trámite de Beca o Descuento">Trámite de Beca o Descuento</option>
                    <option value="Pasantías o Prácticas Preprofesionales">Pasantías o Prácticas Preprofesionales</option>
                    <option value="Seguro Médico / IESS">Seguro Médico / IESS</option>
                    <option value="Uso Personal o Familiar">Uso Personal o Familiar</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setFase(2)}
                  className="touch-target-min px-4 py-2.5 rounded-xl border-2 border-slate-300 font-bold text-xs text-slate-800"
                >
                  Volver a documentos
                </button>

                <button
                  type="button"
                  onClick={handleNextStepFromForm}
                  className="touch-target-min px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm flex items-center gap-2 shadow-md focus:ring-4 focus:ring-amber-400"
                >
                  <span>Validar y Revisar Resumen</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Asistente Conversacional IA + Dictado sin Voz Superpuesta (RF-24) */}
            <aside
              aria-label="Guía conversacional de demostración con dictado por voz"
              className="bg-gradient-to-b from-blue-900 to-indigo-950 text-white rounded-3xl p-6 border-2 border-blue-950 flex flex-col justify-between space-y-4 shadow-md"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-2.5 border-b border-blue-800 pb-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-400 text-black flex items-center justify-center font-black">
                    <Bot className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-black text-base text-white leading-tight">
                      Asistente TrámiteClaro
                    </h3>
                    <span className="text-[11px] text-amber-300 font-semibold">
                      Guía paso a paso y dictado por voz
                    </span>
                  </div>
                </div>

                {/* Control explícito de Modo Lector de Pantalla / Silenciar Voz Propia (RF-24) */}
                <div className="p-3 rounded-2xl bg-blue-950/90 border border-blue-700 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                      {settings.muteAssistantVoice ? (
                        <VolumeX className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Volume2 className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>Modo Lector de Pantalla</span>
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.muteAssistantVoice}
                      onClick={toggleMuteAssistantVoice}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black border ${
                        settings.muteAssistantVoice
                          ? 'bg-emerald-400 text-black border-emerald-200'
                          : 'bg-blue-800 text-white border-blue-500'
                      }`}
                    >
                      {settings.muteAssistantVoice ? 'Voz IA: Silenciada' : 'Voz IA: Activa'}
                    </button>
                  </div>
                  <p className="text-[11px] text-blue-100 leading-snug">
                    {settings.muteAssistantVoice
                      ? 'Activo: la voz del asistente está silenciada para no interferir con tu lector de pantalla. El dictado por voz sigue disponible.'
                      : 'Si usas lector de pantalla, activa este modo para silenciar la voz propia del asistente.'}
                  </p>
                </div>

                <div className="bg-blue-800 p-4 rounded-2xl border border-blue-500 text-xs text-white space-y-2">
                  <p className="font-extrabold text-amber-300 text-xs">
                    {isAiAssistantComplete ? 'Preguntas completadas' : isReviewingAiAnswer ? 'Revisa tu respuesta antes de insertarla' : `Pregunta ${aiQuestionIndex + 1} de ${AI_QUESTIONS.length}:`}
                  </p>
                  <p className="text-sm font-bold text-white">
                    {isAiAssistantComplete ? 'Terminaste la guía. Puedes modificar los campos del formulario.' : isReviewingAiAnswer ? '¿La respuesta está escrita correctamente?' : currentAiQuestion.question}
                  </p>
                  <p className="text-[11px] text-blue-50">Guía de demostración con preguntas predefinidas; no usa IA conectada ni verifica datos externos.</p>
                </div>

                {!isReviewingAiAnswer && !isAiAssistantComplete && <div className="space-y-2">
                  <label htmlFor="ai-voice-input" className="block text-[11px] font-black uppercase tracking-wider text-blue-200">
                    Tu respuesta (escribe o dicta por voz):
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="ai-voice-input"
                      type="text"
                      value={userSpeechInput}
                      onChange={(e) => setUserSpeechInput(e.target.value)}
                      placeholder="Escribe o pulsa el micrófono..."
                      className="touch-target-min flex-1 min-w-0 px-3 py-2 rounded-xl bg-blue-950/80 border border-blue-600 text-xs font-bold text-white placeholder-blue-300"
                    />
                    <button
                      type="button"
                      onClick={handleToggleVoiceDictation}
                      aria-pressed={isListening}
                      aria-label={isListening ? 'Detener dictado por voz' : 'Iniciar dictado por voz'}
                      className={`touch-target-min px-3 rounded-xl border-2 font-black text-xs flex items-center gap-1 ${
                        isListening
                          ? 'bg-amber-400 text-black border-white animate-pulse'
                          : 'bg-blue-800 hover:bg-blue-700 text-white border-blue-500'
                      }`}
                      title="Dictar respuesta por voz"
                    >
                      {isListening ? <MicOff className="w-4 h-4" aria-hidden="true" /> : <Mic className="w-4 h-4" aria-hidden="true" />}
                      <span className="sr-only sm:not-sr-only">{isListening ? 'Parar' : 'Dictar'}</span>
                    </button>
                  </div>

                  {dictationStatus && (
                    <p role="status" aria-live="polite" className="text-[11px] text-amber-200 font-semibold">
                      {dictationStatus}
                    </p>
                  )}
                </div>}

                {isReviewingAiAnswer && <div className="space-y-2">
                  <label htmlFor="ai-answer-review" className="block text-[11px] font-black uppercase tracking-wider text-white">Respuesta para «{currentAiQuestion.field}»</label>
                  <input id="ai-answer-review" type="text" value={pendingAiAnswer} onChange={(event) => setPendingAiAnswer(event.target.value)} className="touch-target-min w-full px-3 py-2 rounded-xl bg-blue-950 text-white border border-blue-400" />
                  <div className="flex gap-2">
                    <button type="button" onClick={() => { setIsReviewingAiAnswer(false); setUserSpeechInput(pendingAiAnswer); }} className="touch-target-min flex-1 rounded-xl border border-blue-200 py-2 text-xs font-bold text-white">Corregir respuesta</button>
                    <button type="button" onClick={() => handleAiConfirmAnswer(currentAiQuestion.field, pendingAiAnswer.trim())} disabled={!pendingAiAnswer.trim()} className="touch-target-min flex-1 rounded-xl bg-amber-400 py-2 text-xs font-black text-black disabled:opacity-60">Insertar respuesta</button>
                  </div>
                </div>}

                <button
                  type="button"
                  onClick={() => {
                    if (userSpeechInput.trim()) {
                      setPendingAiAnswer(userSpeechInput.trim());
                      setIsReviewingAiAnswer(true);
                    }
                  }}
                  disabled={isReviewingAiAnswer || isAiAssistantComplete || !userSpeechInput.trim()}
                  className="touch-target-min w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs transition-all shadow-xs disabled:opacity-50"
                >
                  Revisar respuesta (RF-18)
                </button>
              </div>

              <div className="text-[11px] text-blue-200 border-t border-blue-800 pt-3 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Progreso guardado automáticamente</span>
              </div>
            </aside>
          </div>
        </section>
      )}

      {/* ============================================================
          FASE 4: RESUMEN Y CONFIRMACIÓN EXPLÍCITA
          ============================================================ */}
      {fase === 4 && (
        <section aria-labelledby="fase4-heading" className="bg-white rounded-3xl border-2 border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="space-y-1">
            <h2 id="fase4-heading" className="text-xl font-black text-slate-900">
              Paso 4: Resumen Final y Confirmación de Envío
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 font-medium">
              Por favor revisa que todos los datos sean correctos antes de confirmar el envío.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border-2 border-slate-200 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-xs font-bold text-slate-700 uppercase">Trámite:</span>
                <p className="font-black text-slate-900">{tramite.titulo}</p>
              </div>
              <div>
                <span className="text-xs font-bold text-slate-700 uppercase">Institución:</span>
                <p className="font-black text-slate-900">{tramite.institucion}</p>
              </div>
              <div>
                <span className="text-xs font-bold text-slate-700 uppercase">Cédula del Solicitante:</span>
                <p className="font-black text-slate-900">{formData.cedula}</p>
              </div>
              <div>
                <span className="text-xs font-bold text-slate-700 uppercase">Nombres Completos:</span>
                <p className="font-black text-slate-900">{formData.nombres}</p>
              </div>
              <div>
                <span className="text-xs font-bold text-slate-700 uppercase">Carrera y Semestre:</span>
                <p className="font-black text-slate-900">{formData.carrera} ({formData.semestre})</p>
              </div>
              <div>
                <span className="text-xs font-bold text-slate-700 uppercase">Motivo:</span>
                <p className="font-black text-slate-900">{formData.motivo}</p>
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs font-bold text-slate-700 uppercase">Documento adjunto:</span>
                <p className="font-black text-slate-900">{fileUploaded?.name || savedAttachmentName || 'No hay documento registrado'}</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => setFase(3)} className="touch-target-min rounded-xl border-2 border-blue-700 px-4 py-2 font-bold text-sm text-blue-900">Editar datos del formulario</button>
            <button type="button" onClick={() => setFase(2)} className="touch-target-min rounded-xl border-2 border-blue-700 px-4 py-2 font-bold text-sm text-blue-900">Revisar o cambiar documento</button>
          </div>

          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 flex items-start gap-3">
            <input
              type="checkbox"
              id="confirm-send"
              required
              checked={confirmedSubmission}
              onChange={(event) => setConfirmedSubmission(event.target.checked)}
              className="mt-1 w-5 h-5 rounded border-2 border-blue-600 text-blue-700"
            />
            <label htmlFor="confirm-send" className="text-xs sm:text-sm font-bold text-blue-950 cursor-pointer select-none">
              Confirmo que revisé los datos y deseo continuar con la simulación.
            </label>
          </div>

          <div className="flex justify-between items-center pt-2">
            <button
              type="button"
              onClick={() => setFase(2)}
              className="touch-target-min px-4 py-2.5 rounded-xl border-2 border-slate-300 font-bold text-xs text-slate-800"
            >
              Volver a documentos
            </button>

            <button
              type="button"
              onClick={handleFinalSubmit}
              disabled={isSubmitting || !confirmedSubmission}
              className="touch-target-min px-7 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-base flex items-center gap-2 shadow-md focus:ring-4 focus:ring-amber-400 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" aria-hidden="true" />
                  <span>Preparando demostración...</span>
                </>
              ) : (
                <>
                  <span>Confirmar simulación</span>
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </section>
      )}

      {/* ============================================================
          FASE 5: PANTALLA DE ÉXITO COGNITIVA (RF-20) Y PDF ACCESIBLE (RF-26)
          ============================================================ */}
      {fase === 5 && (
        <section
          aria-labelledby="fase5-heading"
          className="bg-white rounded-3xl border-4 border-emerald-500 p-6 sm:p-10 space-y-7 text-center shadow-md"
        >
          {/* Pictograma inequívoco de éxito (RF-20) */}
          <div className="flex flex-col items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-950 border border-emerald-300 text-xs font-black uppercase">
              <Check className="w-4 h-4" aria-hidden="true" /> Trámite finalizado con éxito
            </span>
            <div
              className="w-24 h-24 rounded-full bg-emerald-100 border-4 border-emerald-600 text-emerald-700 flex items-center justify-center shadow-sm"
              aria-hidden="true"
            >
              <CheckCircle2 className="w-14 h-14" />
            </div>
          </div>

          {/* Mensaje en lenguaje claro y sencillo (RF-20) */}
          <div className="space-y-2 max-w-xl mx-auto">
            <h2 id="fase5-heading" className="text-2xl sm:text-3xl font-black text-slate-950">
              Simulación completada
            </h2>
            <p className="text-sm sm:text-base text-slate-700 font-semibold leading-relaxed">
              Se generó un resultado de demostración. No se envió una solicitud a la institución ni se emitió un certificado oficial. Puedes descargar un PDF de ejemplo.
            </p>
          </div>

          {/* 3 pictogramas visuales de confirmación paso a paso (RF-20) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto text-left" aria-label="Confirmación visual del proceso">
            <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-300 flex items-center gap-3">
              <span className="text-2xl" aria-hidden="true">✅</span>
              <div>
                <p className="text-xs font-black text-emerald-950">1. Enviado</p>
                <p className="text-xs text-emerald-900">El flujo de ejemplo terminó.</p>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-blue-50 border-2 border-blue-300 flex items-center gap-3">
              <span className="text-2xl" aria-hidden="true">📄</span>
              <div>
                <p className="text-xs font-black text-blue-950">2. PDF Etiquetado</p>
                <p className="text-xs text-blue-900">Documento listo para lectura asistida.</p>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 flex items-center gap-3">
              <span className="text-2xl" aria-hidden="true">🔖</span>
              <div>
                <p className="text-xs font-black text-amber-950">3. Código de demostración</p>
                <p className="text-xs font-mono font-black text-amber-950">{comprobanteCodigo}</p>
              </div>
            </div>
          </div>

          {/* Controles de audio opcional (RF-20) */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (isSpeaking) stopSpeech();
                else {
                  speakText(
                    `La simulación del trámite ${tramite.titulo} terminó. Tu código de demostración es ${comprobanteCodigo}.`,
                    { force: true }
                  );
                }
              }}
              className={`touch-target-min px-4 py-2.5 rounded-xl border-2 font-black text-xs flex items-center gap-2 ${
                isSpeaking
                  ? 'bg-amber-400 text-black border-black'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-300'
              }`}
            >
              {isSpeaking ? <VolumeX className="w-4 h-4" aria-hidden="true" /> : <Volume2 className="w-4 h-4 text-blue-800" aria-hidden="true" />}
              <span>{isSpeaking ? 'Detener audio de confirmación' : 'Escuchar confirmación en audio (opcional)'}</span>
            </button>

            <button
              type="button"
              onClick={toggleSoundAlerts}
              aria-pressed={settings.soundAlerts}
              className="touch-target-min px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 border-2 border-slate-300 font-bold text-xs flex items-center gap-2"
            >
              {settings.soundAlerts ? <Bell className="w-4 h-4 text-emerald-700" aria-hidden="true" /> : <BellOff className="w-4 h-4 text-slate-600" aria-hidden="true" />}
              <span>Señal sonora: {settings.soundAlerts ? 'Activa' : 'Silenciada'}</span>
            </button>
          </div>

          {/* Ficha de metadatos del certificado PDF accesible (RF-26) */}
          <div className="p-5 rounded-2xl bg-slate-50 border-2 border-slate-300 max-w-lg mx-auto text-left space-y-2 text-xs">
            <p><strong>Código de demostración:</strong> <span className="font-mono text-sm font-black text-blue-900">{comprobanteCodigo}</span></p>
            <p><strong>Titular:</strong> {formData.nombres}</p>
            <p><strong>Cédula:</strong> {formData.cedula}</p>
            <p><strong>Documento emitido:</strong> {tramite.titulo}</p>
            <p><strong>Formato del archivo:</strong> Documento PDF accesible con texto seleccionable (.pdf)</p>
          </div>

          {pdfDownloadedName && (
            <div role="status" aria-live="polite" className="max-w-lg mx-auto p-3.5 rounded-2xl bg-emerald-50 border-2 border-emerald-400 text-emerald-950 text-xs font-bold flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>Descargado: {pdfDownloadedName}</span>
            </div>
          )}

          {/* Acciones operables 100% por teclado (RF-26) */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              ref={downloadPdfButtonRef}
              type="button"
              onClick={handleDownloadPdf}
              aria-label={`Descargar resumen de demostración de ${tramite.titulo} en formato PDF accesible`}
              className="touch-target-min w-full sm:w-auto px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md focus:ring-4 focus:ring-amber-400"
            >
              <Download className="w-5 h-5" aria-hidden="true" />
              <span>Descargar PDF de demostración</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="touch-target-min w-full sm:w-auto px-5 py-3.5 rounded-xl bg-white hover:bg-slate-100 border-2 border-slate-300 text-slate-900 font-bold text-sm flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Imprimir comprobante</span>
            </button>

            <button
              type="button"
              onClick={onBackToCatalog}
              className="touch-target-min w-full sm:w-auto px-6 py-3.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-900 font-bold text-sm"
            >
              Volver al Catálogo
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
