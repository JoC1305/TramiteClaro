import React, { useState, useEffect, useRef } from 'react';
import { 
  Eye, 
  Ear, 
  Accessibility, 
  Brain, 
  MessageSquare, 
  HelpCircle, 
  Check, 
  Info, 
  Save, 
  ArrowRight, 
  Volume2, 
  RotateCcw,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { useUser } from '../context/UserContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { DISABILITY_TYPES } from '../data/mockUsers';
import { ErrorSummaryBanner } from './ErrorSummaryBanner';

const ICON_MAP = {
  Eye: Eye,
  Ear: Ear,
  Accessibility: Accessibility,
  Brain: Brain,
  MessageSquare: MessageSquare
};

const getDisabilityFormErrors = (data) => {
  const nextErrors = {};
  const cedula = (data.cedula || '').trim();
  const nombres = (data.nombres || '').trim();
  if (!/^\d{10}$/.test(cedula)) nextErrors.cedula = {
    fieldLabel: 'Cédula de Identidad',
    message: !cedula ? 'La cédula es obligatoria y debe tener exactamente 10 dígitos.' : 'La cédula debe contener exactamente 10 dígitos numéricos, sin guiones ni espacios.',
    howToFix: 'Verifica los 10 números de tu cédula ecuatoriana.'
  };
  if (!nombres || nombres.length < 3 || !/^[\p{L} ]+$/u.test(nombres)) nextErrors.nombres = {
    fieldLabel: 'Nombres y Apellidos completos',
    message: !nombres || nombres.length < 3 ? 'Escribe al menos 3 letras para tus nombres.' : 'Los nombres solo pueden contener letras y espacios.',
    howToFix: 'Escribe tus nombres y apellidos sin números ni símbolos.'
  };
  if (!data.tieneDiscapacidad) nextErrors.tieneDiscapacidad = {
    fieldLabel: 'Pregunta: ¿Posee alguna condición de discapacidad?',
    message: 'Selecciona una opción para continuar.',
    howToFix: 'Marca Sí, No o Prefiero no especificar.'
  };
  if (data.tieneDiscapacidad === 'si' && data.tiposDiscapacidad.length === 0) nextErrors.tiposDiscapacidad = {
    fieldLabel: 'Tipo de discapacidad',
    message: 'Selecciona al menos un tipo de discapacidad.',
    howToFix: 'Marca una o más casillas que correspondan.'
  };
  if (data.porcentajeDiscapacidad !== '' && data.porcentajeDiscapacidad !== null) {
    const percentage = Number(data.porcentajeDiscapacidad);
    if (!Number.isInteger(percentage) || percentage < 0 || percentage > 100) nextErrors.porcentajeDiscapacidad = {
      fieldLabel: 'Porcentaje de discapacidad',
      message: 'El porcentaje debe ser un número entero entre 0 y 100.',
      howToFix: 'Corrige el valor o deja el campo vacío si no tienes carnet.'
    };
  }
  return nextErrors;
};

export function DisabilityForm({ onNextStep, onGoToStep }) {
  const { activeUser, updateActiveUserData, isAutoSaving, lastSavedTime } = useUser();
  const { settings, speakText, stopSpeech, isSpeaking } = useAccessibility();

  // Estado local sincronizado con el usuario activo
  const [formData, setFormData] = useState({
    cedula: activeUser.cedula || '',
    nombres: activeUser.nombres || '',
    tieneDiscapacidad: activeUser.tieneDiscapacidad || '',
    tiposDiscapacidad: activeUser.tiposDiscapacidad || [],
    descripcionDiscapacidad: activeUser.descripcionDiscapacidad || '',
    porcentajeDiscapacidad: activeUser.porcentajeDiscapacidad !== undefined ? activeUser.porcentajeDiscapacidad : '',
    carnetNumero: activeUser.carnetNumero || ''
  });

  const [errors, setErrors] = useState({});
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [successToast, setSuccessToast] = useState(false);

  // Referencias a los campos para salto de foco accesible
  const fieldRefs = {
    cedula: useRef(null),
    nombres: useRef(null),
    tieneDiscapacidad: useRef(null),
    tiposDiscapacidad: useRef(null),
    porcentajeDiscapacidad: useRef(null),
    carnetNumero: useRef(null)
  };

  // Cuando cambia el usuario activo (por ejemplo al cambiar en el selector), sincronizamos el form
  useEffect(() => {
    setFormData({
      cedula: activeUser.cedula || '',
      nombres: activeUser.nombres || '',
      tieneDiscapacidad: activeUser.tieneDiscapacidad || '',
      tiposDiscapacidad: activeUser.tiposDiscapacidad || [],
      descripcionDiscapacidad: activeUser.descripcionDiscapacidad || '',
      porcentajeDiscapacidad: activeUser.porcentajeDiscapacidad !== undefined ? activeUser.porcentajeDiscapacidad : '',
      carnetNumero: activeUser.carnetNumero || ''
    });
    setErrors({});
    setHasSubmitted(false);
  }, [activeUser.id]);

  const updateFormData = (patch) => {
    const nextData = { ...formData, ...patch };
    setFormData(nextData);
    if (hasSubmitted || Object.keys(errors).length) setErrors(getDisabilityFormErrors(nextData));
  };

  // Guardado automático en debouncing para persistencia fluida
  useEffect(() => {
    const timer = setTimeout(() => {
      // Auto-guardamos en el contexto si hay al menos nombres o cédula
      if (formData.nombres || formData.cedula) {
        updateActiveUserData({
          ...formData,
          porcentajeDiscapacidad: formData.porcentajeDiscapacidad === '' ? '' : Number(formData.porcentajeDiscapacidad)
        });
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [formData, updateActiveUserData]);

  // Validación accesible
  const validateForm = () => {
    setHasSubmitted(true);
    const newErrors = getDisabilityFormErrors(formData);
    setErrors(newErrors);
    const firstError = Object.keys(newErrors)[0];
    if (firstError) requestAnimationFrame(() => handleFocusField(firstError));
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) {
      const patch = {
        ...formData,
        porcentajeDiscapacidad: formData.porcentajeDiscapacidad === '' ? '' : Number(formData.porcentajeDiscapacidad)
      };
      updateActiveUserData(patch);

      // Sincronizar a11yPreferences con los datos de discapacidad registrados
      const nextPrefs = {
        textSize: formData.tiposDiscapacidad?.includes('visual') ? 'large' : activeUser.a11yPreferences?.textSize || 'normal',
        theme: activeUser.a11yPreferences?.theme || 'standard',
        spacing: formData.tiposDiscapacidad?.includes('cognitiva') ? true : activeUser.a11yPreferences?.spacing || false,
        plainLanguage: true,
        focusHighlight: formData.tiposDiscapacidad?.includes('motora') ? true : activeUser.a11yPreferences?.focusHighlight || false,
        soundAlerts: activeUser.a11yPreferences?.soundAlerts !== undefined ? activeUser.a11yPreferences.soundAlerts : true,
        muteAssistantVoice: activeUser.a11yPreferences?.muteAssistantVoice || false
      };
      updateActiveUserData({ a11yPreferences: nextPrefs });

      setSuccessToast(true);
      setTimeout(() => setSuccessToast(false), 3000);
      onNextStep();
    }
  };

  const handleFocusField = (fieldName) => {
    const ref = fieldRefs[fieldName];
    if (ref && ref.current) {
      ref.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      ref.current.focus();
    }
  };

  const toggleDisabilityType = (typeId) => {
    const exists = formData.tiposDiscapacidad.includes(typeId);
    const nextTypes = exists
      ? formData.tiposDiscapacidad.filter(id => id !== typeId)
      : [...formData.tiposDiscapacidad, typeId];
    updateFormData({ tiposDiscapacidad: nextTypes });
  };

  const handleReadSection = () => {
    if (isSpeaking) {
      stopSpeech();
    } else {
      speakText('Formulario 1: Datos del usuario y condición de discapacidad. Por favor indica tu cédula, nombres, si posees alguna condición de discapacidad y los tipos de apoyos que necesitas.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Encabezado accesible de la sección */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border-2 border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-blue-100 text-blue-900 border border-blue-300">
              Formulario Paso 1 de 2
            </span>
            <span className="text-xs text-slate-700 font-semibold">
              Datos Personales y de Inclusión
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-1">
            Condición de Discapacidad y Ficha Ciudadana
          </h1>
          <p className="text-sm text-slate-700 font-medium mt-1">
            Esta información permite a las instituciones universitarias y públicas adaptar sus requisitos a tus necesidades.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReadSection}
          className={`touch-target-min px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 border-2 transition-all shrink-0 ${
            isSpeaking
              ? 'bg-amber-400 text-black border-black'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
          }`}
          aria-label="Escuchar instrucciones en voz alta de este formulario"
        >
          <Volume2 className="w-4 h-4 text-blue-700" aria-hidden="true" />
          <span>{isSpeaking ? 'Detener Voz' : 'Escuchar Formulario'}</span>
        </button>
      </div>

      {/* Banner de Errores Accesible */}
      <ErrorSummaryBanner errors={errors} onFocusField={handleFocusField} />

      {/* Formulario Principal */}
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        
        {/* BLOQUE 1: IDENTIFICACIÓN Y NOMBRES */}
        <fieldset className="bg-white p-5 sm:p-6 rounded-2xl border-2 border-slate-200 shadow-sm space-y-5">
          <legend className="text-lg font-black text-slate-900 px-2 flex items-center gap-2">
            <span>1. Datos de Identificación Oficial</span>
          </legend>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Cédula */}
            <div className="space-y-1.5">
              <label 
                htmlFor="input-cedula" 
                className="block text-sm font-extrabold text-slate-900"
              >
                Cédula de Identidad <span className="text-rose-700">— Obligatorio</span>
              </label>

              {settings.plainLanguage && (
                <p id="help-cedula" className="text-xs text-slate-700 font-medium">
                  💡 Ejemplo: <strong className="text-slate-800">1723456789</strong> (exactamente 10 dígitos para ciudadanos ecuatorianos).
                </p>
              )}

              <input
                ref={fieldRefs.cedula}
                id="input-cedula"
                name="cedula"
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={formData.cedula}
                onChange={(e) => updateFormData({ cedula: e.target.value })}
                aria-describedby={errors.cedula ? 'error-cedula' : settings.plainLanguage ? 'help-cedula' : undefined}
                aria-invalid={Boolean(errors.cedula)}
                aria-required="true"
                className={`touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 text-base font-bold transition-all ${
                  errors.cedula
                    ? 'border-rose-600 bg-rose-50/50 text-rose-950 focus:ring-4 focus:ring-rose-300'
                    : 'border-slate-300 focus:border-blue-700 focus:ring-4 focus:ring-blue-200'
                }`}
                placeholder="Ej. 1723456789"
              />

              {errors.cedula && (
                <p id="error-cedula" className="text-xs font-bold text-rose-700 flex items-center gap-1 mt-1" role="alert">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{errors.cedula.message}</span>
                </p>
              )}
            </div>

            {/* Nombres y Apellidos */}
            <div className="space-y-1.5">
              <label 
                htmlFor="input-nombres" 
                className="block text-sm font-extrabold text-slate-900"
              >
                Nombres y Apellidos Completos <span className="text-rose-700">— Obligatorio</span>
              </label>

              {settings.plainLanguage && (
                <p id="help-nombres" className="text-xs text-slate-700 font-medium">
                  💡 Escribe tus dos nombres y dos apellidos para evitar duplicados en la universidad.
                </p>
              )}

              <input
                ref={fieldRefs.nombres}
                id="input-nombres"
                name="nombres"
                type="text"
                value={formData.nombres}
                onChange={(e) => updateFormData({ nombres: e.target.value })}
                aria-describedby={errors.nombres ? 'error-nombres' : settings.plainLanguage ? 'help-nombres' : undefined}
                aria-invalid={Boolean(errors.nombres)}
                aria-required="true"
                className={`touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 text-base font-bold transition-all ${
                  errors.nombres
                    ? 'border-rose-600 bg-rose-50/50 text-rose-950 focus:ring-4 focus:ring-rose-300'
                    : 'border-slate-300 focus:border-blue-700 focus:ring-4 focus:ring-blue-200'
                }`}
                placeholder="Ej. Sofía Valentina Mendoza Carrera"
              />

              {errors.nombres && (
                <p id="error-nombres" className="text-xs font-bold text-rose-700 flex items-center gap-1 mt-1" role="alert">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{errors.nombres.message}</span>
                </p>
              )}
            </div>
          </div>
        </fieldset>

        {/* BLOQUE 2: ¿POSEE ALGUNA CONDICIÓN DE DISCAPACIDAD? */}
        <fieldset 
          ref={fieldRefs.tieneDiscapacidad}
          tabIndex={-1}
          className="bg-white p-5 sm:p-6 rounded-2xl border-2 border-slate-200 shadow-sm space-y-4 focus:outline-none"
          aria-describedby={errors.tieneDiscapacidad ? 'error-condicion' : undefined}
          aria-invalid={Boolean(errors.tieneDiscapacidad)}
        >
          <legend className="text-lg font-black text-slate-900 px-2">
            2. ¿Posee alguna condición de discapacidad o requiere apoyos de accesibilidad? <span className="text-rose-700">— Obligatorio</span>
          </legend>

          {settings.plainLanguage && (
            <p className="text-xs text-slate-700 font-medium bg-blue-50 p-3 rounded-xl border border-blue-200">
              💡 <strong>¿Por qué preguntamos esto?</strong> Para activar ajustes como tiempo extra, lectura de documentos o asistencia en trámites académicos. Si marcas "Sí", podrás especificar qué tipo de apoyos necesitas.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Condición de discapacidad">
            {/* Opción SÍ */}
            <label
              className={`touch-target-min p-4 rounded-xl border-2 cursor-pointer transition-all flex items-center gap-3 ${
                formData.tieneDiscapacidad === 'si'
                  ? 'border-blue-700 bg-blue-50/80 shadow-md ring-2 ring-blue-300'
                  : 'border-slate-300 hover:border-slate-400 bg-white'
              }`}
            >
              <input
                type="radio"
                name="tieneDiscapacidad"
                value="si"
                checked={formData.tieneDiscapacidad === 'si'}
                onChange={() => updateFormData({ tieneDiscapacidad: 'si' })}
                aria-required="true" aria-invalid={Boolean(errors.tieneDiscapacidad)}
                className="w-5 h-5 text-blue-700 border-2 border-slate-400 focus:ring-2 focus:ring-blue-600"
              />
              <span className="font-extrabold text-base text-slate-900">Sí, poseo discapacidad</span>
            </label>

            {/* Opción NO */}
            <label
              className={`touch-target-min p-4 rounded-xl border-2 cursor-pointer transition-all flex items-center gap-3 ${
                formData.tieneDiscapacidad === 'no'
                  ? 'border-blue-700 bg-blue-50/80 shadow-md ring-2 ring-blue-300'
                  : 'border-slate-300 hover:border-slate-400 bg-white'
              }`}
            >
              <input
                type="radio"
                name="tieneDiscapacidad"
                value="no"
                checked={formData.tieneDiscapacidad === 'no'}
                onChange={() => updateFormData({ tieneDiscapacidad: 'no', tiposDiscapacidad: [], porcentajeDiscapacidad: '', carnetNumero: '' })}
                aria-required="true" aria-invalid={Boolean(errors.tieneDiscapacidad)}
                className="w-5 h-5 text-blue-700 border-2 border-slate-400 focus:ring-2 focus:ring-blue-600"
              />
              <span className="font-extrabold text-base text-slate-900">No poseo discapacidad</span>
            </label>

            {/* Opción PREFIERO NO ESPECIFICAR */}
            <label
              className={`touch-target-min p-4 rounded-xl border-2 cursor-pointer transition-all flex items-center gap-3 ${
                formData.tieneDiscapacidad === 'no_especifica'
                  ? 'border-blue-700 bg-blue-50/80 shadow-md ring-2 ring-blue-300'
                  : 'border-slate-300 hover:border-slate-400 bg-white'
              }`}
            >
              <input
                type="radio"
                name="tieneDiscapacidad"
                value="no_especifica"
                checked={formData.tieneDiscapacidad === 'no_especifica'}
                onChange={() => updateFormData({ tieneDiscapacidad: 'no_especifica', tiposDiscapacidad: [], porcentajeDiscapacidad: '', carnetNumero: '' })}
                aria-required="true" aria-invalid={Boolean(errors.tieneDiscapacidad)}
                className="w-5 h-5 text-blue-700 border-2 border-slate-400 focus:ring-2 focus:ring-blue-600"
              />
              <span className="font-extrabold text-base text-slate-900">Prefiero no especificar</span>
            </label>
          </div>

          {errors.tieneDiscapacidad && (
            <p id="error-condicion" className="text-xs font-bold text-rose-700 flex items-center gap-1 mt-1" role="alert">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{errors.tieneDiscapacidad.message}</span>
            </p>
          )}
        </fieldset>

        {/* BLOQUE 3: TIPOS DE DISCAPACIDAD (Condicionado a "Sí") */}
        {formData.tieneDiscapacidad === 'si' && (
          <fieldset 
            ref={fieldRefs.tiposDiscapacidad}
            tabIndex={-1}
              className="bg-white p-5 sm:p-6 rounded-2xl border-2 border-blue-200 shadow-sm space-y-4 focus:outline-none"
              aria-describedby={errors.tiposDiscapacidad ? 'error-tipos-discapacidad' : undefined}
              aria-invalid={Boolean(errors.tiposDiscapacidad)}
          >
            <legend className="text-lg font-black text-slate-900 px-2 flex items-center gap-2">
              <span>3. Tipo(s) de discapacidad</span>
              <span className="text-xs font-bold text-rose-700">— Obligatorio</span>
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-900">
                Selección múltiple permitida
              </span>
            </legend>

            <p className="text-xs text-slate-700 font-medium">
              Marca todas las opciones que apliquen a tu situación:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {DISABILITY_TYPES.map((type) => {
                const IconComponent = ICON_MAP[type.icon] || Accessibility;
                const isChecked = formData.tiposDiscapacidad.includes(type.id);

                return (
                  <label
                    key={type.id}
                    className={`touch-target-min p-4 rounded-xl border-2 cursor-pointer transition-all flex items-start gap-3.5 text-left ${
                      isChecked
                        ? 'border-blue-700 bg-blue-50/90 shadow-md ring-2 ring-blue-300'
                        : 'border-slate-300 hover:border-blue-400 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleDisabilityType(type.id)}
                      className="mt-1 w-5 h-5 rounded border-2 border-slate-400 text-blue-700 focus:ring-2 focus:ring-blue-600"
                    />

                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <IconComponent className={`w-5 h-5 ${isChecked ? 'text-blue-700' : 'text-slate-700'}`} aria-hidden="true" />
                        <span className="font-black text-base text-slate-900">
                          {type.name}
                        </span>
                      </div>

                      <p className="text-xs text-slate-700 font-medium leading-relaxed">
                        {type.shortDesc}
                      </p>

                      {settings.plainLanguage && (
                        <p className="text-[11px] text-blue-900 font-semibold bg-white/80 p-1.5 rounded border border-blue-200 mt-1">
                          📌 {type.ejemplo}
                        </p>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>

            {errors.tiposDiscapacidad && (
              <p id="error-tipos-discapacidad" className="text-xs font-bold text-rose-700 flex items-center gap-1 mt-2" role="alert">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{errors.tiposDiscapacidad.message}</span>
              </p>
            )}

            {/* Breve descripción cualitativa opcional */}
            <div className="pt-3 space-y-1.5">
              <label htmlFor="input-descripcion" className="block text-sm font-bold text-slate-900">
                Detalle específico o diagnóstico (Opcional):
              </label>
              <textarea
                id="input-descripcion"
                rows={2}
                value={formData.descripcionDiscapacidad}
                onChange={(e) => updateFormData({ descripcionDiscapacidad: e.target.value })}
                className="w-full p-3 rounded-xl border-2 border-slate-300 text-sm focus:border-blue-700 focus:ring-4 focus:ring-blue-200"
                placeholder="Ej. Uso de silla de ruedas manual, requiero rampas y material impreso en macrotipo."
              />
            </div>
          </fieldset>
        )}

        {/* BLOQUE 4: PORCENTAJE Y CARNET CONADIS/MSP */}
        {formData.tieneDiscapacidad === 'si' && (
          <fieldset className="bg-white p-5 sm:p-6 rounded-2xl border-2 border-slate-200 shadow-sm space-y-4">
            <legend className="text-lg font-black text-slate-900 px-2">
              4. Porcentaje y Certificación (Opcional)
            </legend>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Porcentaje */}
              <div className="space-y-1.5">
                <label 
                  htmlFor="input-porcentaje" 
                  className="block text-sm font-extrabold text-slate-900"
                >
                  Porcentaje de Discapacidad (0% a 100%) — Opcional
                </label>

                {settings.plainLanguage && (
                  <p id="help-porcentaje" className="text-xs text-slate-700 font-medium">
                    💡 Campo opcional. Si lo ingresas, debe ser un número entero entre 0 y 100 según tu carnet o informe del MSP.
                  </p>
                )}

                <div className="relative">
                  <input
                    ref={fieldRefs.porcentajeDiscapacidad}
                    id="input-porcentaje"
                    type="number"
                    min={0}
                    max={100}
                    value={formData.porcentajeDiscapacidad}
                    onChange={(e) => updateFormData({ porcentajeDiscapacidad: e.target.value })}
                    aria-describedby={errors.porcentajeDiscapacidad ? 'error-porcentaje' : settings.plainLanguage ? 'help-porcentaje' : undefined}
                    aria-invalid={Boolean(errors.porcentajeDiscapacidad)}
                    className={`touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 text-base font-bold pr-12 transition-all ${
                      errors.porcentajeDiscapacidad
                        ? 'border-rose-600 bg-rose-50/50 text-rose-950 focus:ring-4 focus:ring-rose-300'
                        : 'border-slate-300 focus:border-blue-700 focus:ring-4 focus:ring-blue-200'
                    }`}
                    placeholder="Ej. 65"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-700 font-extrabold text-base pointer-events-none" aria-hidden="true">
                    %
                  </span>
                </div>

                {errors.porcentajeDiscapacidad && (
                  <p id="error-porcentaje" className="text-xs font-bold text-rose-700 flex items-center gap-1 mt-1" role="alert">
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{errors.porcentajeDiscapacidad.message}</span>
                  </p>
                )}
              </div>

              {/* Carnet CONADIS / MSP */}
              <div className="space-y-1.5">
                <label 
                  htmlFor="input-carnet" 
                  className="block text-sm font-extrabold text-slate-900"
                >
                  Número de Carnet CONADIS / Código MSP — Opcional
                </label>

                {settings.plainLanguage && (
                  <p id="help-carnet" className="text-xs text-slate-700 font-medium">
                    💡 Si posees carnet físico o digital del Ministerio de Salud Pública, anota el código aquí.
                  </p>
                )}

                <input
                  ref={fieldRefs.carnetNumero}
                  id="input-carnet"
                  type="text"
                  value={formData.carnetNumero}
                  onChange={(e) => updateFormData({ carnetNumero: e.target.value })}
                  aria-describedby={settings.plainLanguage ? 'help-carnet' : undefined}
                  className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300 focus:border-blue-700 focus:ring-4 focus:ring-blue-200 text-base font-bold"
                  placeholder="Ej. CONADIS-17-098234"
                />
              </div>
            </div>
          </fieldset>
        )}

        {/* Notificación de guardado automático */}
        <div className="flex items-center justify-between text-xs text-slate-700 px-2 font-medium">
          <span className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full ${isAutoSaving ? 'bg-amber-500 animate-ping' : 'bg-emerald-500'}`} />
            {isAutoSaving ? 'Guardando borrador en memoria...' : (lastSavedTime ? `Borrador sincronizado (${lastSavedTime})` : 'Guardado automático activo')}
          </span>
          <span>Paso 1 de 2</span>
        </div>

        {/* Botones de Acción */}
        <div className="p-4 bg-slate-100 rounded-2xl border-2 border-slate-300 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-700 font-semibold">
            Campos marcados con (*) son obligatorios para el registro oficial.
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="submit"
              className="touch-target-min flex-1 sm:flex-none px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-base flex items-center justify-center gap-2 shadow-md transition-all focus:ring-4 focus:ring-amber-400"
            >
              <span>Guardar y Continuar al Paso 2</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

      </form>
    </div>
  );
}
