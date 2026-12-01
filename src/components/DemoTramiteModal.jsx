import React, { useState } from 'react';
import { 
  X, 
  Award, 
  Clock, 
  CheckCircle2, 
  Volume2, 
  ShieldCheck, 
  Sparkles, 
  HelpCircle, 
  ArrowRight, 
  FileCheck,
  Building2,
  Users
} from 'lucide-react';
import { useUser } from '../context/UserContext';
import { useAccessibility } from '../context/AccessibilityContext';

export function DemoTramiteModal({ isOpen, onClose }) {
  const { activeUser } = useUser();
  const { settings, speakText, isSpeaking, stopSpeech } = useAccessibility();

  const [step, setStep] = useState(1);
  const [justificacion, setJustificacion] = useState('');
  const [justificacionTouched, setJustificacionTouched] = useState(false);
  const [confirmado, setConfirmado] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const justificacionError = justificacionTouched && justificacion.trim().length < 20
    ? 'Escribe al menos 20 caracteres para explicar qué apoyo necesitas.'
    : '';

  if (!isOpen) return null;

  const hasTiempoExtendido = activeUser.apoyosRequeridos?.includes('tiempo_extendido');
  const hasAcompanante = activeUser.apoyosRequeridos?.includes('acompanante_tutor');
  const hasLecturaVoz = activeUser.formatoInstrucciones === 'audio_tts' || activeUser.apoyosRequeridos?.includes('lectura_voz_alta');

  const handleReadTramite = () => {
    if (isSpeaking) {
      stopSpeech();
    } else {
      speakText('Trámite simulado: Postulación a Beca de Apoyo Económico por Discapacidad en la Universidad. Tus apoyos de accesibilidad ya están activos para este trámite.');
    }
  };

  const handleFinalizar = (e) => {
    e.preventDefault();
    setJustificacionTouched(true);
    if (justificacion.trim().length < 20 || !confirmado) return;
    setEnviado(true);
    speakText('¡Trámite enviado exitosamente! Código de confirmación generado.');
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-tramite-title"
    >
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border-2 border-slate-300 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Cabecera */}
        <div className="p-5 bg-blue-900 text-white flex items-center justify-between border-b-2 border-blue-950">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-black flex items-center justify-center font-bold">
              <Award className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <span className="text-xs text-amber-300 font-bold uppercase tracking-wider">
                Simulación de Trámite en Vivo
              </span>
              <h2 id="modal-tramite-title" className="text-lg font-black leading-tight">
                Beca de Inclusión Universitaria y Ayudas Técnicas
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            type="button"
            className="touch-target-min w-10 h-10 rounded-lg bg-blue-800 hover:bg-blue-700 text-white flex items-center justify-center border border-blue-600 focus:outline-none focus:ring-4 focus:ring-amber-400"
            aria-label="Cerrar simulación de trámite"
          >
            <X className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>

        {/* Barra de Ajustes Razonables Activos en este Trámite */}
        <div className="p-3.5 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center gap-2 text-xs font-bold text-amber-950">
          <span className="flex items-center gap-1 text-blue-950">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>Apoyos activos para <strong>{activeUser.nombres.split(' ')[0]}</strong>:</span>
          </span>

          {hasTiempoExtendido && (
            <span className="px-2 py-0.5 rounded-full bg-white border border-amber-300 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-blue-700" />
              Tiempo extendido (45 min)
            </span>
          )}

          {hasAcompanante && activeUser.personaApoyo?.nombre && (
            <span className="px-2 py-0.5 rounded-full bg-white border border-amber-300 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-blue-700" />
              Tutor autorizado ({activeUser.personaApoyo.nombre.split(' ')[0]})
            </span>
          )}

          <span className="px-2 py-0.5 rounded-full bg-white border border-amber-300 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Lenguaje Claro activado
          </span>
        </div>

        {/* Contenido del Trámite */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 text-slate-800">
          
          {enviado ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 border-2 border-emerald-500 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div className="space-y-1">
                <h3 className="text-2xl font-black text-slate-900">
                  ¡Postulación Enviada con Éxito!
                </h3>
                <p className="text-sm text-slate-700 font-medium max-w-md mx-auto">
                  Tu solicitud ha sido registrada con el código <strong>TR-BECA-2026-9812</strong> y los ajustes de accesibilidad han sido notificados a la Dirección de Bienestar Estudiantil.
                </p>
              </div>

              <div className="p-4 bg-slate-100 rounded-xl max-w-md mx-auto text-left text-xs space-y-2 border border-slate-300">
                <p><strong>Postulante:</strong> {activeUser.nombres}</p>
                <p><strong>Cédula:</strong> {activeUser.cedula}</p>
                <p><strong>Carnet CONADIS:</strong> {activeUser.carnetNumero || 'Ficha en revisión'}</p>
                <p><strong>Modalidad de entrevista:</strong> Con adaptaciones ({activeUser.formatoInstrucciones})</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEnviado(false);
                  onClose();
                }}
                className="touch-target-min px-6 py-3 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-extrabold text-sm"
              >
                Volver a la Ficha de Usuario
              </button>
            </div>
          ) : (
            <form onSubmit={handleFinalizar} className="space-y-5">
              
              <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-blue-950 text-sm">
                    Requisitos Simplificados (Lenguaje Claro)
                  </h3>
                  <button
                    type="button"
                    onClick={handleReadTramite}
                    className="text-xs font-bold text-blue-800 flex items-center gap-1 hover:underline"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Escuchar</span>
                  </button>
                </div>
                <ul className="text-xs text-blue-950 space-y-1 font-medium list-disc list-inside">
                  <li>No necesitas subir copias físicas ni notariadas: tu carnet CONADIS ya fue verificado automáticamente.</li>
                  <li>Tienes derecho a tiempo extendido durante toda la evaluación académica.</li>
                  <li>Si requieres tutor o acompañante presencial, el aula ya cuenta con acceso autorizado.</li>
                </ul>
              </div>

              {/* Justificación o requerimiento */}
              <div className="space-y-1.5">
                <label htmlFor="input-justificacion" className="block text-sm font-extrabold text-slate-900">
                  ¿Para qué utilizarás la ayuda técnica o beca universitaria? <span className="text-rose-700">— Obligatorio</span>
                </label>
                <p id="justificacion-help" className="text-xs text-slate-700 font-medium">
                  💡 Explica brevemente qué herramientas o gastos necesitas cubrir (ej. transporte accesible, software lector de pantalla, medicamentos o libros).
                </p>
                <textarea
                  id="input-justificacion"
                  rows={3}
                  required
                  minLength={20}
                  value={justificacion}
                  onChange={(e) => { setJustificacion(e.target.value); setJustificacionTouched(true); }}
                  aria-invalid={Boolean(justificacionError)}
                  aria-describedby={justificacionError ? 'justificacion-error' : 'justificacion-help'}
                  placeholder="Ej. Requiero cubrir transporte accesible adaptado y la renovación de la licencia de lector de pantalla para mis clases de derecho."
                  className="w-full p-3 rounded-xl border-2 border-slate-300 focus:border-blue-700 focus:ring-4 focus:ring-blue-200 text-sm font-medium"
                />
                {justificacionError && <p id="justificacion-error" role="alert" className="text-sm font-semibold text-rose-700">{justificacionError}</p>}
              </div>

              {/* Confirmación rápida */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-300 flex items-start gap-3">
                <input
                  type="checkbox"
                  id="check-confirmar"
                  required
                  checked={confirmado}
                  onChange={(e) => setConfirmado(e.target.checked)}
                  aria-required="true"
                  className="mt-1 w-5 h-5 rounded border-2 border-blue-600 text-blue-700"
                />
                <label htmlFor="check-confirmar" className="text-xs text-slate-800 font-bold select-none cursor-pointer">
                  Confirmo que deseo postular con los apoyos de accesibilidad configurados en mi ficha ciudadana de TrámiteClaro.
                </label>
              </div>

              {/* Botón de Enviar */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="touch-target-min px-4 py-2.5 rounded-xl border-2 border-slate-300 font-bold text-xs text-slate-700 hover:bg-slate-100"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="touch-target-min px-6 py-3 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-extrabold text-sm shadow-md"
                >
                  Enviar Postulación Accesible
                </button>
              </div>

            </form>
          )}

        </div>

      </div>
    </div>
  );
}
