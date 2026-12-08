import React, { useState } from 'react';
import { 
  CheckCircle2, 
  Sparkles, 
  Edit3, 
  Printer, 
  Sliders, 
  ArrowRight, 
  FileCheck, 
  Eye, 
  Clock, 
  Users, 
  ShieldCheck, 
  GraduationCap, 
  Volume2, 
  ExternalLink,
  Award
} from 'lucide-react';
import { useUser } from '../context/UserContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { DISABILITY_TYPES, REASONABLE_ACCOMMODATIONS, FORMAT_OPTIONS } from '../data/mockUsers';

export function ProfileSummary({ onEditStep, onOpenDemoTramite }) {
  const { activeUser } = useUser();
  const { applyPreferences, speakText, isSpeaking, stopSpeech } = useAccessibility();
  const [appliedFeedback, setAppliedFeedback] = useState(false);

  const formatTitle = FORMAT_OPTIONS.find(f => f.id === activeUser.formatoInstrucciones)?.title || 'Texto en Lenguaje Claro';

  const handleApplyUserPreferences = () => {
    // Calcular preferencias óptimas en base a su perfil
    const prefs = {
      textSize: activeUser.tiposDiscapacidad?.includes('visual') ? 'large' : 'normal',
      theme: activeUser.apoyosRequeridos?.includes('alto_contraste_default') ? 'high-contrast' : 'standard',
      spacing: activeUser.tiposDiscapacidad?.includes('cognitiva') || activeUser.apoyosRequeridos?.includes('tiempo_extendido'),
      plainLanguage: true,
      focusHighlight: true
    };

    applyPreferences(prefs);
    setAppliedFeedback(true);
    setTimeout(() => setAppliedFeedback(false), 4000);
  };

  const handleReadSummary = () => {
    if (isSpeaking) {
      stopSpeech();
    } else {
      speakText(`Resumen de perfil accesible para ${activeUser.nombres}. Condición de discapacidad registrada: ${activeUser.tieneDiscapacidad === 'si' ? 'Sí, con porcentaje de ' + (activeUser.porcentajeDiscapacidad || 'no especificado') + ' por ciento' : 'No registra discapacidad'}. Formato preferido: ${formatTitle}.`);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Banner de Éxito / Confirmación */}
      <div 
        role="region"
        aria-label="Confirmación de guardado de ficha accesible"
        className="p-5 sm:p-6 rounded-2xl bg-emerald-50 border-3 border-emerald-500 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3.5">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h1 className="text-2xl font-black text-emerald-950">
              ¡Ficha de Accesibilidad Guardada con Éxito!
            </h1>
            <p className="text-sm font-semibold text-emerald-900 mt-1">
              Los datos están sincronizados en el sistema y disponibles para tus trámites universitarios y públicos.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReadSummary}
            className="touch-target-min px-4 py-2.5 rounded-xl bg-white hover:bg-emerald-100 border-2 border-emerald-400 font-bold text-xs text-emerald-950 flex items-center gap-2 transition-all shadow-xs"
            aria-label="Escuchar resumen del perfil en voz alta"
          >
            <Volume2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            <span>{isSpeaking ? 'Detener Voz' : 'Escuchar Resumen'}</span>
          </button>
        </div>
      </div>

      {/* Tarjeta de Aplicación Rápida de Preferencias */}
      <div className="p-5 rounded-2xl bg-blue-900 text-white shadow-md flex flex-col md:flex-row items-center justify-between gap-4 border-2 border-blue-950">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" aria-hidden="true" />
            <h2 className="text-lg font-black tracking-tight">
              Adaptar TrámiteClaro a este Perfil
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-blue-100 font-medium">
            Aplica de forma inmediata los modos de alto contraste, texto ampliado y foco reforzado recomendados para este usuario.
          </p>
        </div>

        <button
          type="button"
          onClick={handleApplyUserPreferences}
          className="touch-target-min px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-sm flex items-center gap-2 shrink-0 shadow-md transition-all focus:ring-4 focus:ring-amber-200"
        >
          <Sliders className="w-4 h-4" aria-hidden="true" />
          <span>{appliedFeedback ? '✓ ¡Ajustes Aplicados!' : 'Aplicar Preferencias del Perfil'}</span>
        </button>
      </div>

      {/* DETALLES DE LA FICHA EN TARJETAS ACCESIBLES */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Tarjeta 1: Datos Personales y Discapacidad */}
        <section aria-labelledby="card-personal-title" className="bg-white p-6 rounded-2xl border-2 border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b-2 border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <span className="text-2xl" role="img" aria-label="Avatar">{activeUser.avatar || '👤'}</span>
              <div>
                <h2 id="card-personal-title" className="text-lg font-black text-slate-900">
                  {activeUser.nombres}
                </h2>
                <p className="text-xs text-slate-700 font-medium">
                  Cédula: <strong>{activeUser.cedula}</strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onEditStep(2)}
              className="touch-target-min px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-xs font-bold text-blue-800 flex items-center gap-1.5"
              title="Modificar datos de condición de discapacidad"
            >
              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Editar</span>
            </button>
          </div>

          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Condición de Discapacidad:
              </dt>
              <dd className="font-extrabold text-base text-slate-900 mt-0.5">
                {activeUser.tieneDiscapacidad === 'si' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-950 border border-amber-300">
                    Registra condición de discapacidad
                  </span>
                ) : activeUser.tieneDiscapacidad === 'no' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-900">
                    No registra discapacidad
                  </span>
                ) : (
                  <span className="text-slate-700 italic">No especificado</span>
                )}
              </dd>
            </div>

            {activeUser.tieneDiscapacidad === 'si' && (
              <>
                <div>
                  <dt className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Tipos de Discapacidad:
                  </dt>
                  <dd className="flex flex-wrap gap-1.5 mt-1">
                    {activeUser.tiposDiscapacidad && activeUser.tiposDiscapacidad.length > 0 ? (
                      activeUser.tiposDiscapacidad.map(tId => {
                        const t = DISABILITY_TYPES.find(d => d.id === tId);
                        return (
                          <span key={tId} className="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-900 font-extrabold text-xs border border-blue-200">
                            {t ? t.name : tId}
                          </span>
                        );
                      })
                    ) : (
                      <span className="text-slate-700">Ninguno seleccionado</span>
                    )}
                  </dd>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <dt className="text-xs font-bold text-slate-700">Porcentaje:</dt>
                    <dd className="font-black text-lg text-slate-900">
                      {activeUser.porcentajeDiscapacidad ? `${activeUser.porcentajeDiscapacidad}%` : 'No registrado'}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-bold text-slate-700">Carnet CONADIS / MSP:</dt>
                    <dd className="font-black text-sm text-slate-900 truncate">
                      {activeUser.carnetNumero || 'No registrado'}
                    </dd>
                  </div>
                </div>

                {activeUser.descripcionDiscapacidad && (
                  <div>
                    <dt className="text-xs font-bold text-slate-700">Detalle específico:</dt>
                    <dd className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-200 mt-1">
                      {activeUser.descripcionDiscapacidad}
                    </dd>
                  </div>
                )}
              </>
            )}

            <div className="border-t border-slate-200 pt-3 flex items-center gap-2 text-xs text-slate-700">
              <GraduationCap className="w-4 h-4 text-blue-700" />
              <span>{activeUser.universidad}</span>
            </div>
          </dl>
        </section>

        {/* Tarjeta 2: Ajustes Razonables y Apoyos */}
        <section aria-labelledby="card-accommodations-title" className="bg-white p-6 rounded-2xl border-2 border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b-2 border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-teal-600" aria-hidden="true" />
              <h2 id="card-accommodations-title" className="text-lg font-black text-slate-900">
                Ajustes Razonables y Apoyos
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onEditStep(3)}
              className="touch-target-min px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-xs font-bold text-blue-800 flex items-center gap-1.5"
              title="Modificar ajustes razonables y preferencias"
            >
              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Editar</span>
            </button>
          </div>

          <dl className="space-y-3.5 text-sm">
            <div>
              <dt className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Formato preferido para instrucciones:
              </dt>
              <dd className="font-black text-base text-blue-950 mt-1 flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-blue-600" />
                <span>{formatTitle}</span>
              </dd>
            </div>

            <div>
              <dt className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Apoyos requeridos para trámites:
              </dt>
              <dd className="space-y-1.5 mt-1.5">
                {activeUser.apoyosRequeridos && activeUser.apoyosRequeridos.length > 0 ? (
                  activeUser.apoyosRequeridos.map(accId => {
                    const acc = REASONABLE_ACCOMMODATIONS.find(a => a.id === accId);
                    return (
                      <div key={accId} className="flex items-center gap-2 text-xs font-bold text-slate-900 bg-slate-50 p-2 rounded-lg border border-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                        <span>{acc ? acc.label : accId}</span>
                      </div>
                    );
                  })
                ) : (
                  <span className="text-xs text-slate-700 italic">No ha seleccionado apoyos adicionales</span>
                )}
              </dd>
            </div>

            {/* Persona de Apoyo */}
            <div className="border-t border-slate-200 pt-3">
              <dt className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Persona de Apoyo / Contacto de Confianza:
              </dt>
              <dd className="text-xs text-slate-900 mt-1">
                {activeUser.personaApoyo?.nombre ? (
                  <div className="bg-blue-50/70 p-2.5 rounded-xl border border-blue-200 space-y-1">
                    <p className="font-extrabold text-sm text-blue-950">
                      {activeUser.personaApoyo.nombre}
                    </p>
                    <p className="text-xs text-slate-700">
                      Relación: <strong>{activeUser.personaApoyo.parentesco || 'Acompañante'}</strong> | Tel: <strong>{activeUser.personaApoyo.telefono}</strong>
                    </p>
                  </div>
                ) : (
                  <span className="text-slate-700 italic">No registró contacto de apoyo</span>
                )}
              </dd>
            </div>

            {/* Consentimiento */}
            <div className="pt-2 flex items-center gap-2 text-xs font-bold text-emerald-800">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Consentimiento informado firmado electrónicamente</span>
            </div>
          </dl>
        </section>
      </div>

      {/* SECCIÓN DE ACCESO A TRÁMITES INSTITUCIONALES */}
      <div className="bg-linear-to-r from-blue-50 to-teal-50 border-2 border-blue-300 p-6 rounded-2xl shadow-sm flex flex-col md:flex-row items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Award className="w-6 h-6 text-blue-700" aria-hidden="true" />
            <h2 className="text-lg font-black text-blue-950">
              Trámites Disponibles con tus Ajustes de Accesibilidad
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-700 font-medium">
            Tus adaptaciones registradas (formato, tiempo extendido y lectura) se aplicarán automáticamente al gestionar tus solicitudes académicas y ciudadanas.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto shrink-0">
          <button
            type="button"
            onClick={onOpenDemoTramite}
            className="touch-target-min w-full md:w-auto px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md transition-all focus:ring-4 focus:ring-amber-400"
          >
            <span>Ir al Catálogo de Trámites</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Botones de pie */}
      <div className="p-4 bg-slate-100 rounded-2xl border-2 border-slate-300 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => window.print()}
          className="touch-target-min px-4 py-2.5 rounded-xl bg-white hover:bg-slate-200 border-2 border-slate-300 text-slate-800 font-bold text-xs flex items-center gap-2 shadow-xs"
        >
          <Printer className="w-4 h-4" aria-hidden="true" />
          <span>Imprimir Ficha Accesible</span>
        </button>

        <p className="text-xs text-slate-700 font-semibold">
          Última actualización: {activeUser.fechaActualizacion ? new Date(activeUser.fechaActualizacion).toLocaleString() : 'Reciente'}
        </p>
      </div>

    </div>
  );
}
