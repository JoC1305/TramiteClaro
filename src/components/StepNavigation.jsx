import React from 'react';
import { 
  UserCheck, 
  FileBadge, 
  SlidersHorizontal, 
  ClipboardCheck, 
  CheckCircle2,
  ChevronRight
} from 'lucide-react';
import { useUser } from '../context/UserContext';

export const STEPS = [
  {
    id: 1,
    key: 'profile',
    title: '1. Perfil Inicial',
    shortTitle: 'Perfil',
    desc: 'Datos del usuario registrado'
  },
  {
    id: 2,
    key: 'disability',
    title: '2. Condición de Discapacidad',
    shortTitle: 'Discapacidad',
    desc: 'Tipos, porcentaje y carnet'
  },
  {
    id: 3,
    key: 'accommodations',
    title: '3. Ajustes y Apoyos',
    shortTitle: 'Apoyos',
    desc: 'Preferencias y adaptaciones'
  },
  {
    id: 4,
    key: 'summary',
    title: '4. Resumen y Confirmación',
    shortTitle: 'Resumen',
    desc: 'Vista previa accesible'
  }
];

export function StepNavigation({ currentStep, onSelectStep }) {
  const { activeUser } = useUser();

  // Determinar el estado de cada paso para mostrar retroalimentación accesible
  const getStepStatus = (stepId) => {
    if (stepId === 1) return 'completed';
    if (stepId === 2) {
      return activeUser.tieneDiscapacidad ? 'completed' : 'pending';
    }
    if (stepId === 3) {
      return activeUser.consentimiento ? 'completed' : 'pending';
    }
    if (stepId === 4) {
      return (activeUser.tieneDiscapacidad && activeUser.consentimiento) ? 'ready' : 'in-progress';
    }
    return 'pending';
  };

  return (
    <nav 
      aria-label="Progreso y navegación de formularios"
      className="bg-white border-2 border-slate-200 rounded-2xl shadow-sm p-2 sm:p-3 mb-6"
    >
      <ol className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {STEPS.map((step) => {
          const isActive = currentStep === step.id;
          const status = getStepStatus(step.id);
          const isCompleted = status === 'completed';

          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onSelectStep(step.id)}
                aria-current={isActive ? 'step' : undefined}
                className={`w-full text-left p-3 rounded-xl border-2 transition-all flex flex-col justify-between min-h-[76px] ${
                  isActive
                    ? 'border-blue-700 bg-blue-50/80 shadow-md ring-2 ring-blue-300'
                    : isCompleted
                    ? 'border-emerald-300 bg-emerald-50/40 hover:bg-emerald-50 text-slate-800'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50/60 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span className={`text-xs font-black uppercase tracking-wider ${
                    isActive ? 'text-blue-900' : isCompleted ? 'text-emerald-800' : 'text-slate-700'
                  }`}>
                    {step.title}
                  </span>

                  {isCompleted && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-label="Paso completado" />
                  )}
                </div>

                <div className="text-xs font-bold text-slate-900 mt-1 truncate">
                  {step.desc}
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
