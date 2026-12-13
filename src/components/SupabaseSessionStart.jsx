import React, { useEffect, useState } from 'react';
import { Accessibility, AlertCircle, LoaderCircle, LogIn, UserPlus, KeyRound, ShieldCheck, Volume2, Users } from 'lucide-react';
import { requireSupabase } from '../lib/supabaseClient';
import { useUser } from '../context/UserContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { getRemoteProfile, getRemoteHistory } from '../services/supabaseRepository';
import { INITIAL_USERS } from '../data/mockUsers';

export function SupabaseSessionStart({ onStart }) {
  const { setRemoteUser, enterDemoProfile } = useUser();
  const { applyPreferences, speakText, playSoundAlert } = useAccessibility();
  const [mode, setMode] = useState('login');
  const [authStep, setAuthStep] = useState('credentials');
  const [pendingUser, setPendingUser] = useState(null);
  const [simulatedCode, setSimulatedCode] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [cedula, setCedula] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const enter = async (user) => {
    const profile = await getRemoteProfile(user.id);
    const history = await getRemoteHistory(user.id);
    const mapped = { ...profile, correo: user.email || profile.correo, tramitesHistorial: history };
    setRemoteUser(mapped);
    applyPreferences(mapped.a11yPreferences);
    onStart();
  };

  const beginSimulatedSecondFactor = (user) => {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setPendingUser(user);
    setSimulatedCode(code);
    setOtpInput('');
    setError('');
    setMessage('');
    setAuthStep('otp');
    playSoundAlert('otp');
    speakText(`Código simulado de verificación: ${code.split('').join(', ')}.`, { force: true, rate: 0.82 });
  };

  const verifySimulatedSecondFactor = async (event) => {
    event.preventDefault();
    if (otpInput !== simulatedCode) {
      setError('El código simulado no coincide. Escúchalo de nuevo o solicita otro.');
      playSoundAlert('error');
      return;
    }
    if (!pendingUser) return;
    setBusy(true);
    try { await enter(pendingUser); }
    catch (cause) { setError(cause.message || 'No se pudo cargar el perfil.'); }
    finally { setBusy(false); }
  };

  const handleDemoShortcut = async (user) => {
    try { await requireSupabase().auth.signOut(); } catch { /* permite abrir la demo aun sin configurar Supabase */ }
    if (!enterDemoProfile(user.id)) return;
    applyPreferences(user.a11yPreferences || {});
    onStart();
  };

  useEffect(() => {
    let alive = true;
    let subscription;
    const isRecoveryReturn = window.location.hash.includes('type=recovery') || new URLSearchParams(window.location.search).get('flow') === 'recovery';
    if (isRecoveryReturn) setMode('password-update');
    try {
      const client = requireSupabase();
      client.auth.getSession().then(async ({ data, error: sessionError }) => {
        if (sessionError) throw sessionError;
        if (alive && data.session && !isRecoveryReturn) beginSimulatedSecondFactor(data.session.user);
      }).catch((cause) => alive && setError(cause.message || 'No se pudo recuperar la sesión.'));
      ({ data: { subscription } } = client.auth.onAuthStateChange((event) => {
        if (event === 'PASSWORD_RECOVERY') setMode('password-update');
      }));
    } catch (cause) { setError(cause.message || 'Falta configurar el backend.'); }
    return () => { alive = false; subscription?.unsubscribe(); };
  // Run once to restore an existing authenticated session.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async (event) => {
    event.preventDefault(); setError(''); setMessage(''); setBusy(true);
    try {
      const client = requireSupabase();
      const normalizedEmail = email.trim().toLowerCase();
      if (mode === 'register') {
        if (!/^[\p{L} ]{2,}$/u.test(name.trim())) throw new Error('Escribe nombres usando solo letras y espacios.');
        if (!/^\d{10}$/.test(cedula)) throw new Error('La cédula debe tener exactamente 10 dígitos.');
        if (phone && !/^(?:0\d{9}|\+593\d{9})$/.test(phone.replace(/[\s()-]/g, ''))) throw new Error('Revisa el formato del teléfono.');
        if (password.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres.');
        const { data, error: authError } = await client.auth.signUp({
          email: normalizedEmail,
          password,
          options: { data: { nombres: name.trim(), cedula, telefono: phone.replace(/[\s()-]/g, '') } }
        });
        if (authError) throw authError;
        if (data.session) {
          await client.auth.signOut();
          throw new Error('Supabase no está exigiendo confirmar el correo. Activa «Confirm email» en Authentication → Providers → Email y vuelve a intentar.');
        }
        setPassword('');
        setMode('login');
        setMessage('Cuenta creada. Confirma tu correo desde el enlace que te enviamos. Después inicia sesión; el segundo paso seguirá siendo una simulación.');
      } else if (mode === 'recovery') {
        const { error: authError } = await client.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo: `${window.location.origin}/?flow=recovery`
        });
        if (authError) throw authError;
        setMessage('Si existe una cuenta con ese correo, recibirás un enlace para restablecer la contraseña.');
      } else if (mode === 'password-update') {
        if (password.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres.');
        const { data, error: authError } = await client.auth.updateUser({ password });
        if (authError) throw authError;
        window.history.replaceState({}, document.title, window.location.pathname);
        beginSimulatedSecondFactor(data.user);
      } else {
        const { data, error: authError } = await client.auth.signInWithPassword({ email: normalizedEmail, password });
        if (authError) throw authError;
        beginSimulatedSecondFactor(data.user);
      }
    } catch (cause) {
      setError(cause.message || 'No se pudo completar la solicitud.');
    } finally { setBusy(false); }
  };

  const recovery = mode === 'recovery';
  const passwordUpdate = mode === 'password-update';
  const registering = mode === 'register';
  return (
    <main id="main-content" className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b-2 border-slate-200"><div className="max-w-6xl mx-auto px-5 py-5 flex items-center gap-3">
        <Accessibility className="w-8 h-8 text-blue-900" aria-hidden="true" />
        <div><p className="font-black text-blue-950 text-xl">TrámiteClaro</p><p className="text-sm text-slate-600">Acceso seguro a tus trámites</p></div>
      </div></header>
      <section className="flex-1 w-full max-w-xl mx-auto px-4 py-10">
        {authStep === 'otp' ? (
        <form onSubmit={verifySimulatedSecondFactor} className="rounded-3xl bg-white border-2 border-slate-200 shadow-xl p-6 sm:p-8 space-y-5" aria-labelledby="otp-title">
          <div className="flex items-center gap-3"><ShieldCheck className="h-8 w-8 text-blue-900" aria-hidden="true"/><div><h1 id="otp-title" className="text-2xl font-black text-slate-900">Verificación en dos pasos</h1><p className="text-sm text-slate-600">La cuenta ya se autenticó con Supabase.</p></div></div>
          <div role="note" className="rounded-xl border-2 border-amber-400 bg-amber-50 p-4 text-sm text-amber-950"><strong>Segundo paso simulado:</strong> este código se genera dentro de la aplicación y no se envía por SMS ni correo. No es un segundo factor de seguridad real.</div>
          <p role="status" aria-live="polite" className="rounded-xl bg-blue-50 border border-blue-300 p-3 text-center text-lg font-black tracking-widest text-blue-950">Código de demostración: {simulatedCode}</p>
          <label className="block text-sm font-bold">Ingresa los seis dígitos<input autoFocus required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={otpInput} onChange={(event) => setOtpInput(event.target.value.replace(/\D/g, '').slice(0, 6))} className="mt-1 w-full rounded-xl border-2 border-slate-300 p-3 text-center text-xl tracking-[0.4em]" /></label>
          {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-300 p-3 text-sm font-semibold text-red-800">{error}</p>}
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={() => speakText(`Tu código simulado es ${simulatedCode.split('').join(', ')}.`, { force: true, rate: 0.82 })} className="touch-target-min flex-1 rounded-xl border-2 border-blue-300 bg-white p-3 font-bold text-blue-900"><Volume2 className="mr-2 inline h-5 w-5" aria-hidden="true"/>Escuchar código</button>
            <button type="button" onClick={() => beginSimulatedSecondFactor(pendingUser)} className="touch-target-min flex-1 rounded-xl border-2 border-slate-300 bg-slate-100 p-3 font-bold text-slate-800">Generar otro código</button>
          </div>
          <button type="submit" disabled={busy || otpInput.length !== 6} className="w-full rounded-xl bg-blue-900 p-3 font-black text-white disabled:opacity-60">{busy ? 'Cargando perfil…' : 'Verificar código'}</button>
          <button type="button" onClick={async () => { await requireSupabase().auth.signOut(); setAuthStep('credentials'); setPendingUser(null); setError(''); }} className="w-full text-sm font-bold text-blue-800 underline">Cancelar y volver al acceso</button>
        </form>
        ) : <form onSubmit={submit} className="rounded-3xl bg-white border-2 border-slate-200 shadow-xl p-6 sm:p-8 space-y-5" aria-labelledby="auth-title">
          <div><h1 id="auth-title" className="text-2xl font-black text-slate-900">{passwordUpdate ? 'Define una contraseña nueva' : recovery ? 'Recuperar contraseña' : registering ? 'Crear cuenta' : 'Iniciar sesión'}</h1>
            <p className="mt-2 text-sm text-slate-600">Tus documentos y avances se guardan de forma privada en tu cuenta.</p></div>
          {registering && <>
            <label className="block text-sm font-bold">Nombres y apellidos<input required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl border-2 border-slate-300 p-3" /></label>
            <label className="block text-sm font-bold">Cédula (10 dígitos)<input required inputMode="numeric" pattern="[0-9]{10}" maxLength={10} value={cedula} onChange={(e) => setCedula(e.target.value.replace(/\D/g, ''))} className="mt-1 w-full rounded-xl border-2 border-slate-300 p-3" /></label>
            <label className="block text-sm font-bold">Teléfono (opcional)<input type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full rounded-xl border-2 border-slate-300 p-3" /></label>
          </>}
          {!passwordUpdate && <label className="block text-sm font-bold">Correo electrónico<input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border-2 border-slate-300 p-3" /></label>}
          {!recovery && <label className="block text-sm font-bold">Contraseña<input required type="password" autoComplete={registering || passwordUpdate ? 'new-password' : 'current-password'} minLength={registering || passwordUpdate ? 8 : 1} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-xl border-2 border-slate-300 p-3" /></label>}
          {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-300 p-3 text-sm font-semibold text-red-800 flex gap-2"><AlertCircle className="w-5 h-5 shrink-0" />{error}</p>}
          {message && <p role="status" className="rounded-xl bg-emerald-50 border border-emerald-300 p-3 text-sm font-semibold text-emerald-900">{message}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-black p-3 flex items-center justify-center gap-2 disabled:opacity-60">
            {busy ? <LoaderCircle className="w-5 h-5 animate-spin" /> : recovery ? <KeyRound className="w-5 h-5" /> : registering ? <UserPlus className="w-5 h-5" /> : <LogIn className="w-5 h-5" />}
            {busy ? 'Procesando…' : passwordUpdate ? 'Guardar contraseña nueva' : recovery ? 'Enviar enlace de recuperación' : registering ? 'Crear cuenta' : 'Iniciar sesión'}
          </button>
          <div className="flex flex-wrap justify-between gap-3 text-sm font-bold">
            {!registering && !recovery && !passwordUpdate && <button type="button" className="text-blue-800 underline" onClick={() => { setError(''); setMessage(''); setMode('recovery'); }}>¿Olvidaste tu contraseña?</button>}
            {!recovery && !passwordUpdate && <button type="button" className="text-blue-800 underline" onClick={() => { setError(''); setMessage(''); setMode(registering ? 'login' : 'register'); }}>{registering ? 'Ya tengo una cuenta' : 'Crear cuenta'}</button>}
            {(recovery || passwordUpdate) && <button type="button" className="text-blue-800 underline" onClick={() => { setError(''); setMessage(''); setMode('login'); }}>Volver al acceso</button>}
          </div>
          {mode === 'login' && <section aria-labelledby="demo-shortcuts-title" className="border-t border-slate-200 pt-4 space-y-2">
            <h2 id="demo-shortcuts-title" className="flex items-center gap-2 text-sm font-black text-slate-800"><Users className="h-4 w-4" aria-hidden="true"/>Accesos directos de demostración</h2>
            <p className="text-xs text-slate-600">Abren perfiles locales de prueba; no son cuentas de Supabase.</p>
            <div className="grid gap-2 sm:grid-cols-3">{INITIAL_USERS.map((user) => <button key={user.id} type="button" onClick={() => handleDemoShortcut(user)} className="touch-target-min rounded-xl border-2 border-slate-200 bg-slate-50 p-3 text-left hover:border-blue-400 hover:bg-blue-50"><span className="block text-xs font-black text-slate-900">{user.perfilTitulo || user.nombres}</span><span className="mt-1 block text-[11px] text-slate-600">{user.nombres}</span></button>)}</div>
          </section>}
        </form>
        }
      </section>
    </main>
  );
}
