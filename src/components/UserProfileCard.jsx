import React from 'react';
import { 
  UserCheck, 
  GraduationCap, 
  Mail, 
  Phone, 
  MapPin, 
  ShieldAlert, 
  CheckCircle2, 
  ArrowRight, 
  Users, 
  FileEdit, 
  Sparkles,
  Volume2
} from 'lucide-react';
import { useUser } from '../context/UserContext';
import { useAccessibility } from '../context/AccessibilityContext';

export function UserProfileCard({ onStartFicha, onOpenUserModal }) {
  const { activeUser } = useUser();
  const { speakText, isSpeaking, stopSpeech } = useAccessibility();

  const isFichaComplete = activeUser.tieneDiscapacidad && activeUser.consentimiento;

  const handleReadProfile = () => {
    if (isSpeaking) {
      stopSpeech();
    } else {
      speakText(`Perfil de usuario: ${activeUser.nombres}. Estudiante de ${activeUser.carrera} en ${activeUser.universidad}. Estado de ficha: ${isFichaComplete ? 'Ficha de accesibilidad completa' : 'Ficha de accesibilidad pendiente'}.`);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Banner de Bienvenida */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white p-6 sm:p-8 rounded-3xl shadow-lg border-2 border-blue-950 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-800/80 border border-blue-400 text-amber-300 text-xs font-black uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Sistema Ciudadano Accesible</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
            Bienvenido(a), {activeUser.nombres.split(' ')[0]}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 font-medium max-w-xl">
            Gestiona tus trámites universitarios y públicos sin barreras burocráticas. Personaliza tus apoyos y preferencias de accesibilidad para una experiencia adaptada a ti.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto shrink-0">
          <button
            type="button"
            onClick={handleReadProfile}
            className="touch-target-min px-4 py-3 rounded-xl bg-blue-800 hover:bg-blue-700 border border-blue-400 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all"
            aria-label="Escuchar presentación del perfil"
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

      {/* Tarjeta Principal de Información del Usuario */}
      <div className="bg-white rounded-3xl border-2 border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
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
                  {isFichaComplete ? 'Ficha de Accesibilidad Registrada' : 'Ficha Pendiente de Completar'}
                </span>
              </div>
              <p className="text-sm text-slate-700 font-semibold mt-0.5">
                Cédula de Identidad: <span className="font-mono text-slate-900">{activeUser.cedula}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Datos Académicos y de Contacto */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <GraduationCap className="w-4 h-4 text-blue-700" />
              <span>Institución Académica</span>
            </div>
            <p className="text-sm font-black text-slate-900">
              {activeUser.universidad}
            </p>
            <p className="text-xs text-slate-700 font-semibold">
              {activeUser.carrera}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <Mail className="w-4 h-4 text-blue-700" />
              <span>Correo Institucional</span>
            </div>
            <p className="text-sm font-black text-slate-900 truncate">
              {activeUser.correo}
            </p>
            <p className="text-xs text-slate-700 font-semibold flex items-center gap-1">
              <Phone className="w-3.5 h-3.5" />
              <span>{activeUser.telefono}</span>
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <MapPin className="w-4 h-4 text-blue-700" />
              <span>Ubicación</span>
            </div>
            <p className="text-sm font-black text-slate-900">
              {activeUser.ciudad}
            </p>
            <p className="text-xs text-emerald-700 font-bold">
              ✓ Cuenta institucional verificada
            </p>
          </div>
        </div>

        {/* Estado de la Ficha de Inclusión y Accesibilidad */}
        <div className="p-6 rounded-2xl bg-blue-50/70 border-2 border-blue-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <UserCheck className="w-6 h-6 text-blue-800" />
              <h3 className="text-lg font-black text-blue-950">
                {isFichaComplete ? 'Ficha de Inclusión Activa' : 'Completa tu Ficha de Inclusión'}
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 font-medium max-w-xl">
              {isFichaComplete 
                ? `Tienes registrado: Condición de discapacidad (${activeUser.tiposDiscapacidad.join(', ')}), ${activeUser.porcentajeDiscapacidad}% y carnet ${activeUser.carnetNumero || 'registrado'}. Puedes actualizarla en cualquier momento.`
                : 'Registra tu condición de discapacidad, carnet CONADIS/MSP y apoyos razonables requeridos para que tus trámites se adapten automáticamente.'}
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

    </div>
  );
}
