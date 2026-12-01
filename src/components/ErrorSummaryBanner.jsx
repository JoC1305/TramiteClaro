import React, { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Volume2,
  VolumeX,
  Bell,
  BellOff,
  Target
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';

const FIELD_PICTOGRAMS = {
  cedula: '🪪',
  nombres: '👤',
  carrera: '🎓',
  semestre: '📚',
  motivo: '📝',
  default: '⚠️'
};

export function ErrorSummaryBanner({ errors, onFocusField, autoFocusBanner = false }) {
  const bannerRef = useRef(null);
  const { settings, toggleSoundAlerts, speakText, isSpeaking, stopSpeech } = useAccessibility();

  // Solo robar foco al banner si el formulario padre no movió el foco directamente al primer campo con error (RF-25)
  useEffect(() => {
    if (autoFocusBanner && errors && Object.keys(errors).length > 0 && bannerRef.current) {
      bannerRef.current.focus();
    }
  }, [errors, autoFocusBanner]);

  if (!errors || Object.keys(errors).length === 0) return null;

  const errorKeys = Object.keys(errors);
  const firstKey = errorKeys[0];

  const handleSpeakErrors = () => {
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    const summaryText = errorKeys
      .map((k, idx) => {
        const e = errors[k];
        return `Error ${idx + 1}, campo ${e.fieldLabel || k}: ${e.message}. Cómo corregirlo: ${e.howToFix || 'Revisa el campo.'}`;
      })
      .join(' ');
    speakText(`Atención. Faltan ${errorKeys.length} datos por corregir. ${summaryText}`, { force: true });
  };

  return (
    <div
      ref={bannerRef}
      tabIndex={-1}
      role="alert"
      aria-live="assertive"
      aria-labelledby="error-summary-heading"
      className="mb-6 p-5 sm:p-6 rounded-3xl bg-rose-50 border-4 border-rose-600 text-rose-950 shadow-lg focus:outline-none focus:ring-4 focus:ring-amber-400 space-y-4"
    >
      {/* Cabecera con Pictograma Claro (RF-19) */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div
            className="w-14 h-14 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-sm text-2xl"
            aria-hidden="true"
          >
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-200 text-rose-950 text-[11px] font-black uppercase tracking-wider">
              Revisión de datos
            </span>
            <h2 id="error-summary-heading" className="text-lg sm:text-xl font-black text-rose-950 leading-tight">
              Falta corregir {errorKeys.length} {errorKeys.length === 1 ? 'dato' : 'datos'} para continuar
            </h2>
            <p className="text-xs sm:text-sm font-medium text-rose-900">
              No te preocupes, tus demás datos siguen guardados. Te llevamos directo al primer campo por corregir.
            </p>
          </div>
        </div>

        {/* Controles opcionales de audio y señal sonora (RF-19) */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSpeakErrors}
            className={`touch-target-min px-3 py-2 rounded-xl border-2 text-xs font-black flex items-center gap-1.5 ${
              isSpeaking
                ? 'bg-amber-400 text-black border-black'
                : 'bg-white hover:bg-rose-100 text-rose-950 border-rose-400'
            }`}
          >
            {isSpeaking ? <VolumeX className="w-4 h-4" aria-hidden="true" /> : <Volume2 className="w-4 h-4" aria-hidden="true" />}
            <span>{isSpeaking ? 'Detener audio' : 'Escuchar errores'}</span>
          </button>

          <button
            type="button"
            onClick={toggleSoundAlerts}
            aria-pressed={settings.soundAlerts}
            className="touch-target-min px-3 py-2 rounded-xl bg-white hover:bg-rose-100 text-rose-950 border-2 border-rose-400 text-xs font-bold flex items-center gap-1.5"
            title="Activar o silenciar el tono de alerta al validar"
          >
            {settings.soundAlerts ? <Bell className="w-4 h-4 text-rose-700" aria-hidden="true" /> : <BellOff className="w-4 h-4 text-slate-600" aria-hidden="true" />}
            <span>Sonido: {settings.soundAlerts ? 'Activo' : 'Silenciado'}</span>
          </button>
        </div>
      </div>

      {/* Lista de errores con Pictogramas + Instrucción Simple de Corrección (RF-19) */}
      <ul className="space-y-2.5">
        {errorKeys.map((key) => {
          const err = errors[key];
          const pictogram = err.pictogram || FIELD_PICTOGRAMS[key] || FIELD_PICTOGRAMS.default;
          return (
            <li
              key={key}
              className="p-3.5 rounded-2xl bg-white border-2 border-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <span
                  className="w-10 h-10 rounded-xl bg-rose-100 border border-rose-300 flex items-center justify-center text-xl shrink-0"
                  aria-hidden="true"
                >
                  {pictogram}
                </span>
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => onFocusField(key)}
                    className="font-black text-rose-900 underline hover:text-rose-700 text-left text-sm"
                  >
                    {err.fieldLabel || key}
                  </button>
                  <p className="text-xs sm:text-sm text-rose-950 font-semibold">
                    {err.message}
                  </p>
                  {err.howToFix && (
                    <p className="text-xs text-slate-800 font-medium bg-amber-50 border border-amber-300 rounded-lg px-2.5 py-1 mt-1 inline-block">
                      <strong>Cómo corregirlo:</strong> {err.howToFix}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onFocusField(key)}
                className="touch-target-min px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-black text-xs flex items-center gap-1.5 shrink-0 self-start sm:self-center"
              >
                <span>Ir al campo</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => onFocusField(firstKey)}
          className="touch-target-min px-4 py-2 rounded-xl bg-rose-900 hover:bg-black text-white font-black text-xs flex items-center gap-1.5"
        >
          <Target className="w-4 h-4" aria-hidden="true" />
          <span>Enfocar primer error ({errors[firstKey]?.fieldLabel || firstKey})</span>
        </button>
      </div>
    </div>
  );
}
