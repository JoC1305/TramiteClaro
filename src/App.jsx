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
import { Keyboard, ShieldCheck, Users, FileText, CheckCircle2 } from 'lucide-react';
import { TRAMITES_CATALOGO } from './data/tramitesData';
import { SessionStart } from './components/SessionStart';
import { AccessibilityMenu } from './components/AccessibilityMenu';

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
  const { endUserSession } = useUser();
  const { resetAccessibility } = useAccessibility();

  const handleStartTramite = (tramite) => {
    setSelectedTramite(tramite);
    setCurrentView('tramite');
  };

  if (!hasSession) return <><SessionStart onStart={() => { setCurrentView('dashboard'); setHasSession(true); }} /><AccessibilityMenu /></>;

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
        
        {/* VISTA 1: CATÁLOGO Y BUSCADOR DE TRÁMITES (RF-03, RF-13, RF-14, RF-15) */}
        {currentView === 'dashboard' && (
          <DashboardTramites 
            onSelectTramite={handleStartTramite}
          />
        )}

        {/* VISTA 2: TRÁMITE GUIADO PASO A PASO (RF-05 a RF-12, RF-16 a RF-20, RF-23 a RF-27) */}
        {currentView === 'tramite' && selectedTramite && (
          <TramiteFlow 
            tramite={selectedTramite}
            onBackToCatalog={() => setCurrentView('dashboard')}
          />
        )}

        {/* VISTA 3: FICHA DE INCLUSIÓN Y ACCESIBILIDAD CIUDADANA */}
        {currentView === 'ficha' && (
          <div className="space-y-6">
            
            {/* Navegación y progreso de la ficha */}
            <StepNavigation 
              currentStep={fichaStep} 
              onSelectStep={(step) => setFichaStep(step)} 
            />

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
              <p className="text-slate-400 font-medium">
                Diseñado bajo pautas de accesibilidad WCAG 2.1 / 2.2 (AA y AAA) y directrices de Accesibilidad Cognitiva W3C.
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <span className="flex items-center gap-1.5 text-slate-400 font-semibold">
                <Keyboard className="w-4 h-4 text-amber-400" />
                <span>Atajos: <kbd className="bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700 text-slate-200">Alt + A</kbd> Accesibilidad • <kbd className="bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700 text-slate-200">Alt + B</kbd> Buscar • <kbd className="bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700 text-slate-200">Alt + R</kbd> Restablecer</span>
              </span>
            </div>
          </div>

          {/* Equipo Oficial de Desarrollo y Créditos */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
            <div>
              <span className="font-bold text-slate-200 block sm:inline">Equipo de Desarrollo: </span>
              <span><strong>Fernández Zambrano José Carlos</strong> (Líder, Analista) • <strong>Borja Roldán Vielka Katherine</strong> (Desarrollador) • <strong>Loor Muñoz José Andrés</strong> (Tester)</span>
            </div>

            <div className="text-[11px] text-slate-700">
              Inspirado en los portales públicos de Soto del Real y gob.mx
            </div>
          </div>

        </div>
      </footer>

      {/* 4. Modales Globales */}
      <AccessibilityMenu />

      <UserSelectorModal
        isOpen={isUserModalOpen}
        onClose={() => setIsUserModalOpen(false)}
        onUserChanged={() => {
          setCurrentView('dashboard');
          setSelectedTramite(TRAMITES_CATALOGO[0]);
          setFichaStep(1);
        }}
      />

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
