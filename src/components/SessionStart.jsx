import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  UserPlus,
  LogIn,
  Eye,
  EyeOff,
  Accessibility,
  Volume2,
  VolumeX,
  Keyboard,
  MessageSquare,
  Phone,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Sparkles
} from 'lucide-react';
import { useUser } from '../context/UserContext';
import { useAccessibility } from '../context/AccessibilityContext';

export function SessionStart({ onStart }) {
  const { users, switchUser, createUser, resetPassword } = useUser();
  const {
    applyPreferences,
    isMenuOpen,
    setIsMenuOpen,
    isSpeaking,
    speakText,
    stopSpeech,
    playSoundAlert,
    announceToScreenReader
  } = useAccessibility();

  const [applyA11y, setApplyA11y] = useState(true);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [cedula, setCedula] = useState('');
  const [phone, setPhone] = useState('');
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [recoveryMessage, setRecoveryMessage] = useState('');
  const [registerFieldErrors, setRegisterFieldErrors] = useState({});

  // Estado de Verificación en Dos Pasos Accesible sin CAPTCHA visual (RF-21)
  const [authStep, setAuthStep] = useState('credentials'); // 'credentials' | 'otp'
  const [pendingUser, setPendingUser] = useState(null);
  const [otpChannel, setOtpChannel] = useState('voice'); // 'voice' | 'sms'
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpStatusMsg, setOtpStatusMsg] = useState('');
  const [audioCaptchaVerified, setAudioCaptchaVerified] = useState(false);

  const otpInputRef = useRef(null);
  const emailInputRef = useRef(null);

  const RequiredDot = () => (
    <span aria-hidden="true" className="ml-1.5 inline-block h-2 w-2 rounded-full bg-red-600 align-middle" />
  );

  const validateRegisterField = (field, value) => {
    if (field === 'name' || field === 'surname') {
      if (!value.trim()) return 'Este campo es obligatorio.';
      if (!/^[\p{L} ]+$/u.test(value)) return 'Usa solo letras y espacios; puedes incluir tildes y ñ.';
      if (value.trim().length < 2) return 'Escribe al menos 2 letras.';
    }
    if (field === 'cedula' && !/^\d{10}$/.test(value)) return 'Escribe exactamente 10 números, sin espacios ni guiones.';
    return '';
  };

  const updateRegisterField = (field, value, setter) => {
    setter(value);
    setRegisterFieldErrors((previous) => ({ ...previous, [field]: validateRegisterField(field, value) }));
  };

  // Generar código OTP de 6 dígitos (RF-21)
  const generateNewOtp = (channel, userObj) => {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(code);
    setOtpInput('');
    setError('');
    setAudioCaptchaVerified(true);

    const spacedDigits = code.split('').join(', ');
    if (channel === 'voice') {
      const msg = `Código de verificación por voz generado. Tu código de seis dígitos es: ${spacedDigits}. Repito: ${spacedDigits}.`;
      setOtpStatusMsg(`Código enviado por lectura de voz. Tu código de verificación es: ${code}`);
      playSoundAlert('otp');
      // Forzamos la lectura del código OTP cuando el usuario elige el canal de voz
      speakText(msg, { force: true, rate: 0.82 });
      announceToScreenReader(`Verificación en dos pasos activa. Canal de voz seleccionado. Código generado listo para ingresar.`, 'polite');
    } else {
      const maskedPhone = userObj?.telefono ? `***${userObj.telefono.slice(-4)}` : 'teléfono registrado';
      setOtpStatusMsg(`SMS enviado al número ${maskedPhone}. Código recibido: ${code}`);
      playSoundAlert('otp');
      announceToScreenReader(`Código OTP enviado por SMS al ${maskedPhone}. El código de verificación es ${spacedDigits}.`, 'polite');
    }
  };

  // Al pasar al paso OTP, mover foco automáticamente al campo del código (WCAG 2.4.3 / RF-21)
  useEffect(() => {
    if (authStep === 'otp') {
      setTimeout(() => {
        otpInputRef.current?.focus();
      }, 80);
    }
  }, [authStep]);

  const handleQuickFillProfile = (demoUser) => {
    setRecoveryMode(false);
    setRecoveryMessage('');
    setMode('login');
    setAuthStep('credentials');
    setEmail(demoUser.correo);
    setPassword(demoUser.contrasena || '123456');
    setError('');
    announceToScreenReader(`Credenciales de demostración cargadas para ${demoUser.perfilTitulo}: ${demoUser.nombres}. Pulsa Iniciar sesión para pasar a la verificación en dos pasos.`, 'polite');
  };

  const handleSubmitCredentials = (event) => {
    event.preventDefault();
    setError('');

    if (recoveryMode) {
      const knownUser = users.find((item) => item.correo?.toLowerCase() === email.trim().toLowerCase());
      if (!knownUser) {
        setError('No encontramos una cuenta con ese correo. Revísalo e inténtalo de nuevo.');
        playSoundAlert('error');
        return;
      }
      if (!recoveryMessage) {
        setRecoveryMessage(`En esta demostración, el código de recuperación es 123456.`);
        announceToScreenReader('Código de recuperación generado para esta demostración. Usa 123456.', 'polite');
        return;
      }
      if (recoveryCode !== '123456' || newPassword.length < 6) {
        setError('Ingresa el código 123456 y una contraseña de al menos 6 caracteres.');
        playSoundAlert('error');
        return;
      }
      resetPassword(email, newPassword);
      setRecoveryMode(false);
      setRecoveryMessage('Contraseña actualizada. Ya puedes iniciar sesión.');
      setRecoveryCode('');
      setNewPassword('');
      setPassword('');
      announceToScreenReader('Contraseña actualizada. Ya puedes iniciar sesión.', 'polite');
      return;
    }

    if (mode === 'register') {
      const normalizedPhone = phone.replace(/[\s()-]/g, '');
      const nextFieldErrors = {
        name: validateRegisterField('name', name),
        surname: validateRegisterField('surname', surname),
        cedula: validateRegisterField('cedula', cedula)
      };
      setRegisterFieldErrors(nextFieldErrors);
      const firstInvalid = Object.keys(nextFieldErrors).find((field) => nextFieldErrors[field]);
      if (firstInvalid) document.getElementById(`register-${firstInvalid}`)?.focus();
      if (
        firstInvalid ||
        (phone && !/^(?:0\d{9}|\+593\d{9})$/.test(normalizedPhone)) ||
        !/^\S+@\S+\.\S+$/.test(email) ||
        password.length < 6
      ) {
        setError('Revisa los datos. Completa los campos obligatorios y verifica el formato del teléfono si lo ingresaste.');
        playSoundAlert('error');
        announceToScreenReader('Error en el registro. Revisa los campos obligatorios.', 'assertive');
        return;
      }
      const result = createUser({
        nombres: `${name.trim()} ${surname.trim()}`,
        cedula,
        telefono: normalizedPhone,
        correo: email,
        contrasena: password
      });
      if (!result.ok) {
        setError(result.message);
        playSoundAlert('error');
        return;
      }
      setPendingUser(result.user);
      setAuthStep('otp');
      generateNewOtp('sms', result.user);
      return;
    }

    const matchedUser = users.find(
      (item) =>
        item.correo?.toLowerCase() === email.trim().toLowerCase() &&
        (item.contrasena || '123456') === password
    );

    if (!matchedUser) {
      setError('No encontramos una cuenta con ese correo y contraseña. Verifica los datos o usa una cuenta de prueba.');
      playSoundAlert('error');
      announceToScreenReader('Credenciales incorrectas. Verifica tu correo y contraseña.', 'assertive');
      emailInputRef.current?.focus();
      return;
    }

    // Pasar a Paso 2: Verificación en Dos Pasos Accesible sin CAPTCHA visual (RF-21)
    setPendingUser(matchedUser);
    const preferredChannel = matchedUser.perfilCodigo === 'U3' ? 'voice' : 'sms';
    setOtpChannel(preferredChannel);
    setAuthStep('otp');
    generateNewOtp(preferredChannel, matchedUser);
  };

  const handleSwitchOtpChannel = (channel) => {
    setOtpChannel(channel);
    generateNewOtp(channel, pendingUser);
    otpInputRef.current?.focus();
  };

  const handleRepeatVoiceOtp = () => {
    if (!generatedOtp) return;
    const spacedDigits = generatedOtp.split('').join(', ');
    speakText(`Repitiendo tu código de verificación: ${spacedDigits}.`, { force: true, rate: 0.8 });
  };

  const handleVerifyOtp = (event) => {
    event.preventDefault();
    if (otpInput.trim() !== generatedOtp) {
      setError('El código OTP no coincide. Revisa los 6 dígitos o solicita escuchar el código nuevamente.');
      playSoundAlert('error');
      announceToScreenReader('Código OTP incorrecto. El foco regresó al campo de código para que puedas corregirlo.', 'assertive');
      otpInputRef.current?.focus();
      return;
    }

    stopSpeech();
    if (pendingUser) {
      switchUser(pendingUser.id);
      if (applyA11y && pendingUser.a11yPreferences) {
        applyPreferences(pendingUser.a11yPreferences);
      }
    }
    playSoundAlert('success');
    announceToScreenReader('Verificación en dos pasos exitosa. Ingresando al panel principal de TrámiteClaro.', 'polite');
    onStart();
  };

  return (
    <main id="main-content" className="min-h-screen bg-slate-50 flex flex-col">
      {/* Enlace de salto al contenido principal (WCAG 2.4.1) */}
      <a
        href="#session-form-section"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-3 focus:bg-amber-400 focus:text-black focus:font-extrabold focus:rounded-xl focus:shadow-xl focus:outline-none focus:ring-4 focus:ring-blue-600"
      >
        Saltar al formulario de acceso
      </a>

      {/* Encabezado Institucional de INICIO */}
      <header className="bg-white border-b-2 border-slate-200">
        <div className="max-w-6xl mx-auto w-full px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div aria-hidden="true" className="w-12 h-12 rounded-2xl bg-blue-800 text-white flex items-center justify-center font-black text-xl">
              TC
            </div>
            <div>
              <p className="text-2xl font-black tracking-tight text-blue-900">
                Trámite<span className="text-teal-600">Claro</span>
              </p>
              <p className="text-xs text-slate-700 font-bold">
                Asistente accesible para trámites públicos y universitarios
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                isSpeaking
                  ? stopSpeech()
                  : speakText(
                      'Bienvenido a TrámiteClaro. Aquí puedes iniciar sesión de forma segura sin Captcha visual usando verificación en dos pasos por voz o SMS, o crear una cuenta nueva. Pulsa Alt más A para abrir el menú de accesibilidad.',
                      { force: true }
                    )
              }
              className="touch-target-min px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 text-slate-900 font-bold text-sm flex items-center gap-2"
              aria-label={isSpeaking ? 'Detener explicación de la página de inicio' : 'Escuchar explicación de la página de inicio'}
            >
              {isSpeaking ? <VolumeX className="w-5 h-5" aria-hidden="true" /> : <Volume2 className="w-5 h-5 text-blue-800" aria-hidden="true" />}
              <span className="hidden sm:inline">{isSpeaking ? 'Detener' : 'Escuchar'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className={`touch-target-min px-3 py-2 rounded-xl font-black text-sm flex items-center gap-2 border-2 ${
                isMenuOpen ? 'bg-amber-400 text-black border-black' : 'bg-blue-800 text-white border-blue-950'
              }`}
              aria-haspopup="dialog"
              aria-expanded={isMenuOpen}
              aria-controls="accessibility-drawer"
            >
              <Accessibility className="w-5 h-5" aria-hidden="true" />
              <span>Accesibilidad</span>
            </button>
          </div>
        </div>
      </header>

      {/* Cuerpo Principal: Bienvenida INICIO + Formulario de Acceso / 2FA (RF-21) */}
      <div className="flex-1 max-w-6xl w-full mx-auto px-5 py-8 sm:py-10 grid lg:grid-cols-[0.95fr_1.05fr] gap-8 items-start">
        {/* Columna Izquierda: INICIO — Propuesta de valor + Acceso rápido perfiles U1, U2, U3 */}
        <section className="space-y-5" aria-labelledby="session-title">
          <span className="inline-flex items-center gap-2 rounded-full bg-blue-100 border border-blue-200 px-3.5 py-1.5 text-xs font-black text-blue-950 uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-blue-800" aria-hidden="true" /> Acceso seguro y accesible
          </span>

          <h1 id="session-title" className="text-3xl sm:text-4xl font-black text-slate-950 leading-tight">
            Haz tus trámites públicos y universitarios paso a paso y sin barreras
          </h1>

          <p className="text-base text-slate-700 max-w-xl leading-relaxed font-medium">
            TrámiteClaro adapta cada pantalla a tus necesidades: lenguaje claro, pictogramas, dictado por voz, compatibilidad total con lectores de pantalla y descarga de certificados en PDF accesible.
          </p>

          {/* 3 pilares clave de accesibilidad en INICIO */}
          <ul className="grid sm:grid-cols-3 gap-3 text-xs" aria-label="Características principales de accesibilidad">
            <li className="bg-white border-2 border-slate-200 rounded-2xl p-3.5 space-y-1">
              <Sparkles className="w-5 h-5 text-blue-700" aria-hidden="true" />
              <p className="font-black text-slate-900">Lenguaje claro</p>
              <p className="text-slate-600">Pictogramas, glosario y ayuda paso a paso.</p>
            </li>
            <li className="bg-white border-2 border-slate-200 rounded-2xl p-3.5 space-y-1">
              <Keyboard className="w-5 h-5 text-teal-700" aria-hidden="true" />
              <p className="font-black text-slate-900">100% teclado</p>
              <p className="text-slate-600">Atajos rápidos, foco visible y compatibilidad con lector de pantalla.</p>
            </li>
            <li className="bg-white border-2 border-slate-200 rounded-2xl p-3.5 space-y-1">
              <Volume2 className="w-5 h-5 text-amber-700" aria-hidden="true" />
              <p className="font-black text-slate-900">Acceso por Voz o SMS</p>
              <p className="text-slate-600">Verificación por audio o mensaje, sin pruebas de imágenes.</p>
            </li>
          </ul>

          {/* Perfiles de demostración precargados (U1, U2, U3) para evaluación rápida */}
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-slate-900">
                Perfiles de demostración disponibles (clave: <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 font-mono">123456</kbd>)
              </h2>
            </div>
            <div className="grid gap-2">
              {users.slice(0, 3).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleQuickFillProfile(u)}
                  className="touch-target-min w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-blue-50 border-2 border-slate-200 hover:border-blue-500 transition-all flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-2xl shrink-0" aria-hidden="true">{u.avatar}</span>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-blue-950 truncate">{u.perfilTitulo}</p>
                      <p className="text-xs text-slate-700 font-medium truncate">{u.nombres} · {u.correo}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-black text-blue-800 shrink-0 underline">Usar</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Columna Derecha: Formulario de Inicio de Sesión / Registro / Paso 2 OTP (RF-21) */}
        <section id="session-form-section" aria-label="Acceso y verificación en dos pasos">
          {authStep === 'credentials' ? (
            <form
              onSubmit={handleSubmitCredentials}
              className="bg-white rounded-3xl border-2 border-slate-200 shadow-lg p-5 sm:p-7 space-y-5"
              aria-describedby={error ? 'session-error' : 'session-help'}
              noValidate
            >
              <div>
                <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Acceso a TrámiteClaro">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'login'}
                    onClick={() => { setMode('login'); setError(''); setRecoveryMode(false); setRecoveryMessage(''); }}
                    className={`touch-target-min rounded-xl border-2 font-black flex items-center justify-center gap-2 ${
                      mode === 'login' ? 'bg-blue-800 text-white border-blue-900' : 'bg-white text-slate-800 border-slate-300'
                    }`}
                  >
                    <LogIn className="w-4 h-4" aria-hidden="true" /> Iniciar sesión
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'register'}
                    onClick={() => { setMode('register'); setError(''); setRecoveryMode(false); setRecoveryMessage(''); }}
                    className={`touch-target-min rounded-xl border-2 font-black flex items-center justify-center gap-2 ${
                      mode === 'register' ? 'bg-blue-800 text-white border-blue-900' : 'bg-white text-slate-800 border-slate-300'
                    }`}
                  >
                    <UserPlus className="w-4 h-4" aria-hidden="true" /> Registrarme
                  </button>
                </div>

                <h2 className="text-xl font-black text-slate-900 mt-5">
                  {recoveryMode ? 'Recuperar contraseña' : mode === 'login' ? 'Entra a tu cuenta (Paso 1 de 2)' : 'Crea tu cuenta ciudadana'}
                </h2>
                <p id="session-help" className="text-sm text-slate-600 mt-1">
                  {mode === 'login'
                    ? 'Luego confirmaremos tu identidad con un código OTP por voz o SMS, sin CAPTCHA visual.'
                    : 'Completa tus datos para guardar tu perfil y preferencias de accesibilidad.'}
                </p>
              </div>

              {mode === 'register' && (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="register-name" className="block text-sm font-bold text-slate-900">
                      Nombres<RequiredDot />
                    </label>
                    <input
                      id="register-name"
                      autoComplete="given-name"
                      required
                      value={name}
                      onChange={(e) => updateRegisterField('name', e.target.value, setName)}
                      aria-invalid={Boolean(registerFieldErrors.name)}
                      className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300"
                      placeholder="Ej. María Fernanda"
                    />
                    {registerFieldErrors.name && <p role="alert" className="text-sm font-semibold text-rose-700">{registerFieldErrors.name}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="register-surname" className="block text-sm font-bold text-slate-900">
                      Apellidos<RequiredDot />
                    </label>
                    <input
                      id="register-surname"
                      autoComplete="family-name"
                      required
                      value={surname}
                      onChange={(e) => updateRegisterField('surname', e.target.value, setSurname)}
                      aria-invalid={Boolean(registerFieldErrors.surname)}
                      className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300"
                      placeholder="Ej. Pérez López"
                    />
                    {registerFieldErrors.surname && <p role="alert" className="text-sm font-semibold text-rose-700">{registerFieldErrors.surname}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="register-cedula" className="block text-sm font-bold text-slate-900">
                      Cédula de identidad<RequiredDot />
                    </label>
                    <input
                      id="register-cedula"
                      inputMode="numeric"
                      autoComplete="off"
                      required
                      maxLength={10}
                      value={cedula}
                      onChange={(e) => updateRegisterField('cedula', e.target.value.replace(/\D/g, '').slice(0, 10), setCedula)}
                      aria-invalid={Boolean(registerFieldErrors.cedula)}
                      className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300"
                      aria-describedby="cedula-help"
                      placeholder="10 dígitos sin guiones"
                    />
                    <p id="cedula-help" className="text-xs text-slate-600">
                      La usamos para asociar tu ficha de accesibilidad.
                    </p>
                    {registerFieldErrors.cedula && <p role="alert" className="text-sm font-semibold text-rose-700">{registerFieldErrors.cedula}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="login-email" className="block text-sm font-bold text-slate-900">
                      Correo electrónico<RequiredDot />
                    </label>
                    <input
                      ref={emailInputRef}
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300"
                      placeholder="nombre@correo.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="register-phone" className="block text-sm font-bold text-slate-900">
                      Número de teléfono <span className="font-normal text-slate-600">(para código OTP por SMS)</span>
                    </label>
                    <input
                      id="register-phone"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/[^\d+\s()-]/g, '').slice(0, 18))}
                      className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300"
                      placeholder="Ej. 0991234567"
                    />
                  </div>
                </>
              )}

              {mode === 'login' && (
                <div className="space-y-1.5">
                  <label htmlFor="login-email" className="block text-sm font-bold text-slate-900">
                    Correo electrónico<RequiredDot />
                  </label>
                  <input
                    ref={emailInputRef}
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setRecoveryMessage(''); setRecoveryCode(''); }}
                    className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300"
                    placeholder="sofia.mendoza@universidad.edu.ec"
                  />
                </div>
              )}

              {!(mode === 'login' && recoveryMode) && <div className="space-y-1.5">
                <label htmlFor="login-password" className="block text-sm font-bold text-slate-900">
                  Contraseña {mode === 'register' && '(al menos 6 caracteres)'}<RequiredDot />
                </label>
                <div className="flex gap-2">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    required
                    minLength={mode === 'register' ? 6 : undefined}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="touch-target-min flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border-2 border-slate-300"
                    placeholder="••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="touch-target-min px-3 rounded-xl border-2 border-slate-300"
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
                  </button>
                </div>
              </div>}

              {mode === 'login' && recoveryMode && recoveryMessage && (
                <>
                  <p role="status" className="rounded-xl border-2 border-amber-400 bg-amber-50 p-3 text-sm font-semibold text-amber-950">{recoveryMessage}</p>
                  <div className="space-y-1.5">
                    <label htmlFor="recovery-code" className="block text-sm font-bold text-slate-900">Código de recuperación</label>
                    <input id="recovery-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={recoveryCode} onChange={(event) => setRecoveryCode(event.target.value.replace(/\D/g, '').slice(0, 6))} className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300" />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="new-password" className="block text-sm font-bold text-slate-900">Nueva contraseña (mínimo 6 caracteres)</label>
                    <input id="new-password" type="password" autoComplete="new-password" minLength={6} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300" />
                  </div>
                </>
              )}

              <label className="flex gap-3 items-start p-3 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyA11y}
                  onChange={(event) => setApplyA11y(event.target.checked)}
                  className="w-5 h-5 mt-0.5 accent-blue-800"
                />
                <span className="text-sm font-semibold text-slate-800">
                  Aplicar automáticamente las preferencias de accesibilidad guardadas en mi perfil
                </span>
              </label>

              {error && (
                <div id="session-error" role="alert" className="p-3.5 rounded-xl bg-rose-50 border-2 border-rose-500 text-rose-950 font-bold text-sm flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="touch-target-min w-full px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-base flex items-center justify-center gap-2 shadow-md focus:ring-4 focus:ring-amber-400"
              >
                <span>{recoveryMode ? (recoveryMessage ? 'Actualizar contraseña' : 'Generar código de recuperación') : mode === 'login' ? 'Continuar a Verificación 2FA' : 'Crear cuenta y verificar'}</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>
              {mode === 'login' && authStep === 'credentials' && (
                <button type="button" className="touch-target-min w-full text-blue-800 underline font-bold" onClick={() => { setRecoveryMode((value) => !value); setRecoveryMessage(''); setRecoveryCode(''); setNewPassword(''); setError(''); }}>
                  {recoveryMode ? 'Volver al inicio de sesión' : '¿Olvidaste tu contraseña? Recuperarla'}
                </button>
              )}

              <p className="text-xs text-center text-slate-600 font-medium">
                Verificación protegida por voz o SMS, sin desafíos visuales.
              </p>
            </form>
          ) : (
            /* ============================================================
               PASO 2: VERIFICACIÓN EN DOS PASOS ACCESIBLE POR VOZ O SMS (RF-21)
               ============================================================ */
            <form
              onSubmit={handleVerifyOtp}
              className="bg-white rounded-3xl border-2 border-blue-700 shadow-lg p-5 sm:p-7 space-y-5"
              aria-labelledby="otp-heading"
              aria-describedby="otp-description"
              noValidate
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-950 border border-emerald-300 text-xs font-black">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <span>Verificación segura por voz o SMS</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    setAuthStep('credentials');
                    setError('');
                  }}
                  className="touch-target-min px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 flex items-center gap-1"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Volver
                </button>
              </div>

              <div className="space-y-1">
                <h2 id="otp-heading" className="text-xl font-black text-slate-900 flex items-center gap-2">
                  <KeyRound className="w-6 h-6 text-blue-800" aria-hidden="true" />
                  <span>Verificación en dos pasos (Paso 2 de 2)</span>
                </h2>
                <p id="otp-description" className="text-sm text-slate-700 font-medium">
                  Hola <strong>{pendingUser?.nombres}</strong>. Elige cómo recibir tu código OTP de 6 dígitos para confirmar tu acceso de forma 100% autónoma y sin desafíos visuales.
                </p>
              </div>

              {/* Selector de canal accesible: Voz vs SMS */}
              <div className="space-y-2">
                <span id="otp-channel-label" className="block text-xs font-black uppercase tracking-wider text-slate-800">
                  Elige el método de verificación accesible:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="radiogroup" aria-labelledby="otp-channel-label">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={otpChannel === 'voice'}
                    onClick={() => handleSwitchOtpChannel('voice')}
                    className={`touch-target-min p-3.5 rounded-2xl border-2 text-left flex items-center gap-3 transition-all ${
                      otpChannel === 'voice'
                        ? 'bg-blue-800 text-white border-blue-950 ring-4 ring-blue-200'
                        : 'bg-slate-50 text-slate-900 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <Volume2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                    <div>
                      <span className="block text-sm font-black">Código OTP por Voz</span>
                      <span className={`block text-xs ${otpChannel === 'voice' ? 'text-blue-100' : 'text-slate-600'}`}>
                        Lectura auditiva dígito por dígito
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={otpChannel === 'sms'}
                    onClick={() => handleSwitchOtpChannel('sms')}
                    className={`touch-target-min p-3.5 rounded-2xl border-2 text-left flex items-center gap-3 transition-all ${
                      otpChannel === 'sms'
                        ? 'bg-blue-800 text-white border-blue-950 ring-4 ring-blue-200'
                        : 'bg-slate-50 text-slate-900 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <MessageSquare className="w-6 h-6 shrink-0" aria-hidden="true" />
                    <div>
                      <span className="block text-sm font-black">Código OTP por SMS</span>
                      <span className={`block text-xs ${otpChannel === 'sms' ? 'text-blue-100' : 'text-slate-600'}`}>
                        Mensaje al celular registrado
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Aviso accesible del código enviado (alternativa auditiva + soporte demostración) */}
              <div
                role="status"
                aria-live="polite"
                className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-400 text-amber-950 space-y-2.5"
              >
                <div className="flex items-start gap-2.5">
                  <Phone className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-xs sm:text-sm font-bold">{otpStatusMsg}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleRepeatVoiceOtp}
                    className="touch-target-min px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs border-2 border-amber-700 flex items-center gap-1.5"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    <span>Escuchar código por voz nuevamente</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => generateNewOtp(otpChannel, pendingUser)}
                    className="touch-target-min px-3.5 py-2 rounded-xl bg-white hover:bg-amber-100 text-amber-950 font-bold text-xs border-2 border-amber-400 flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                    <span>Generar nuevo código</span>
                  </button>
                </div>
              </div>

              {/* Campo de ingreso OTP */}
              <div className="space-y-1.5">
                <label htmlFor="otp-code-input" className="block text-sm font-black text-slate-900">
                  Ingresa el código OTP de 6 dígitos<RequiredDot />
                </label>
                <input
                  ref={otpInputRef}
                  id="otp-code-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'otp-error' : 'otp-help'}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Ej. 482910"
                  className="touch-target-min w-full px-4 py-3.5 rounded-2xl border-2 border-slate-400 focus:border-blue-700 focus:ring-4 focus:ring-blue-200 font-mono text-2xl tracking-[0.4em] text-center font-black"
                />
                <p id="otp-help" className="text-xs text-slate-600 font-medium">
                  Puedes escribir o pegar los 6 dígitos usando únicamente el teclado.
                </p>
              </div>

              {error && (
                <div id="otp-error" role="alert" className="p-3.5 rounded-xl bg-rose-50 border-2 border-rose-500 text-rose-950 font-bold text-sm flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="touch-target-min w-full px-6 py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-base flex items-center justify-center gap-2 shadow-md focus:ring-4 focus:ring-amber-400"
              >
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                <span>Verificar código e ingresar al panel</span>
              </button>
            </form>
          )}
        </section>
      </div>

      <footer className="py-4 px-5 text-center text-xs text-slate-600 border-t border-slate-200 bg-white">
        TrámiteClaro · Tus preferencias de accesibilidad se guardan en este dispositivo.
      </footer>
    </main>
  );
}
