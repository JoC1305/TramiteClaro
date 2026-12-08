import React, { useState, useEffect, useRef } from 'react';
import { 
  FileText, 
  Volume2, 
  Image, 
  Video, 
  Clock, 
  Users, 
  Compass, 
  Sun, 
  ShieldCheck, 
  ArrowLeft, 
  ArrowRight, 
  Check, 
  AlertCircle,
  HelpCircle,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { useUser } from '../context/UserContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { REASONABLE_ACCOMMODATIONS, FORMAT_OPTIONS } from '../data/mockUsers';
import { ErrorSummaryBanner } from './ErrorSummaryBanner';

const ICON_MAP = {
  FileText: FileText,
  Volume2: Volume2,
  Image: Image,
  Video: Video,
  Clock: Clock,
  Users: Users,
  Compass: Compass,
  Sun: Sun
};

const getAccommodationErrors = (data) => {
  const next = {};
  const contactName = (data.personaApoyo.nombre || '').trim();
  const relationship = (data.personaApoyo.parentesco || '').trim();
  const phone = (data.personaApoyo.telefono || '').trim();
  if (!data.formatoInstrucciones) next.formatoInstrucciones = {
    fieldLabel: 'Formato preferido para instrucciones',
    message: 'Selecciona un formato para recibir las instrucciones.',
    howToFix: 'Elige Texto claro, Audio, Pictogramas o Lengua de Señas.'
  };
  if (contactName && !/^[\p{L} ]+$/u.test(contactName)) next.personaNombre = {
    fieldLabel: 'Nombre completo del acompañante',
    message: 'El nombre solo puede contener letras y espacios.',
    howToFix: 'Quita números o símbolos del nombre.'
  };
  if (relationship && !/^[\p{L} /-]+$/u.test(relationship)) next.personaParentesco = {
    fieldLabel: 'Relación o parentesco',
    message: 'Escribe la relación usando letras, espacios, barras o guiones.',
    howToFix: 'Quita números u otros símbolos.'
  };
  if (contactName && !phone) next.personaTelefono = {
    fieldLabel: 'Teléfono de la persona de apoyo',
    message: 'Si ingresas una persona de apoyo, también debes indicar su teléfono.',
    howToFix: 'Escribe un teléfono local de 9 o 10 dígitos.'
  };
  else if (phone && !/^(?:\d{9,10}|5939\d{8})$/.test(phone)) next.personaTelefono = {
    fieldLabel: 'Teléfono de la persona de apoyo',
    message: 'El teléfono debe tener 9 o 10 dígitos locales, o iniciar con 593 seguido de un celular.',
    howToFix: 'Revisa el número; puedes dejarlo vacío si no necesitas agregar un contacto.'
  };
  if (!data.consentimiento) next.consentimiento = {
    fieldLabel: 'Consentimiento informado para adaptaciones de accesibilidad',
    message: 'Debes marcar el consentimiento para continuar.',
    howToFix: 'Marca la casilla si estás de acuerdo con el uso descrito.'
  };
  return next;
};

export function ReasonableAccommodationsForm({ onPrevStep, onNextStep }) {
  const { activeUser, updateActiveUserData, isAutoSaving, lastSavedTime } = useUser();
  const { settings, speakText, stopSpeech, isSpeaking } = useAccessibility();

  const [formData, setFormData] = useState({
    formatoInstrucciones: activeUser.formatoInstrucciones || 'texto_claro',
    apoyosRequeridos: activeUser.apoyosRequeridos || [],
    personaApoyo: {
      nombre: activeUser.personaApoyo?.nombre || '',
      parentesco: activeUser.personaApoyo?.parentesco || '',
      telefono: activeUser.personaApoyo?.telefono || ''
    },
    consentimiento: Boolean(activeUser.consentimiento)
  });

  const [errors, setErrors] = useState({});
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const fieldRefs = {
    formatoInstrucciones: useRef(null),
    apoyosRequeridos: useRef(null),
    personaNombre: useRef(null),
    personaParentesco: useRef(null),
    personaTelefono: useRef(null),
    consentimiento: useRef(null)
  };

  useEffect(() => {
    setFormData({
      formatoInstrucciones: activeUser.formatoInstrucciones || 'texto_claro',
      apoyosRequeridos: activeUser.apoyosRequeridos || [],
      personaApoyo: {
        nombre: activeUser.personaApoyo?.nombre || '',
        parentesco: activeUser.personaApoyo?.parentesco || '',
        telefono: activeUser.personaApoyo?.telefono || ''
      },
      consentimiento: Boolean(activeUser.consentimiento)
    });
    setErrors({});
    setHasSubmitted(false);
  }, [activeUser.id]);

  const updateFormData = (patch) => {
    const nextData = { ...formData, ...patch };
    setFormData(nextData);
    if (hasSubmitted || Object.keys(errors).length) setErrors(getAccommodationErrors(nextData));
  };

  // Debounce autosave
  useEffect(() => {
    const timer = setTimeout(() => {
      updateActiveUserData(formData);
    }, 600);
    return () => clearTimeout(timer);
  }, [formData, updateActiveUserData]);

  const toggleAccommodation = (accId) => {
    const exists = formData.apoyosRequeridos.includes(accId);
    const nextAccs = exists
      ? formData.apoyosRequeridos.filter(id => id !== accId)
      : [...formData.apoyosRequeridos, accId];
    updateFormData({ apoyosRequeridos: nextAccs });
  };

  const validateForm = () => {
    setHasSubmitted(true);
    const newErrors = getAccommodationErrors(formData);
    setErrors(newErrors);
    const firstError = Object.keys(newErrors)[0];
    if (firstError) requestAnimationFrame(() => handleFocusField(firstError));
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) {
      updateActiveUserData(formData);

      // Sincronizar a11yPreferences con el formato y apoyos elegidos
      const nextPrefs = {
        ...(activeUser.a11yPreferences || {}),
        muteAssistantVoice: formData.formatoInstrucciones === 'audio_tts' ? false : (activeUser.a11yPreferences?.muteAssistantVoice || false),
        soundAlerts: formData.apoyosRequeridos?.includes('lectura_voz_alta') ? true : (activeUser.a11yPreferences?.soundAlerts !== undefined ? activeUser.a11yPreferences.soundAlerts : true),
        theme: formData.apoyosRequeridos?.includes('alto_contraste_default') ? 'high-contrast' : (activeUser.a11yPreferences?.theme || 'standard'),
        spacing: formData.apoyosRequeridos?.includes('tiempo_extendido') ? true : (activeUser.a11yPreferences?.spacing || false),
      };
      updateActiveUserData({ a11yPreferences: nextPrefs });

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

  const handleReadSection = () => {
    if (isSpeaking) {
      stopSpeech();
    } else {
      speakText('Formulario 2: Ajustes Razonables y Preferencias de Comunicación. Elige cómo prefieres recibir las explicaciones, si requieres tiempo extendido o persona de apoyo, y confirma tu consentimiento.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Encabezado accesible de la sección */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border-2 border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-blue-100 text-blue-900 border border-blue-300">
              Formulario Paso 2 de 2
            </span>
            <span className="text-xs text-slate-700 font-semibold">
              Adaptaciones y Comunicación
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-1">
            Ajustes Razonables y Preferencias de Trámite
          </h1>
          <p className="text-sm text-slate-700 font-medium mt-1">
            Personaliza cómo TrámiteClaro y las dependencias públicas interactuarán contigo.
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

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        
        {/* BLOQUE 1: FORMATO PREFERIDO DE INSTRUCCIONES */}
        <fieldset 
          ref={fieldRefs.formatoInstrucciones}
          tabIndex={-1}
          className="bg-white p-5 sm:p-6 rounded-2xl border-2 border-slate-200 shadow-sm space-y-4 focus:outline-none"
          aria-describedby={errors.formatoInstrucciones ? 'error-formato' : undefined}
          aria-invalid={Boolean(errors.formatoInstrucciones)}
        >
          <legend className="text-lg font-black text-slate-900 px-2 flex items-center gap-2">
            <span>1. Formato preferido para instrucciones y requisitos — Obligatorio</span>
          </legend>

          {settings.plainLanguage && (
            <p className="text-xs text-slate-700 font-medium bg-blue-50 p-3 rounded-xl border border-blue-200">
              💡 <strong>¿Cómo te resulta más cómodo comprender un trámite?</strong> Si eliges audio, el sistema te leerá las pantallas en voz alta; si eliges pictogramas, priorizaremos esquemas visuales.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5" role="radiogroup" aria-label="Formato preferido para instrucciones">
            {FORMAT_OPTIONS.map((opt) => {
              const IconComp = ICON_MAP[opt.icon] || FileText;
              const isSelected = formData.formatoInstrucciones === opt.id;

              return (
                <label
                  key={opt.id}
                  className={`touch-target-min p-4 rounded-xl border-2 cursor-pointer transition-all flex items-start gap-3.5 text-left ${
                    isSelected
                      ? 'border-blue-700 bg-blue-50/90 shadow-md ring-2 ring-blue-300'
                      : 'border-slate-300 hover:border-blue-400 bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="formatoInstrucciones"
                    value={opt.id}
                    checked={isSelected}
                    onChange={() => updateFormData({ formatoInstrucciones: opt.id })}
                    className="mt-1 w-5 h-5 text-blue-700 border-2 border-slate-400 focus:ring-2 focus:ring-blue-600"
                  />

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <IconComp className={`w-5 h-5 ${isSelected ? 'text-blue-700' : 'text-slate-700'}`} aria-hidden="true" />
                      <span className="font-black text-base text-slate-900">
                        {opt.title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 font-medium leading-relaxed">
                      {opt.subtitle}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>

          {errors.formatoInstrucciones && (
            <p id="error-formato" className="text-xs font-bold text-rose-700 flex items-center gap-1 mt-1" role="alert">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{errors.formatoInstrucciones.message}</span>
            </p>
          )}
        </fieldset>

        {/* BLOQUE 2: APOYOS REQUERIDOS PARA TRÁMITES */}
        <fieldset 
          ref={fieldRefs.apoyosRequeridos}
          tabIndex={-1}
          className="bg-white p-5 sm:p-6 rounded-2xl border-2 border-slate-200 shadow-sm space-y-4 focus:outline-none"
        >
          <legend className="text-lg font-black text-slate-900 px-2 flex items-center gap-2">
            <span>2. Apoyos requeridos para trámites presenciales o virtuales</span>
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800">
              Opcional (marca los que requieras)
            </span>
          </legend>

          <p className="text-xs text-slate-700 font-medium">
            Selecciona las condiciones de apoyo que deben garantizarte:
          </p>

          <div className="space-y-3">
            {REASONABLE_ACCOMMODATIONS.map((acc) => {
              const IconComp = ICON_MAP[acc.icon] || Clock;
              const isChecked = formData.apoyosRequeridos.includes(acc.id);

              return (
                <label
                  key={acc.id}
                  className={`touch-target-min p-4 rounded-xl border-2 cursor-pointer transition-all flex items-start gap-3.5 text-left ${
                    isChecked
                      ? 'border-blue-700 bg-blue-50/90 shadow-md ring-2 ring-blue-300'
                      : 'border-slate-300 hover:border-blue-400 bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleAccommodation(acc.id)}
                    className="mt-1 w-5 h-5 rounded border-2 border-slate-400 text-blue-700 focus:ring-2 focus:ring-blue-600"
                  />

                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <IconComp className={`w-5 h-5 ${isChecked ? 'text-blue-700' : 'text-slate-700'}`} aria-hidden="true" />
                      <span className="font-black text-base text-slate-900">
                        {acc.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 font-medium">
                      {acc.description}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* BLOQUE 3: PERSONA DE APOYO / CONTACTO DE CONFIANZA */}
        <fieldset className="bg-white p-5 sm:p-6 rounded-2xl border-2 border-slate-200 shadow-sm space-y-4">
          <legend className="text-lg font-black text-slate-900 px-2 flex items-center gap-2">
            <span>3. Persona de Apoyo o Contacto de Confianza (Opcional)</span>
          </legend>

          {settings.plainLanguage && (
            <p className="text-xs text-slate-700 font-medium">
              💡 Si requieres que un familiar, tutor o acompañante pueda dar seguimiento a tus trámites o recibir avisos en caso de emergencia, indícalo aquí.
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Nombre */}
            <div className="space-y-1.5">
              <label htmlFor="input-apoyo-nombre" className="block text-sm font-bold text-slate-900">
                Nombre completo del acompañante — Opcional
              </label>
              <input
                ref={fieldRefs.personaNombre}
                id="input-apoyo-nombre"
                type="text"
                value={formData.personaApoyo.nombre}
                onChange={(e) => updateFormData({ personaApoyo: { ...formData.personaApoyo, nombre: e.target.value } })}
                aria-invalid={Boolean(errors.personaNombre)} aria-describedby={errors.personaNombre ? 'error-persona-nombre' : 'help-persona-nombre'}
                className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300 focus:border-blue-700 focus:ring-4 focus:ring-blue-200 text-sm font-semibold"
                placeholder="Ej. Mariana Zambrano"
              />
              <p id="help-persona-nombre" className="text-xs text-slate-600">Si lo completas, escribe solo letras y espacios.</p>
              {errors.personaNombre && <p id="error-persona-nombre" role="alert" className="text-sm font-semibold text-rose-700">{errors.personaNombre.message}</p>}
            </div>

            {/* Parentesco */}
            <div className="space-y-1.5">
              <label htmlFor="input-apoyo-parentesco" className="block text-sm font-bold text-slate-900">
                Relación o Parentesco — Opcional
              </label>
              <input
                id="input-apoyo-parentesco"
                type="text"
                value={formData.personaApoyo.parentesco}
                ref={fieldRefs.personaParentesco}
                onChange={(e) => updateFormData({ personaApoyo: { ...formData.personaApoyo, parentesco: e.target.value } })}
                aria-invalid={Boolean(errors.personaParentesco)} aria-describedby={errors.personaParentesco ? 'error-persona-parentesco' : 'help-persona-parentesco'}
                className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300 focus:border-blue-700 focus:ring-4 focus:ring-blue-200 text-sm font-semibold"
                placeholder="Ej. Madre / Tutora legal / Amigo"
              />
              <p id="help-persona-parentesco" className="text-xs text-slate-600">Puedes dejarlo vacío; si lo completas, no uses números.</p>
              {errors.personaParentesco && <p id="error-persona-parentesco" role="alert" className="text-sm font-semibold text-rose-700">{errors.personaParentesco.message}</p>}
            </div>

            {/* Teléfono */}
            <div className="space-y-1.5">
              <label htmlFor="input-apoyo-telefono" className="block text-sm font-bold text-slate-900">
                Teléfono de contacto — Opcional
              </label>
              <input
                ref={fieldRefs.personaTelefono}
                id="input-apoyo-telefono"
                type="tel"
                value={formData.personaApoyo.telefono}
                onChange={(e) => updateFormData({ personaApoyo: { ...formData.personaApoyo, telefono: e.target.value.replace(/\D/g, '').slice(0, 12) } })}
                aria-invalid={Boolean(errors.personaTelefono)}
                aria-describedby={errors.personaTelefono ? 'error-persona-telefono' : 'help-persona-telefono'}
                className={`touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 text-sm font-semibold transition-all ${
                  errors.personaTelefono
                    ? 'border-rose-600 bg-rose-50/50 text-rose-950 focus:ring-4 focus:ring-rose-300'
                    : 'border-slate-300 focus:border-blue-700 focus:ring-4 focus:ring-blue-200'
                }`}
                placeholder="Ej. 0991122334"
              />
              <p id="help-persona-telefono" className="text-xs text-slate-600">Si añades un contacto, su teléfono es obligatorio. Debe tener 9 o 10 dígitos.</p>
              {errors.personaTelefono && (
                <p id="error-persona-telefono" className="text-xs font-bold text-rose-700 flex items-center gap-1 mt-1" role="alert">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{errors.personaTelefono.message}</span>
                </p>
              )}
            </div>
          </div>
        </fieldset>

        {/* BLOQUE 4: CONSENTIMIENTO INFORMADO (OBLIGATORIO) */}
        <fieldset 
          ref={fieldRefs.consentimiento}
          tabIndex={-1}
          className={`p-5 sm:p-6 rounded-2xl border-2 transition-all focus:outline-none ${
            errors.consentimiento
              ? 'bg-rose-50/60 border-rose-600 ring-2 ring-rose-300'
              : 'bg-emerald-50/60 border-emerald-300'
          }`}
        >
          <legend className="text-lg font-black text-slate-900 px-2 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-700" aria-hidden="true" />
            <span>4. Consentimiento Informado de Accesibilidad — Obligatorio</span>
          </legend>

          <label className="flex items-start gap-3.5 cursor-pointer pt-2 select-none">
            <input
              type="checkbox"
              checked={formData.consentimiento}
              onChange={(e) => updateFormData({ consentimiento: e.target.checked })}
              aria-required="true" aria-invalid={Boolean(errors.consentimiento)} aria-describedby={errors.consentimiento ? 'error-consentimiento' : undefined}
              className="mt-1 w-6 h-6 rounded border-2 border-emerald-600 text-emerald-700 focus:ring-4 focus:ring-emerald-300"
            />
            <div className="space-y-1">
              <span className="font-black text-sm text-slate-950 leading-snug block">
                Autorizo expresamente que la información sobre mi condición de discapacidad y preferencias de comunicación sea utilizada de forma confidencial y segura con el único fin de adaptar los trámites y brindarme ajustes razonables en TrámiteClaro y dependencias universitarias vinculadas.
              </span>
              <p className="text-xs text-slate-700 font-medium">
                🔒 Tus datos están protegidos conforme a la Ley Orgánica de Protección de Datos Personales del Ecuador y no serán divulgados a terceros con fines comerciales ni discriminatorios.
              </p>
            </div>
          </label>

          {errors.consentimiento && (
            <p id="error-consentimiento" className="text-xs font-bold text-rose-700 flex items-center gap-1 mt-3" role="alert">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{errors.consentimiento.message}</span>
            </p>
          )}
        </fieldset>

        {/* Notificación de guardado automático */}
        <div className="flex items-center justify-between text-xs text-slate-700 px-2 font-medium">
          <span className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full ${isAutoSaving ? 'bg-amber-500 animate-ping' : 'bg-emerald-500'}`} />
            {isAutoSaving ? 'Guardando borrador en memoria...' : (lastSavedTime ? `Borrador sincronizado (${lastSavedTime})` : 'Guardado automático activo')}
          </span>
          <span>Paso 2 de 2</span>
        </div>

        {/* Botones de Navegación del Paso 2 */}
        <div className="p-4 bg-slate-100 rounded-2xl border-2 border-slate-300 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            type="button"
            onClick={onPrevStep}
            className="touch-target-min w-full sm:w-auto px-5 py-3 rounded-xl bg-white hover:bg-slate-200 border-2 border-slate-300 text-slate-800 font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm transition-all"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Volver al Paso 1</span>
          </button>

          <button
            type="submit"
            className="touch-target-min w-full sm:w-auto px-7 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-base flex items-center justify-center gap-2 shadow-md transition-all focus:ring-4 focus:ring-amber-400"
          >
            <span>Guardar y Ver Resumen Accesible</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

      </form>
    </div>
  );
}
