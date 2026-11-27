'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useRequireAuth } from '@/lib/useRequireAuth';
import Navbar from '@/components/navbar';

export default function NotificationsPage() {
  const { user, loading } = useRequireAuth();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    try {
      setItems(await api('/notifications'));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    if (user) queueMicrotask(load);
  }, [user]);

  async function markAll() {
    try {
      await api('/notifications/read', { method: 'POST', body: {} });
      setItems((list) => list?.map((n) => ({ ...n, is_read: 1 })));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }

  async function markOne(id) {
    try {
      await api(`/notifications/${id}/read`, { method: 'POST', body: {} });
      setItems((list) => list?.map((n) => n.id === id ? { ...n, is_read: 1 } : n));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }

  if (loading || !user) return <p className="center">Loading...</p>;
  const unread = items ? items.filter((n) => !n.is_read).length : null;

  return (
    <>
      <Navbar />
      <main className="campus-shell page-shell">
        <aside className="campus-rail">
          <Link href="/dashboard" title="Dashboard"><span>▦</span></Link>
          <Link href="/requests" title="Requests"><span>▤</span></Link>
          {user.role !== 'student' && <Link href="/approvals" title="Approvals"><span>✓</span></Link>}
          <Link href="/notifications" className="rail-active" title="Notifications"><span>◉</span></Link>
          <Link href="/settings" title="Settings"><span>⚙</span></Link>
        </aside>
        <section className="campus-content">
          <div className="dashboard-heading">
            <div><p className="eyebrow">UPDATES</p><h1>Notifications</h1></div>
            <button className="ghost" onClick={markAll} disabled={unread === null || unread === 0}>Mark all read</button>
          </div>
          <div className="notification-summary">
            <span className="unread-count">{unread === null ? '—' : unread}</span>
            <div><b>Unread notifications</b><p>Campus request updates and messages</p></div>
          </div>
          <section className="card data-card notification-card">
            {error && <p className="err">{error}</p>}
            {!items && !error && <p className="loading-state">Loading notifications...</p>}
            {items && items.length === 0 && <div className="empty-state"><b>No notifications yet</b><p>Request updates will appear here when available.</p></div>}
            {items?.map((n) => (
              <button
                type="button"
                key={n.id}
                className={`notification-row ${n.is_read ? '' : 'unread'}`}
                onClick={() => !n.is_read && markOne(n.id)}
              >
                <span className="notification-icon">◆</span>
                <div><b>{n.message}</b><small>{new Date(n.created_at).toLocaleString()}</small></div>
                {!n.is_read && <i>Unread</i>}
              </button>
            ))}
          </section>
        </section>
      </main>
    </>
  );
}
