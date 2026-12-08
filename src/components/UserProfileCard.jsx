import React from 'react';
import {
  UserCheck,
  GraduationCap,
  Mail,
  Phone,
  MapPin,
  CheckCircle2,
  ArrowRight,
  Users,
  Sparkles,
  Volume2,
  History,
  Clock,
  FileText
} from 'lucide-react';
import { useUser } from '../context/UserContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { TRAMITES_CATALOGO } from '../data/tramitesData';

export function UserProfileCard({ onStartFicha, onOpenUserModal }) {
  const { activeUser } = useUser();
  const { speakText, isSpeaking, stopSpeech } = useAccessibility();

  const isFichaComplete = activeUser.tieneDiscapacidad && activeUser.consentimiento;
  const historial = Array.isArray(activeUser.tramitesHistorial) ? activeUser.tramitesHistorial : [];
  const ultimosTramites = historial.slice(0, 3);

  const handleReadProfile = () => {
    if (isSpeaking) {
      stopSpeech();
    } else {
      const histMsg = historial.length > 0
        ? `Has completado ${historial.length} trámite${historial.length > 1 ? 's' : ''}. El último fue ${historial[0].tramiteTitulo}.`
        : 'Aún no has completado ningún trámite.';
      speakText(
        `Perfil de usuario: ${activeUser.nombres}. Estudiante de ${activeUser.carrera} en ${activeUser.universidad}. ` +
        `Estado de ficha: ${isFichaComplete ? 'Ficha de accesibilidad completa.' : 'Ficha de accesibilidad pendiente.'} ${histMsg}`
      );
    }
  };

  return (
    <div className="space-y-6">

      {/* ── Banner de bienvenida ─────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white p-6 sm:p-8 rounded-3xl shadow-lg border-2 border-blue-950 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-800/80 border border-blue-400 text-amber-300 text-xs font-black uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sistema Ciudadano Accesible</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
            Bienvenido(a), {activeUser.nombres.split(' ')[0]}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 font-medium max-w-xl">
            Gestiona tus trámites universitarios y públicos sin barreras burocráticas.
            Personaliza tus apoyos y preferencias de accesibilidad para una experiencia adaptada a ti.
          </p>

          {/* Conteo rápido de trámites en el banner */}
          {historial.length > 0 && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-black mt-1">
              <History className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{historial.length} trámite{historial.length > 1 ? 's' : ''} completado{historial.length > 1 ? 's' : ''}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto shrink-0">
          <button
            type="button"
            onClick={handleReadProfile}
            className="touch-target-min px-4 py-3 rounded-xl bg-blue-800 hover:bg-blue-700 border border-blue-400 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all"
            aria-label="Escuchar presentación del perfil en voz alta"
          >
            <Volume2 className="w-4 h-4 text-amber-300" aria-hidden="true" />
            <span>{isSpeaking ? 'Detener Voz' : 'Escuchar Perfil'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenUserModal}
            className="touch-target-min px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs flex items-center justify-center gap-2 shadow-md transition-all focus:ring-4 focus:ring-amber-200"
          >
            <Users className="w-4 h-4" aria-hidden="true" />
            <span>Cambiar Usuario de Prueba</span>
          </button>
        </div>
      </div>

      {/* ── Tarjeta principal de información ────────────────────────────────── */}
      <div className="bg-white rounded-3xl border-2 border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">

        {/* Nombre y estado de ficha */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-slate-100 pb-6">
          <div className="flex items-center gap-4">
            <span className="text-5xl p-2 bg-slate-100 rounded-2xl border border-slate-200" role="img" aria-label="Avatar de usuario">
              {activeUser.avatar || '👤'}
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                  {activeUser.nombres}
                </h2>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-black border ${
                  isFichaComplete
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                    : 'bg-amber-100 text-amber-950 border-amber-300'
                }`}>
                  {isFichaComplete ? 'Ficha Registrada' : 'Ficha Pendiente'}
                </span>
              </div>
              <p className="text-sm text-slate-700 font-semibold mt-0.5">
                Cédula: <span className="font-mono text-slate-900">{activeUser.cedula}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Datos académicos y de contacto */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <GraduationCap className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>Institución Académica</span>
            </div>
            <p className="text-sm font-black text-slate-900">{activeUser.universidad}</p>
            <p className="text-xs text-slate-700 font-semibold">{activeUser.carrera}</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <Mail className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>Correo Institucional</span>
            </div>
            <p className="text-sm font-black text-slate-900 truncate">{activeUser.correo}</p>
            <p className="text-xs text-slate-700 font-semibold flex items-center gap-1">
              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{activeUser.telefono}</span>
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <MapPin className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>Ubicación</span>
            </div>
            <p className="text-sm font-black text-slate-900">{activeUser.ciudad}</p>
            <p className="text-xs text-emerald-700 font-bold">✓ Cuenta institucional verificada</p>
          </div>
        </div>

        {/* Estado de la ficha de inclusión */}
        <div className="p-5 rounded-2xl bg-blue-50/70 border-2 border-blue-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <UserCheck className="w-6 h-6 text-blue-800" aria-hidden="true" />
              <h3 className="text-lg font-black text-blue-950">
                {isFichaComplete ? 'Ficha de Inclusión Activa' : 'Completa tu Ficha de Inclusión'}
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 font-medium max-w-xl">
              {isFichaComplete
                ? `Registrado: ${activeUser.tiposDiscapacidad?.join(', ') || 'discapacidad'}, ${activeUser.porcentajeDiscapacidad || '—'}% · Carnet: ${activeUser.carnetNumero || 'registrado'}. Puedes actualizarla en cualquier momento.`
                : 'Registra tu condición de discapacidad, carnet CONADIS/MSP y apoyos razonables para que tus trámites se adapten automáticamente.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onStartFicha}
            className="touch-target-min w-full md:w-auto px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md transition-all shrink-0 focus:ring-4 focus:ring-amber-400"
          >
            <span>{isFichaComplete ? 'Editar Ficha Accesible' : 'Registrar Ficha de Accesibilidad'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* ── Tarjeta de historial de trámites ────────────────────────────────── */}
      <section aria-labelledby="historial-ficha-heading" className="bg-white rounded-3xl border-2 border-slate-200 shadow-sm p-6 sm:p-8 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-blue-700" aria-hidden="true" />
            <h2 id="historial-ficha-heading" className="text-lg font-black text-slate-900">
              Mis Trámites Completados
            </h2>
          </div>
          <span className={`px-2.5 py-1 rounded-full text-xs font-black border ${
            historial.length > 0
              ? 'bg-emerald-100 text-emerald-900 border-emerald-200'
              : 'bg-slate-100 text-slate-700 border-slate-200'
          }`}>
            {historial.length} en total
          </span>
        </div>

        {historial.length === 0 ? (
          /* Estado vacío — mensaje amigable */
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 border-2 border-slate-200 flex items-center justify-center" aria-hidden="true">
              <FileText className="w-7 h-7 text-slate-400" />
            </div>
            <p className="text-sm font-black text-slate-700">Todavía no has completado ningún trámite</p>
            <p className="text-xs text-slate-500 font-medium max-w-xs">
              Cuando finalices un trámite desde el Catálogo, aparecerá aquí con su código y fecha.
            </p>
          </div>
        ) : (
          <ul className="space-y-3" aria-label="Listado de trámites completados">
            {ultimosTramites.map((entry) => (
              <li
                key={entry.id}
                className="flex items-center gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 hover:border-blue-300 transition-all"
              >
                {/* Pictograma del trámite */}
                <span className="text-2xl shrink-0 w-10 h-10 flex items-center justify-center bg-white rounded-xl border border-slate-200 shadow-sm" aria-hidden="true">
                  {entry.tramitePictograma || '📄'}
                </span>

                {/* Info */}
                <div className="flex-1 min-w-0 space-y-0.5">
                  <p className="text-sm font-black text-slate-900 truncate">{entry.tramiteTitulo}</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] text-slate-500 font-semibold flex items-center gap-1">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      {new Date(entry.fechaCompletado).toLocaleDateString('es-EC', {
                        day: '2-digit', month: 'short', year: 'numeric'
                      })}
                    </span>
                    <code className="text-[11px] font-mono text-blue-800 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
                      {entry.comprobanteCodigo}
                    </code>
                  </div>
                </div>

                {/* Badge completado */}
                <span className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-black border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                  Completado
                </span>
              </li>
            ))}

            {/* Si hay más de 3, mostrar enlace al dashboard */}
            {historial.length > 3 && (
              <li className="text-center pt-1">
                <p className="text-xs text-slate-500 font-semibold">
                  +{historial.length - 3} más · Ve al <strong>Catálogo de Trámites</strong> para ver el historial completo y descargar PDFs.
                </p>
              </li>
            )}
          </ul>
        )}
      </section>

    </div>
  );
}
