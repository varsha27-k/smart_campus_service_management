'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

export default function NotificationBell() {
  const [items, setItems] = useState(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const unread = items?.filter((n) => !n.is_read).length || 0;

  useEffect(() => {
    const load = () => api('/notifications')
      .then((data) => {
        setItems(data);
        setError('');
      })
      .catch((e) => setError(e.message));
    load();
    const t = setInterval(load, 15000); // refresh every 15 seconds
    return () => clearInterval(t);
  }, []);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && unread) {
      try {
        await api('/notifications/read', { method: 'POST', body: {} });
        setItems((list) => list?.map((n) => ({ ...n, is_read: 1 })));
      } catch (e) {
        setError(e.message);
      }
    }
  }

  return (
    <div className="bell-wrap">
      <button className="ghost bell" onClick={toggle}>
        🔔{unread > 0 && <i>{unread}</i>}
      </button>
      {open && (
        <div className="dropdown">
          {error && <p className="err">{error}</p>}
          {items === null && !error && <p className="mut">Loading notifications...</p>}
          {items?.length === 0 && !error && <p className="mut">No notifications yet.</p>}
          {items?.map((n) => (
            <p key={n.id}>
              {n.message}
              <br />
              <small>{new Date(n.created_at).toLocaleString()}</small>
            </p>
          ))}
          {items?.length > 0 && <Link className="dropdown-link" href="/notifications">View all notifications</Link>}
        </div>
      )}
    </div>
  );
}