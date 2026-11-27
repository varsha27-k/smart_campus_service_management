'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useRequireAuth } from '@/lib/useRequireAuth';
import Navbar from '@/components/navbar';

export default function SettingsPage() {
  const { user, loading } = useRequireAuth();
  const { updateProfile, logout } = useAuth();
  const [name, setName] = useState('');
  const [usn, setUsn] = useState('');
  const [notifications, setNotifications] = useState(true);
  const [reminders, setReminders] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    queueMicrotask(() => {
      setName(user.name || '');
      setUsn(user.usn || '');
      setNotifications(user.request_notifications !== false);
      setReminders(user.activity_reminders !== false);
    });
  }, [user]);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await updateProfile({
        name,
        usn,
        request_notifications: notifications,
        activity_reminders: reminders,
      });
      setMessage('Profile settings saved successfully.');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    setPasswordError('');
    setPasswordMessage('');
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setPasswordBusy(true);
    try {
      await api('/auth/password', {
        method: 'PATCH',
        body: { current_password: currentPassword, new_password: newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMessage('Password updated successfully.');
    } catch (e) {
      setPasswordError(e.message);
    } finally {
      setPasswordBusy(false);
    }
  }

  if (loading || !user) return <p className="center">Loading...</p>;

  return (
    <>
      <Navbar />
      <main className="campus-shell page-shell">
        <aside className="campus-rail">
          <Link href="/dashboard" title="Dashboard"><span>▦</span></Link>
          <Link href="/requests" title="Requests"><span>▤</span></Link>
          {user.role !== 'student' && <Link href="/approvals" title="Approvals"><span>✓</span></Link>}
          <Link href="/notifications" title="Notifications"><span>◉</span></Link>
          <Link href="/settings" className="rail-active" title="Settings"><span>⚙</span></Link>
        </aside>
        <section className="campus-content">
          <div className="dashboard-heading">
            <div><p className="eyebrow">ACCOUNT</p><h1>Profile & Settings</h1></div>
          </div>
          <div className="settings-grid">
            <form className="card settings-card" onSubmit={save}>
              <div className="profile-header">
                <span className="profile-avatar">{user.name?.charAt(0)?.toUpperCase()}</span>
                <div><h2>{user.name}</h2><p>{user.email} · {user.role}</p></div>
              </div>
              {error && <p className="err">{error}</p>}
              {message && <p className="okmsg">{message}</p>}
              <label>Full name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} required />
              {user.role === 'student' && (
                <>
                  <label>USN / Roll number</label>
                  <input value={usn} onChange={(e) => setUsn(e.target.value)} maxLength={20} />
                </>
              )}
              {user.department && <><label>Department</label><input value={user.department} disabled /></>}
              <button disabled={busy}>{busy ? 'Saving...' : 'Save profile'}</button>
            </form>
            <section className="card preferences-card">
              <h2>Preferences</h2>
              <label className="toggle-row">
                <span><b>Request notifications</b><small>Receive updates in the campus inbox</small></span>
                <input type="checkbox" checked={notifications} onChange={(e) => setNotifications(e.target.checked)} />
              </label>
              <label className="toggle-row">
                <span><b>Activity reminders</b><small>Show important pending actions</small></span>
                <input type="checkbox" checked={reminders} onChange={(e) => setReminders(e.target.checked)} />
              </label>
              <button className="logout-button" type="button" onClick={logout}>Log out</button>
            </section>
          </div>
          <form className="card password-card" onSubmit={changePassword}>
            <h2>Change password</h2>
            <p className="mut">Confirm your current password. New passwords must be at least 12 characters.</p>
            {passwordError && <p className="err">{passwordError}</p>}
            {passwordMessage && <p className="okmsg">{passwordMessage}</p>}
            <div className="row2">
              <div>
                <label>Current password</label>
                <input type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
              </div>
              <div>
                <label>New password</label>
                <input type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={12} required />
              </div>
            </div>
            <label>Confirm new password</label>
            <input type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} minLength={12} required />
            <button disabled={passwordBusy}>{passwordBusy ? 'Updating...' : 'Update password'}</button>
          </form>
        </section>
      </main>
    </>
  );
}
