'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState('login');
  const [setupRequired, setSetupRequired] = useState(false);
  const [setupAvailable, setSetupAvailable] = useState(false);
  const [setupError, setSetupError] = useState('');
  const [form, setForm] = useState({
    name: '',
    usn: '',
    email: '',
    password: '',
    confirmPassword: '',
    setupKey: '',
  });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (user) router.replace('/dashboard'); }, [user, router]);

  useEffect(() => {
    let active = true;
    api('/auth/setup-status')
      .then(({ setupRequired: required, setupAvailable: available }) => {
        if (!active) return;
        setSetupRequired(Boolean(required));
        setSetupAvailable(Boolean(available));
        if (required && available) setMode('setup');
      })
      .catch((err) => {
        if (active) setSetupError(`Could not check initial admin setup: ${err.message}`);
      });
    return () => { active = false; };
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'setup') {
        if (form.password !== form.confirmPassword)
          throw new Error('Passwords do not match');
        await api('/auth/setup-admin', {
          method: 'POST',
          body: {
            name: form.name,
            email: form.email,
            password: form.password,
            setup_key: form.setupKey,
          },
        });
        setSetupRequired(false);
        setSetupAvailable(false);
        setMode('login');
        setForm({ name: '', usn: '', email: form.email, password: '', confirmPassword: '', setupKey: '' });
        setMessage('Administrator account created. Sign in with the email and password you just set.');
      } else if (mode === 'register') {
        await register({
          name: form.name,
          usn: form.usn,
          email: form.email,
          password: form.password,
        });
      } else {
        await login(form.email, form.password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const isRegister = mode === 'register';
  const isSetup = mode === 'setup';

  return (
    <div className="card login">
      <h2>{isSetup ? 'Initial Admin Setup' : isRegister ? 'Student Registration' : 'Login'}</h2>
      {setupError && <p className="err">{setupError}</p>}
      {error && <p className="err">{error}</p>}
      {message && <p className="okmsg">{message}</p>}
      {isSetup && <p className="mut">Create the first administrator account. This setup closes as soon as an admin is created.</p>}
      {setupRequired && !setupAvailable && (
        <p className="err">Initial administrator setup is not configured. Ask the system operator to configure the server setup key.</p>
      )}
      <form onSubmit={submit}>
        {(isRegister || isSetup) && (
          <>
            <label>Full name</label>
            <input value={form.name} onChange={set('name')} required />
            {isRegister && (
              <>
                <label>USN / Roll number</label>
                <input value={form.usn} onChange={set('usn')} maxLength={20} />
              </>
            )}
          </>
        )}
        <label>Email</label>
        <input type="email" autoComplete="email" value={form.email} onChange={set('email')} required />
        <label>Password</label>
        <input
          type="password"
          autoComplete={isSetup || isRegister ? 'new-password' : 'current-password'}
          value={form.password}
          onChange={set('password')}
          minLength={isSetup || isRegister ? 12 : undefined}
          required
        />
        {(isRegister || isSetup) && <small className="password-help">Use at least 12 characters.</small>}
        {isSetup && (
          <>
            <label>Initial setup key</label>
            <input
              type="password"
              autoComplete="off"
              value={form.setupKey || ''}
              onChange={set('setupKey')}
              required
            />
            <label>Confirm password</label>
            <input
              type="password"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={set('confirmPassword')}
              minLength={12}
              required
            />
          </>
        )}
        <button disabled={busy}>{busy ? 'Please wait...' : isSetup ? 'Create admin account' : isRegister ? 'Register' : 'Login'}</button>
      </form>
      {!isSetup && (
        <button
          className="link"
          onClick={() => {
            setMode(isRegister ? 'login' : 'register');
            setError('');
            setMessage('');
            setForm((current) => ({ ...current, password: '', confirmPassword: '', setupKey: '' }));
          }}
        >
          {isRegister ? 'Back to login' : 'New student? Register'}
        </button>
      )}
      {!isSetup && setupRequired && (
        setupAvailable
          ? <button className="link" onClick={() => {
            setMode('setup');
            setError('');
            setMessage('');
            setForm((current) => ({ ...current, password: '', confirmPassword: '', setupKey: '' }));
          }}>Set up first administrator</button>
          : <button className="link" onClick={() => setMode('register')}>Student registration</button>
      )}
      {isSetup && (
        <button className="link" onClick={() => {
          setMode('register');
          setError('');
          setForm((current) => ({ ...current, password: '', confirmPassword: '', setupKey: '' }));
        }}>Student registration</button>
      )}
    </div>
  );
}