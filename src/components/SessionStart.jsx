import React, { useState } from 'react';
import { ArrowRight, ShieldCheck, UserPlus, LogIn, Eye, EyeOff, Accessibility, Volume2, VolumeX, Users } from 'lucide-react';
import { useUser } from '../context/UserContext';
import { useAccessibility } from '../context/AccessibilityContext';

export function SessionStart({ onStart }) {
  const { users, activeUserId, switchUser, clearUserSessionData, createUser, resetPassword } = useUser();
  const { applyPreferences, resetAccessibility, isMenuOpen, setIsMenuOpen, isSpeaking, speakText, stopSpeech } = useAccessibility();
  const [applyA11y, setApplyA11y] = useState(true);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [cedula, setCedula] = useState('');
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [recoveryMessage, setRecoveryMessage] = useState('');
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [registerFieldErrors, setRegisterFieldErrors] = useState({});

  const RequiredDot = () => <span className="ml-1 text-slate-700">(obligatorio)</span>;

  const validateRegisterField = (field, value) => {
    if (field === 'name' || field === 'surname') {
      if (!value.trim()) return 'Este campo es obligatorio.';
      if (!/^[\p{L} ]+$/u.test(value)) return 'Usa solo letras y espacios; puedes incluir tildes y ñ.';
      if (value.trim().length < 2) return 'Escribe al menos 2 letras.';
    }
    if (field === 'cedula') {
      if (!/^\d{10}$/.test(value)) return 'Escribe exactamente 10 números, sin espacios ni guiones.';
    }
    return '';
  };

  const updateRegisterField = (field, value, setter) => {
    setter(value);
    setRegisterFieldErrors((previous) => ({ ...previous, [field]: validateRegisterField(field, value) }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (recoveryMode) {
      const knownUser = users.find((item) => item.correo?.toLowerCase() === email.trim().toLowerCase());
      if (!knownUser) { setError('No encontramos una cuenta con ese correo. Revisa la dirección ingresada.'); setRecoveryMessage(''); return; }
      if (recoveryMessage) {
        if (recoveryCode !== '123456' || newPassword.length < 6) { setError('Revisa el código de seis dígitos y escribe una nueva contraseña de al menos 6 caracteres.'); return; }
        resetPassword(email, newPassword);
        setError('');
        setRecoveryMode(false);
        setRecoveryMessage('Contraseña actualizada. Ahora puedes iniciar sesión con tu nueva contraseña.');
        setOtpSent(false);
        setPassword('');
        return;
      }
      setError('');
      setRecoveryMessage(`Enviamos un código de recuperación a ${knownUser.correo}. En esta demostración, usa 123456.`);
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
      if (firstInvalid || (phone && !/^(?:0\d{9}|\+593\d{9})$/.test(normalizedPhone)) || !/^\S+@\S+\.\S+$/.test(email) || password.length < 6) {
        setError('Revisa los datos. Completa los campos obligatorios y verifica el formato del teléfono si lo ingresaste.');
        return;
      }
      const result = createUser({ nombres: `${name.trim()} ${surname.trim()}`, cedula, telefono: normalizedPhone, correo: email, contrasena: password });
      if (!result.ok) { setError(result.message); return; }
      if (applyA11y && result.user.a11yPreferences) applyPreferences(result.user.a11yPreferences);
      else resetAccessibility();
      onStart();
      return;
    }
    const matchedUser = users.find((item) => item.correo?.toLowerCase() === email.trim().toLowerCase() && (item.contrasena ? item.contrasena === password : password === 'Demo123!'));
    if (otpSent) {
      const otpUser = users.find((item) => item.correo?.toLowerCase() === email.trim().toLowerCase() && (item.contrasena ? item.contrasena === password : password === 'Demo123!'));
      if (!otpUser || otp !== '123456') { setError('El código no coincide. Para esta demostración, ingresa 123456.'); return; }
      if (otpUser.id !== activeUserId) {
        clearUserSessionData(activeUserId);
        clearUserSessionData(otpUser.id);
      }
      switchUser(otpUser.id);
      if (applyA11y && otpUser.a11yPreferences) applyPreferences(otpUser.a11yPreferences);
      else resetAccessibility();
      onStart();
      return;
    }
    if (!matchedUser) {
      setError('No encontramos una cuenta con ese correo y contraseña. Verifica los datos o regístrate.');
      return;
    }
    setOtpSent(true);
    setError('');
    setRecoveryMessage(`Enviamos un código de verificación a ${matchedUser.correo}. Para esta demostración, ingresa 123456.`);
  };

  return (
    <main id="main-content" className="min-h-screen bg-slate-50 flex flex-col">
      <a href="#session-form" className="skip-link">Saltar al contenido principal</a>
      <header className="bg-white border-b-2 border-slate-200">
        <div className="max-w-6xl mx-auto w-full px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
          <div aria-hidden="true" className="w-12 h-12 rounded-2xl bg-blue-800 text-white flex items-center justify-center font-black text-xl">TC</div>
          <div>
            <p className="text-2xl font-black tracking-tight text-blue-900">Trámite<span className="text-teal-600">Claro</span></p>
            <p className="text-xs text-slate-700 font-bold">Asistente accesible de trámites públicos</p>
          </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => (isSpeaking ? stopSpeech() : speakText('Bienvenido a TrámiteClaro. Aquí puedes iniciar sesión con tu correo electrónico y contraseña o crear una cuenta nueva. Al ingresar podrás consultar trámites y personalizar la accesibilidad.'))} className="touch-target-min px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 text-slate-900 font-bold text-sm flex items-center gap-2" aria-label={isSpeaking ? 'Detener explicación de la página' : 'Escuchar explicación de la página'}>
              {isSpeaking ? <VolumeX className="w-5 h-5" aria-hidden="true" /> : <Volume2 className="w-5 h-5 text-blue-800" aria-hidden="true" />}<span className="hidden sm:inline">{isSpeaking ? 'Detener' : 'Escuchar'}</span>
            </button>
            <button type="button" onClick={() => setIsMenuOpen(!isMenuOpen)} className={`touch-target-min px-3 py-2 rounded-xl font-black text-sm flex items-center gap-2 border-2 ${isMenuOpen ? 'bg-amber-400 text-black border-black' : 'bg-blue-800 text-white border-blue-950'}`} aria-haspopup="dialog" aria-expanded={isMenuOpen} aria-controls="accessibility-drawer">
              <Accessibility className="w-5 h-5" aria-hidden="true" /><span>Accesibilidad</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 max-w-6xl w-full mx-auto px-5 py-8 sm:py-12 grid lg:grid-cols-[0.85fr_1.15fr] gap-8 items-center">
        <section className="space-y-5" aria-labelledby="session-title">
          <span className="inline-flex items-center gap-2 rounded-full bg-blue-100 border border-blue-200 px-3 py-2 text-sm font-bold text-blue-950">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" /> Acceso seguro y accesible
          </span>
          <h1 id="session-title" className="text-3xl sm:text-4xl font-black text-slate-950 leading-tight">Tu espacio para hacer trámites con claridad</h1>
          <p className="text-lg text-slate-700 max-w-xl">Inicia sesión con tu cuenta o regístrate para guardar tus datos y preferencias de accesibilidad.</p>
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-5 flex gap-4 items-start max-w-xl">
            <Users className="w-6 h-6 text-blue-800 shrink-0 mt-1" aria-hidden="true" />
            <p className="text-sm text-slate-700 leading-relaxed">Tus datos se guardan en este dispositivo para esta demostración. Puedes crear una cuenta para comenzar.</p>
          </div>
        </section>

        <form id="session-form" onSubmit={handleSubmit} className="bg-white rounded-3xl border-2 border-slate-200 shadow-lg p-5 sm:p-7 space-y-5" aria-describedby={error ? 'session-error' : 'session-help'}>
          <div>
            <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Acceso a TrámiteClaro">
              <button type="button" role="tab" aria-selected={mode === 'login'} onClick={() => { setMode('login'); setError(''); setRecoveryMode(false); setRecoveryMessage(''); setOtpSent(false); }} className={`touch-target-min rounded-xl border-2 font-black flex items-center justify-center gap-2 ${mode === 'login' ? 'bg-blue-800 text-white border-blue-900' : 'bg-white text-slate-800 border-slate-300'}`}><LogIn className="w-4 h-4" aria-hidden="true" /> Iniciar sesión</button>
              <button type="button" role="tab" aria-selected={mode === 'register'} onClick={() => { setMode('register'); setError(''); setRecoveryMode(false); setRecoveryMessage(''); setOtpSent(false); }} className={`touch-target-min rounded-xl border-2 font-black flex items-center justify-center gap-2 ${mode === 'register' ? 'bg-blue-800 text-white border-blue-900' : 'bg-white text-slate-800 border-slate-300'}`}><UserPlus className="w-4 h-4" aria-hidden="true" /> Registrarme</button>
            </div>
            <h2 className="text-xl font-black text-slate-900 mt-5">{mode === 'login' ? 'Entra a tu cuenta' : 'Crea tu cuenta'}</h2>
            <p id="session-help" className="text-sm text-slate-600 mt-1">{mode === 'login' ? 'Usa el correo y la contraseña de tu cuenta. La verificación en dos pasos enviará un código.' : 'Completa tus datos para guardar tu perfil en este dispositivo.'}</p>
            {mode === 'login' && <p className="mt-2 text-xs text-slate-600">Cuenta de demostración: jose.fernandez@universidad.edu.ec · contraseña: Demo123! · código de acceso: 123456.</p>}
          </div>

          {mode === 'register' && !recoveryMode && <>
            <div className="space-y-1.5"><label htmlFor="register-name" className="block text-sm font-bold text-slate-900">Nombres<RequiredDot /></label><input id="register-name" autoComplete="given-name" required value={name} onChange={(e) => updateRegisterField('name', e.target.value, setName)} aria-invalid={Boolean(registerFieldErrors.name)} aria-describedby={registerFieldErrors.name ? 'register-name-error' : undefined} className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300" placeholder="Ej. María Fernanda" />{registerFieldErrors.name && <p id="register-name-error" role="alert" className="text-sm font-semibold text-rose-700">{registerFieldErrors.name}</p>}</div>
            <div className="space-y-1.5"><label htmlFor="register-surname" className="block text-sm font-bold text-slate-900">Apellidos<RequiredDot /></label><input id="register-surname" autoComplete="family-name" required value={surname} onChange={(e) => updateRegisterField('surname', e.target.value, setSurname)} aria-invalid={Boolean(registerFieldErrors.surname)} aria-describedby={registerFieldErrors.surname ? 'register-surname-error' : undefined} className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300" placeholder="Ej. Pérez López" />{registerFieldErrors.surname && <p id="register-surname-error" role="alert" className="text-sm font-semibold text-rose-700">{registerFieldErrors.surname}</p>}</div>
            <div className="space-y-1.5"><label htmlFor="register-cedula" className="block text-sm font-bold text-slate-900">Cédula de identidad<RequiredDot /></label><input id="register-cedula" inputMode="numeric" autoComplete="off" required maxLength={10} value={cedula} onChange={(e) => updateRegisterField('cedula', e.target.value, setCedula)} aria-invalid={Boolean(registerFieldErrors.cedula)} aria-describedby={registerFieldErrors.cedula ? 'register-cedula-error' : 'cedula-help'} placeholder="10 dígitos" className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300" /><p id="cedula-help" className="text-xs text-slate-600">La usamos para asociar tu ficha de accesibilidad. Escribe los 10 números, sin guiones.</p>{registerFieldErrors.cedula && <p id="register-cedula-error" role="alert" className="text-sm font-semibold text-rose-700">{registerFieldErrors.cedula}</p>}</div>
            <div className="space-y-1.5"><label htmlFor="login-email" className="block text-sm font-bold text-slate-900">Correo electrónico<RequiredDot /></label><input id="login-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300" placeholder="nombre@correo.com" /></div>
            <div className="space-y-1.5"><label htmlFor="register-phone" className="block text-sm font-bold text-slate-900">Número de teléfono <span className="font-normal text-slate-600">(opcional)</span></label><input id="register-phone" type="tel" autoComplete="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^\d+\s()-]/g, '').slice(0, 18))} className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300" aria-describedby="phone-help" placeholder="Ej. 0991234567 o +593 991234567" /><p id="phone-help" className="text-xs text-slate-600">Aceptamos números locales o el prefijo internacional +593.</p></div>
          </>}

          {mode === 'login' && <div className="space-y-1.5"><label htmlFor="login-email" className="block text-sm font-bold text-slate-900">Correo electrónico<RequiredDot /></label><input id="login-email" type="email" autoComplete="username" required value={email} onChange={(e) => { setEmail(e.target.value); setOtpSent(false); setRecoveryMessage(''); }} className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300" placeholder="nombre@correo.com" /></div>}
          {mode === 'login' && !recoveryMode && !otpSent && <div className="space-y-1.5"><label htmlFor="login-password" className="block text-sm font-bold text-slate-900">Contraseña<RequiredDot /></label><div className="flex gap-2"><input id="login-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="touch-target-min flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border-2 border-slate-300" /><button type="button" onClick={() => setShowPassword((value) => !value)} className="touch-target-min px-3 rounded-xl border-2 border-slate-300" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>{showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}</button></div></div>}
          {mode === 'register' && <div className="space-y-1.5"><label htmlFor="register-password" className="block text-sm font-bold text-slate-900">Contraseña (al menos 6 caracteres)<RequiredDot /></label><input id="register-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300" /></div>}
          {otpSent && <div className="space-y-1.5"><label htmlFor="login-otp" className="block text-sm font-bold text-slate-900">Código de verificación — Obligatorio</label><input id="login-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300" aria-describedby="otp-help" /><p id="otp-help" className="text-xs text-slate-600">Código de seis dígitos enviado por correo. Demostración: 123456.</p></div>}
          {recoveryMode && <>
            <p className="text-sm text-slate-700">Escribe el correo asociado a tu cuenta y te enviaremos un código para crear una contraseña nueva.</p>
            {recoveryMessage && <><div className="space-y-1.5"><label htmlFor="recovery-code" className="block text-sm font-bold text-slate-900">Código de recuperación — Obligatorio</label><input id="recovery-code" required inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={recoveryCode} onChange={(e) => setRecoveryCode(e.target.value.replace(/\D/g, ''))} className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300" /></div><div className="space-y-1.5"><label htmlFor="new-password" className="block text-sm font-bold text-slate-900">Nueva contraseña — Obligatorio</label><input id="new-password" required minLength={6} autoComplete="new-password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="touch-target-min w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300" /></div></>}
          </>}

          {mode === 'register' && <label className="flex gap-3 items-start p-3 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
            <input type="checkbox" checked={applyA11y} onChange={(event) => setApplyA11y(event.target.checked)} className="w-5 h-5 mt-0.5 accent-blue-800" />
            <span className="text-sm font-semibold text-slate-800">Aplicar los ajustes de accesibilidad guardados en este perfil (opcional)</span>
          </label>}

          {error && <p id="session-error" role="alert" className="p-3 rounded-xl bg-red-50 border-2 border-red-300 text-red-900 font-bold">{error}</p>}
          {recoveryMessage && <p role="status" aria-live="polite" className="p-3 rounded-xl bg-emerald-50 border-2 border-emerald-300 text-emerald-950 font-bold">{recoveryMessage}</p>}
          <button type="submit" className="touch-target-min w-full px-6 py-3 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-black text-base flex items-center justify-center gap-2">
            {recoveryMode ? (recoveryMessage ? 'Guardar nueva contraseña' : 'Enviar código') : otpSent ? 'Verificar código e ingresar' : mode === 'login' ? 'Continuar' : 'Crear cuenta y continuar'} <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
          {mode === 'login' && <button type="button" className="touch-target-min w-full text-blue-800 underline font-bold" onClick={() => { setRecoveryMode(!recoveryMode); setOtpSent(false); setError(''); setRecoveryMessage(''); }}>{recoveryMode ? 'Volver a iniciar sesión' : '¿Olvidaste tu contraseña? Recuperar por correo'}</button>}
          <p className="text-xs text-center text-slate-600">Al continuar, podrás revisar o actualizar tu ficha de accesibilidad.</p>
        </form>
      </div>
      <footer className="py-4 px-5 text-center text-xs text-slate-600">TrámiteClaro · Tus preferencias se guardan en este dispositivo.</footer>
    </main>
  );
}
