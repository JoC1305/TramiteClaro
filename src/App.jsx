import React, { useState } from 'react';
import { AccessibilityProvider, useAccessibility } from './context/AccessibilityContext';
import { UserProvider, useUser } from './context/UserContext';
import { Header } from './components/Header';
import { UserSelectorModal } from './components/UserSelectorModal';
import { DashboardTramites } from './components/DashboardTramites';
import { TramiteFlow } from './components/TramiteFlow';
import { StepNavigation } from './components/StepNavigation';
import { UserProfileCard } from './components/UserProfileCard';
import { DisabilityForm } from './components/DisabilityForm';
import { ReasonableAccommodationsForm } from './components/ReasonableAccommodationsForm';
import { ProfileSummary } from './components/ProfileSummary';
import { Keyboard, AlertTriangle, ArrowLeft, UserCheck } from 'lucide-react';
import { TRAMITES_CATALOGO } from './data/tramitesData';
import { SessionStart } from './components/SessionStart';
import { AccessibilityMenu } from './components/AccessibilityMenu';

const VALID_VIEWS = ['dashboard', 'tramite', 'ficha'];
const VALID_FICHA_STEPS = [1, 2, 3, 4];

function MainApp() {
  // Vistas principales de TrámiteClaro:
  // 'dashboard': Catálogo general de trámites con buscador inteligente y glosario
  // 'tramite': Proceso guiado del trámite seleccionado (Requisitos -> OCR -> Formulario + IA -> Resumen -> Certificado PDF)
  // 'ficha': Ficha Ciudadana de Inclusión y Accesibilidad
  const [currentView, setCurrentView] = useState('session');
  const [selectedTramite, setSelectedTramite] = useState(TRAMITES_CATALOGO[0]);
  const [fichaStep, setFichaStep] = useState(1);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const { endUserSession, isRemoteMode } = useUser();
  const { resetAccessibility } = useAccessibility();

  const handleStartTramite = (tramite) => {
    setSelectedTramite(tramite);
    setCurrentView('tramite');
  };

  if (!hasSession) {
    return (
      <>
        <SessionStart onStart={() => { setCurrentView('dashboard'); setHasSession(true); }} />
        <AccessibilityMenu />
      </>
    );
  }

  const isInvalidView =
    !VALID_VIEWS.includes(currentView) ||
    (currentView === 'tramite' && !selectedTramite);

  const isInvalidFichaStep =
    currentView === 'ficha' && !VALID_FICHA_STEPS.includes(fichaStep);

  return (
    <div className="min-h-screen flex flex-col transition-colors duration-200">

      {/* 1. Encabezado Oficial Institucional */}
      <Header
        currentView={currentView}
        onNavigate={(view) => setCurrentView(view)}
        onLogout={() => {
          endUserSession();
          resetAccessibility();
          setHasSession(false);
          setCurrentView('session');
          setSelectedTramite(TRAMITES_CATALOGO[0]);
          setFichaStep(1);
        }}
      />

      {/* 2. Contenido Principal */}
      <main id="main-content" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">

        {/* ESTADO VACÍO / ERROR SI LA VISTA NO EXISTE O FALTA EL TRÁMITE (Punto 8) */}
        {isInvalidView && (
          <section
            role="alert"
            aria-labelledby="view-not-found-heading"
            className="max-w-2xl mx-auto my-8 bg-white rounded-3xl border-2 border-amber-400 p-8 text-center space-y-5 shadow-sm"
          >
            <div className="w-16 h-16 rounded-2xl bg-amber-100 border-2 border-amber-300 text-amber-800 flex items-center justify-center mx-auto" aria-hidden="true">
              <AlertTriangle className="w-9 h-9" />
            </div>
            <div className="space-y-2">
              <h1 id="view-not-found-heading" className="text-2xl font-black text-slate-900">
                No encontramos la sección que buscas
              </h1>
              <p className="text-sm text-slate-700 font-medium leading-relaxed">
                {currentView === 'tramite' && !selectedTramite
                  ? 'No hay ningún trámite seleccionado en este momento. Elige uno desde el catálogo para comenzar.'
                  : 'La vista solicitada no existe o ya no está disponible. Puedes volver al catálogo principal sin perder tus preferencias de accesibilidad.'}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCurrentView('dashboard')}
                className="touch-target-min w-full sm:w-auto px-6 py-3 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm flex items-center justify-center gap-2 shadow-sm focus:ring-4 focus:ring-amber-400"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Volver al Catálogo de Trámites</span>
              </button>
              <button
                type="button"
                onClick={() => { setFichaStep(1); setCurrentView('ficha'); }}
                className="touch-target-min w-full sm:w-auto px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 text-slate-900 font-bold text-sm flex items-center justify-center gap-2"
              >
                <UserCheck className="w-4 h-4" aria-hidden="true" />
                <span>Ir a Mi Ficha de Inclusión</span>
              </button>
            </div>
          </section>
        )}

        {/* VISTA 1: CATÁLOGO Y BUSCADOR DE TRÁMITES */}
        {currentView === 'dashboard' && (
          <DashboardTramites
            onSelectTramite={handleStartTramite}
          />
        )}

        {/* VISTA 2: TRÁMITE GUIADO PASO A PASO */}
        {currentView === 'tramite' && selectedTramite && (
          <TramiteFlow
            key={selectedTramite.id}
            tramite={selectedTramite}
            onBackToCatalog={() => setCurrentView('dashboard')}
          />
        )}

        {/* VISTA 3: FICHA DE INCLUSIÓN Y ACCESIBILIDAD CIUDADANA */}
        {currentView === 'ficha' && (
          <div className="space-y-6">
            <StepNavigation
              currentStep={fichaStep}
              onSelectStep={(step) => setFichaStep(step)}
            />

            {isInvalidFichaStep && (
              <section
                role="alert"
                className="bg-white rounded-3xl border-2 border-amber-400 p-6 text-center space-y-4"
              >
                <p className="text-base font-black text-slate-900">
                  El paso seleccionado de la ficha no existe.
                </p>
                <button
                  type="button"
                  onClick={() => setFichaStep(1)}
                  className="touch-target-min px-5 py-2.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm"
                >
                  Volver al paso 1 de mi ficha
                </button>
              </section>
            )}

            {fichaStep === 1 && (
              <UserProfileCard
                onStartFicha={() => setFichaStep(2)}
                onOpenUserModal={() => setIsUserModalOpen(true)}
              />
            )}

            {fichaStep === 2 && (
              <DisabilityForm
                onNextStep={() => setFichaStep(3)}
                onGoToStep={(s) => setFichaStep(s)}
              />
            )}

            {fichaStep === 3 && (
              <ReasonableAccommodationsForm
                onPrevStep={() => setFichaStep(2)}
                onNextStep={() => setFichaStep(4)}
              />
            )}

            {fichaStep === 4 && (
              <ProfileSummary
                onEditStep={(s) => setFichaStep(s)}
                onOpenDemoTramite={() => setCurrentView('dashboard')}
              />
            )}
          </div>
        )}

      </main>

      {/* 3. Pie de Página Institucional con Equipo de Desarrollo Oficial */}
      <footer className="bg-slate-900 text-slate-300 border-t-2 border-slate-800 py-10 px-4 mt-12 transition-colors">
        <div className="max-w-7xl mx-auto space-y-6">

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-slate-800 text-xs">
            <div className="space-y-1">
              <span className="font-black text-white text-base tracking-tight block">
                TrámiteClaro — Asistente Accesible para Trámites Públicos
              </span>
              <p className="text-slate-300 font-medium">
                Asistente ciudadano diseñado para guiar trámites públicos y universitarios paso a paso con accesibilidad universal.
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <span className="flex items-center gap-1.5 text-slate-300 font-semibold">
                <Keyboard className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span>Atajos: <kbd className="bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700 text-slate-100">Alt + A</kbd> Accesibilidad • <kbd className="bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700 text-slate-100">Alt + B</kbd> Buscar • <kbd className="bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700 text-slate-100">Alt + R</kbd> Restablecer</span>
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-300">
            <div>
              <span className="font-bold text-slate-100 block sm:inline">Equipo de Desarrollo: </span>
              <span><strong>Fernández Zambrano José Carlos</strong> (Líder, Analista) • <strong>Borja Roldán Vielka Katherine</strong> (Desarrollador) • <strong>Loor Muñoz José Andrés</strong> (Tester)</span>
            </div>

            <div className="text-[11px] text-slate-400">
              Inspirado en los portales públicos de Soto del Real y gob.mx
            </div>
          </div>

        </div>
      </footer>

      {/* 4. Modales Globales */}
      <AccessibilityMenu />

      {!isRemoteMode && <UserSelectorModal
        isOpen={isUserModalOpen}
        onClose={() => setIsUserModalOpen(false)}
        onUserChanged={() => {
          setCurrentView('dashboard');
          setSelectedTramite(TRAMITES_CATALOGO[0]);
          setFichaStep(1);
        }}
      />}

    </div>
  );
}

export default function App() {
  return (
    <AccessibilityProvider>
      <UserProvider>
        <MainApp />
      </UserProvider>
    </AccessibilityProvider>
  );
}
