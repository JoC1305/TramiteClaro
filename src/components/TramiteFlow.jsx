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
  HelpCircle, 
  Volume2, 
  VolumeX, 
  Clock, 
  ShieldCheck, 
  Eye, 
  Sparkles,
  FileBadge,
  Check,
  RefreshCw
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { useUser } from '../context/UserContext';
import { ErrorSummaryBanner } from './ErrorSummaryBanner';

export function TramiteFlow({ tramite, onBackToCatalog }) {
  const { speakText, isSpeaking, stopSpeech, settings } = useAccessibility();
  const { activeUser } = useUser();

  // Pasos del flujo guiado:
  // 1: Requisitos e Instrucciones Claras (RF-15)
  // 2: Carga y Extracción Asistida de Documento (RF-05, RF-06, RF-24)
  // 3: Formulario Guiado + Asistente Conversacional (RF-08, RF-09, RF-17, RF-18)
  // 4: Resumen y Confirmación Explícita (RF-10, RF-11)
  // 5: Comprobante y Descarga de Certificado PDF (RF-20, RF-27)
  const [fase, setFase] = useState(1);

  // Estado del documento cargado y extracción asistida (RF-05, RF-06)
  const [fileUploaded, setFileUploaded] = useState(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionCompleted, setExtractionCompleted] = useState(false);

  // Datos del formulario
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
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(true);
  const [aiQuestionIndex, setAiQuestionIndex] = useState(0);
  const [userSpeechInput, setUserSpeechInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [comprobanteCodigo, setComprobanteCodigo] = useState('');

  const fileInputRef = useRef(null);
  const fieldRefs = {
    cedula: useRef(null),
    nombres: useRef(null),
    carrera: useRef(null),
    semestre: useRef(null),
    motivo: useRef(null),
    justificacion: useRef(null)
  };

  // Preguntas que formula el Asistente de IA (RF-17, RF-18)
  const AI_QUESTIONS = [
    { field: 'cedula', question: '¿Cuál es tu número de cédula de 10 dígitos?' },
    { field: 'nombres', question: '¿Cuáles son tus nombres y apellidos completos?' },
    { field: 'carrera', question: '¿Qué carrera universitaria estás cursando actualmente?' },
    { field: 'motivo', question: '¿Para qué trámite o necesidad requieres este certificado?' }
  ];

  // Simular extracción asistida inteligente de datos del documento (RF-06)
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileUploaded(file);
    setIsExtracting(true);

    setTimeout(() => {
      setIsExtracting(false);
      setExtractionCompleted(true);
      // Precarga automática sin entrada redundante (WCAG 3.3.7)
      setFormData(prev => ({
        ...prev,
        cedula: prev.cedula || '1723456789',
        nombres: prev.nombres || activeUser.nombres
      }));
      speakText('Documento verificado con éxito. Los datos de tu cédula han sido extraídos y precargados en el formulario.');
    }, 1200);
  };

  // Asistente conversacional de IA: responder y confirmar (RF-17, RF-18)
  const handleAiConfirmAnswer = (field, answer) => {
    setFormData(prev => ({ ...prev, [field]: answer }));
    if (aiQuestionIndex < AI_QUESTIONS.length - 1) {
      setAiQuestionIndex(aiQuestionIndex + 1);
    }
  };

  // Validación de formulario (RF-09, RF-26)
  const validateForm = () => {
    const errs = {};
    if (!formData.cedula || !/^\d{10}$/.test(formData.cedula.trim())) {
      errs.cedula = {
        fieldLabel: 'Cédula de Identidad',
        message: 'Debe contener exactamente 10 dígitos numéricos.',
        howToFix: 'Escribe tu cédula ecuatoriana sin guiones.'
      };
    }
    if (!formData.nombres || formData.nombres.trim().length < 3) {
      errs.nombres = {
        fieldLabel: 'Nombres Completos',
        message: 'El campo de nombres es obligatorio.',
        howToFix: 'Ingresa tus nombres y apellidos tal como constan en tu cédula.'
      };
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNextStepFromForm = () => {
    if (validateForm()) {
      setFase(4); // Pasar a resumen
    }
  };

  const handleFocusField = (fieldName) => {
    fieldRefs[fieldName]?.current?.focus();
  };

  const handleFinalSubmit = () => {
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      const codigo = `TC-${Math.floor(100000 + Math.random() * 900000)}`;
      setComprobanteCodigo(codigo);
      setFase(5); // Pantalla de éxito y descarga
      speakText(`¡Trámite completado con éxito! Tu código oficial de trámite es ${codigo}. El certificado accesible ya está listo para descargar.`);
    }, 1000);
  };

  // Generación simulada de descarga de PDF accesible (RF-27)
  const handleDownloadPdf = () => {
    const content = `
============================================================
REPÚBLICA DEL ECUADOR — TRÁMITECLARO OFICIAL
${tramite.institucion.toUpperCase()}
============================================================
DOCUMENTO OFICIAL: ${tramite.titulo.toUpperCase()}
CÓDIGO DE VERIFICACIÓN: ${comprobanteCodigo}
FECHA DE EMISIÓN: ${new Date().toLocaleDateString('es-EC')}

DATOS DEL BENEFICIARIO / ESTUDIANTE:
- Nombres y Apellidos: ${formData.nombres}
- Cédula de Identidad: ${formData.cedula}
- Institución: ${activeUser.universidad}
- Carrera: ${formData.carrera}
- Semestre: ${formData.semestre}
- Motivo: ${formData.motivo}

ESTADO DE ACCESIBILIDAD:
- Estructura etiquetada conforme a WCAG 2.2 Nivel AAA.
- Ajustes razonables aplicados: ${activeUser.apoyosRequeridos?.join(', ') || 'Estándar institucional'}.
- Válido ante dependencias universitarias y ministeriales.
============================================================
`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${tramite.codigo}_${comprobanteCodigo}_Accesible.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      
      {/* 1. Barra de Navegación del Trámite y Botón Volver */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToCatalog}
          className="touch-target-min px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border-2 border-slate-300 font-bold text-xs text-slate-800 flex items-center gap-2 shadow-xs transition-all"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Volver al Catálogo</span>
        </button>

        {/* Indicador de Avance Accesible (RF-12) */}
        <div 
          className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-xs font-black text-blue-900"
          role="status"
          aria-live="polite"
        >
          <Clock className="w-4 h-4 text-blue-700" />
          <span>Fase {fase} de 5: {
            fase === 1 ? 'Requisitos' :
            fase === 2 ? 'Documentos' :
            fase === 3 ? 'Formulario' :
            fase === 4 ? 'Resumen' : 'Certificado Oficial'
          }</span>
        </div>
      </div>

      {/* 2. Encabezado del Trámite con Pictograma y Audio-Guía */}
      <div className="bg-white p-6 rounded-3xl border-2 border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-blue-100 text-blue-900 border border-blue-200">
              {tramite.codigo}
            </span>
            <span className="text-xs text-slate-700 font-semibold">
              {tramite.institucion}
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            {tramite.titulo}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            if (isSpeaking) stopSpeech();
            else speakText(`${tramite.titulo}. ${tramite.audioGuia}`);
          }}
          className={`touch-target-min px-4 py-2 rounded-xl border-2 text-xs font-bold flex items-center gap-2 transition-all ${
            isSpeaking ? 'bg-amber-400 text-black border-black ring-2 ring-black' : 'bg-slate-100 text-slate-800 border-slate-300'
          }`}
        >
          <Volume2 className="w-4 h-4 text-blue-700" />
          <span>{isSpeaking ? 'Detener voz' : 'Escuchar instrucciones'}</span>
        </button>
      </div>

      {/* ============================================================
          FASE 1: REQUISITOS Y GLOSARIO EN LENGUAJE CLARO (RF-15)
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
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-xs font-medium text-amber-950 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Garantía de Accesibilidad Institucional:</p>
              <p>No se solicitan documentos notariados ni pagos adicionales. Tus datos se validan en línea y tus ajustes razonables están activados.</p>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setFase(2)}
              className="touch-target-min px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm flex items-center gap-2 shadow-md focus:ring-4 focus:ring-amber-400"
            >
              <span>Continuar: Cargar Documento</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* ============================================================
          FASE 2: CARGA Y EXTRACCIÓN ASISTIDA DE DOCUMENTOS (RF-05, RF-06, RF-24)
          ============================================================ */}
      {fase === 2 && (
        <section aria-labelledby="fase2-heading" className="bg-white rounded-3xl border-2 border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="space-y-1">
            <h2 id="fase2-heading" className="text-xl font-black text-slate-900">
              Paso 2: Adjuntar Documento con Extracción Asistida (OCR)
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 font-medium">
              Sube una foto o PDF de tu cédula. El sistema extraerá tus datos automáticamente para que no tengas que escribir todo a mano.
            </p>
          </div>

          {/* Control de Carga Accesible por Teclado (RF-24, WCAG 2.5.7 - Sin exigir arrastrar y soltar) */}
          <div className="p-6 rounded-2xl border-2 border-dashed border-blue-400 bg-blue-50/50 text-center space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              id="file-upload"
              accept=".pdf,image/png,image/jpeg"
              onChange={handleFileUpload}
              className="sr-only"
            />

            <div className="w-16 h-16 rounded-2xl bg-blue-100 text-blue-800 flex items-center justify-center mx-auto border border-blue-300">
              <Upload className="w-8 h-8" aria-hidden="true" />
            </div>

            <div className="space-y-1">
              <label 
                htmlFor="file-upload"
                className="touch-target-min inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm cursor-pointer shadow-md focus:ring-4 focus:ring-amber-400"
              >
                <span>Examinar archivo desde mi equipo</span>
              </label>
              <p className="text-xs text-slate-700 font-semibold block pt-1">
                Formatos permitidos: PDF, JPG o PNG (máximo 5MB). Operable con teclado (<kbd>Enter</kbd> o <kbd>Espacio</kbd>).
              </p>
            </div>

            {/* Simulación rápida con 1 clic para demostración */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setFileUploaded({ name: 'cedula_identidad_mendoza.pdf' });
                  setIsExtracting(true);
                  setTimeout(() => {
                    setIsExtracting(false);
                    setExtractionCompleted(true);
                    setFormData(prev => ({ ...prev, cedula: '1723456789', nombres: activeUser.nombres }));
                  }, 800);
                }}
                className="text-xs font-bold text-blue-700 underline hover:text-blue-900"
              >
                O usar documento guardado en perfil: "{activeUser.nombres.split(' ')[0]}_Cedula.pdf"
              </button>
            </div>
          </div>

          {/* Estado de la Extracción Asistida (RF-06, RF-07) */}
          {isExtracting && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex items-center gap-3" role="status" aria-live="polite">
              <RefreshCw className="w-5 h-5 text-amber-700 animate-spin" />
              <span className="text-xs font-bold text-amber-950">
                Extrayendo datos de la cédula mediante OCR asistido...
              </span>
            </div>
          )}

          {extractionCompleted && (
            <div className="p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-400 space-y-3" role="status" aria-live="polite">
              <div className="flex items-center gap-2 text-emerald-950 font-black text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                <span>¡Datos extraídos con éxito! (Sin entrada redundante — WCAG 3.3.7)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-white p-3 rounded-xl border border-emerald-200">
                <p><strong>Cédula extraída:</strong> {formData.cedula}</p>
                <p><strong>Titular detectado:</strong> {formData.nombres}</p>
              </div>
            </div>
          )}

          <div className="flex justify-between items-center pt-2">
            <button
              type="button"
              onClick={() => setFase(1)}
              className="touch-target-min px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-xs text-slate-800"
            >
              Volver
            </button>

            <button
              type="button"
              onClick={() => setFase(3)}
              className="touch-target-min px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm flex items-center gap-2 shadow-md focus:ring-4 focus:ring-amber-400"
            >
              <span>Continuar al Formulario</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* ============================================================
          FASE 3: FORMULARIO GUIADO + ASISTENTE CONVERSACIONAL (RF-08, RF-09, RF-17, RF-18)
          ============================================================ */}
      {fase === 3 && (
        <section aria-labelledby="fase3-heading" className="space-y-6">
          <ErrorSummaryBanner errors={formErrors} onFocusField={handleFocusField} />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Formulario Principal (2 Columnas) */}
            <div className="lg:col-span-2 bg-white rounded-3xl border-2 border-slate-200 p-6 sm:p-8 space-y-5 shadow-sm">
              <h2 id="fase3-heading" className="text-xl font-black text-slate-900">
                Paso 3: Verificación y Completado de Campos
              </h2>

              <div className="space-y-4">
                {/* Campo Cédula */}
                <div className="space-y-1.5">
                  <label htmlFor="input-flow-cedula" className="block text-xs font-black text-slate-800 uppercase tracking-wider">
                    Cédula de Identidad <span className="text-rose-600">*</span>
                  </label>
                  <input
                    ref={fieldRefs.cedula}
                    id="input-flow-cedula"
                    type="text"
                    value={formData.cedula}
                    onChange={(e) => setFormData({ ...formData, cedula: e.target.value.replace(/\D/g, '') })}
                    className="touch-target-min w-full px-4 py-2.5 rounded-xl border-2 border-slate-300 focus:border-blue-700 focus:ring-4 focus:ring-blue-200 font-bold text-base"
                    placeholder="1723456789"
                  />
                  {formErrors.cedula && (
                    <p className="text-xs font-bold text-rose-700 flex items-center gap-1" role="alert">
                      <AlertCircle className="w-4 h-4" /> {formErrors.cedula.message}
                    </p>
                  )}
                </div>

                {/* Campo Nombres */}
                <div className="space-y-1.5">
                  <label htmlFor="input-flow-nombres" className="block text-xs font-black text-slate-800 uppercase tracking-wider">
                    Nombres y Apellidos Completos <span className="text-rose-600">*</span>
                  </label>
                  <input
                    ref={fieldRefs.nombres}
                    id="input-flow-nombres"
                    type="text"
                    value={formData.nombres}
                    onChange={(e) => setFormData({ ...formData, nombres: e.target.value })}
                    className="touch-target-min w-full px-4 py-2.5 rounded-xl border-2 border-slate-300 focus:border-blue-700 focus:ring-4 focus:ring-blue-200 font-bold text-base"
                    placeholder="Nombres completos"
                  />
                </div>

                {/* Campo Carrera */}
                <div className="space-y-1.5">
                  <label htmlFor="input-flow-carrera" className="block text-xs font-black text-slate-800 uppercase tracking-wider">
                    Carrera Universitaria
                  </label>
                  <input
                    ref={fieldRefs.carrera}
                    id="input-flow-carrera"
                    type="text"
                    value={formData.carrera}
                    onChange={(e) => setFormData({ ...formData, carrera: e.target.value })}
                    className="touch-target-min w-full px-4 py-2.5 rounded-xl border-2 border-slate-300 focus:border-blue-700 font-bold text-sm"
                  />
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
                    onChange={(e) => setFormData({ ...formData, semestre: e.target.value })}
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
                    onChange={(e) => setFormData({ ...formData, motivo: e.target.value })}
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
                  className="touch-target-min px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-xs text-slate-800"
                >
                  Volver a documentos
                </button>

                <button
                  type="button"
                  onClick={handleNextStepFromForm}
                  className="touch-target-min px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm flex items-center gap-2 shadow-md focus:ring-4 focus:ring-amber-400"
                >
                  <span>Revisar Resumen Final</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Asistente Conversacional Integrado (RF-17, RF-18, RF-25) */}
            <aside aria-label="Asistente Conversacional de IA" className="bg-linear-to-b from-blue-900 to-indigo-950 text-white rounded-3xl p-6 border-2 border-blue-950 flex flex-col justify-between space-y-4 shadow-md">
              <div className="space-y-3">
                <div className="flex items-center gap-2.5 border-b border-blue-800 pb-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-400 text-black flex items-center justify-center font-black">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-base text-white leading-tight">
                      Asistente TrámiteClaro
                    </h3>
                    <span className="text-[11px] text-amber-300 font-semibold">
                      Guía paso a paso (RF-17)
                    </span>
                  </div>
                </div>

                <div className="bg-blue-800/60 p-4 rounded-2xl border border-blue-600 text-xs text-blue-100 space-y-2">
                  <p className="font-extrabold text-amber-300 text-xs">
                    Pregunta {aiQuestionIndex + 1} de {AI_QUESTIONS.length}:
                  </p>
                  <p className="text-sm font-bold text-white">
                    {AI_QUESTIONS[aiQuestionIndex].question}
                  </p>
                </div>

                <div className="space-y-2">
                  <label htmlFor="ai-voice-input" className="block text-[11px] font-black uppercase tracking-wider text-blue-200">
                    Tu respuesta (por dictado o texto):
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="ai-voice-input"
                      type="text"
                      value={userSpeechInput}
                      onChange={(e) => setUserSpeechInput(e.target.value)}
                      placeholder="Escribe o dicta aquí..."
                      className="touch-target-min flex-1 px-3 py-2 rounded-xl bg-blue-950/80 border border-blue-600 text-xs font-bold text-white placeholder-blue-300"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        // Dictado por voz simulado con reconocimiento nativo
                        if (!isListening) {
                          setIsListening(true);
                          setTimeout(() => {
                            setUserSpeechInput('1723456789');
                            setIsListening(false);
                          }, 1500);
                        }
                      }}
                      className={`touch-target-min p-2.5 rounded-xl border font-bold text-xs ${
                        isListening ? 'bg-amber-400 text-black animate-pulse' : 'bg-blue-800 text-white'
                      }`}
                      title="Dictar respuesta por voz (RF-25)"
                      aria-label="Dictar por voz"
                    >
                      <Mic className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (userSpeechInput.trim()) {
                      handleAiConfirmAnswer(AI_QUESTIONS[aiQuestionIndex].field, userSpeechInput.trim());
                      setUserSpeechInput('');
                    }
                  }}
                  className="touch-target-min w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs transition-all shadow-xs"
                >
                  Confirmar e insertar en el campo (RF-18)
                </button>
              </div>

              <div className="text-[11px] text-blue-200 border-t border-blue-800 pt-3 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Progreso guardado automáticamente (RF-16)</span>
              </div>
            </aside>

          </div>
        </section>
      )}

      {/* ============================================================
          FASE 4: RESUMEN Y CONFIRMACIÓN EXPLÍCITA (RF-10, RF-11, WCAG 3.3.4)
          ============================================================ */}
      {fase === 4 && (
        <section aria-labelledby="fase4-heading" className="bg-white rounded-3xl border-2 border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="space-y-1">
            <h2 id="fase4-heading" className="text-xl font-black text-slate-900">
              Paso 4: Resumen Final y Confirmación de Envío
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 font-medium">
              Por favor revisa que todos los datos sean correctos antes de confirmar el envío formal (Prevención de errores — WCAG 3.3.4).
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
            </div>
          </div>

          {/* Confirmación explícita con checkbox accesible */}
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 flex items-start gap-3">
            <input
              type="checkbox"
              id="confirm-send"
              required
              defaultChecked
              className="mt-1 w-5 h-5 rounded border-2 border-blue-600 text-blue-700"
            />
            <label htmlFor="confirm-send" className="text-xs sm:text-sm font-bold text-blue-950 cursor-pointer select-none">
              Confirmo que los datos ingresados son verídicos y autorizo la emisión oficial del certificado correspondiente.
            </label>
          </div>

          <div className="flex justify-between items-center pt-2">
            <button
              type="button"
              onClick={() => setFase(3)}
              className="touch-target-min px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-xs text-slate-800"
            >
              Modificar datos
            </button>

            <button
              type="button"
              onClick={handleFinalSubmit}
              disabled={isSubmitting}
              className="touch-target-min px-7 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-base flex items-center gap-2 shadow-md focus:ring-4 focus:ring-amber-400"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Emitiendo documento...</span>
                </>
              ) : (
                <>
                  <span>Confirmar y Enviar Trámite</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
        </section>
      )}

      {/* ============================================================
          FASE 5: PANTALLA DE ÉXITO Y CERTIFICADO PDF ACCESIBLE (RF-20, RF-27)
          ============================================================ */}
      {fase === 5 && (
        <section aria-labelledby="fase5-heading" className="bg-white rounded-3xl border-2 border-slate-200 p-6 sm:p-10 space-y-8 text-center shadow-md">
          <div className="w-20 h-20 rounded-full bg-emerald-100 border-4 border-emerald-500 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-12 h-12" aria-hidden="true" />
          </div>

          <div className="space-y-2 max-w-lg mx-auto">
            <h2 id="fase5-heading" className="text-2xl sm:text-3xl font-black text-slate-900">
              ¡Trámite Completado Exitosamente!
            </h2>
            <p className="text-sm text-slate-700 font-medium">
              Tu certificado ha sido generado con firma digital institucional y cumple con la normativa técnica de accesibilidad.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-100 border-2 border-slate-300 max-w-md mx-auto text-left space-y-2 text-xs">
            <p><strong>Código Oficial de Trámite:</strong> <span className="font-mono text-sm font-black text-blue-900">{comprobanteCodigo}</span></p>
            <p><strong>Titular:</strong> {formData.nombres}</p>
            <p><strong>Cédula:</strong> {formData.cedula}</p>
            <p><strong>Documento emitido:</strong> {tramite.titulo}</p>
            <p><strong>Formato:</strong> PDF Accesible Estructurado (WCAG 2.2 AAA)</p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="touch-target-min w-full sm:w-auto px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md focus:ring-4 focus:ring-amber-400"
            >
              <Download className="w-5 h-5" aria-hidden="true" />
              <span>Descargar Certificado Accesible (PDF)</span>
            </button>

            <button
              type="button"
              onClick={onBackToCatalog}
              className="touch-target-min w-full sm:w-auto px-6 py-3.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-900 font-bold text-sm"
            >
              Volver al Catálogo de Trámites
            </button>
          </div>
        </section>
      )}

    </div>
  );
}
