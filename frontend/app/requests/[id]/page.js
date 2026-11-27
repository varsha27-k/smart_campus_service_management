'use client';
import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useRequireAuth } from '@/lib/useRequireAuth';
import Navbar from '@/components/navbar';
import StatusBadge from '@/components/StatusBadge';
import StatusUpdate from '@/components/StatusUpdate';

export default function RequestDetail() {
  const { user, loading } = useRequireAuth();
  const { id } = useParams();
  const router = useRouter();
  const [r, setR] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api(`/requests/${id}`).then((data) => {
      setR(data);
      setError('');
    }).catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => { if (user) load(); }, [user, load]);

  async function downloadFile() {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/requests/${id}/file`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Unable to download the attachment');
      }
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = r.file_name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e.message);
    }
  }

  if (loading || !user) return <p className="center">Loading...</p>;

  return (
    <>
      <Navbar />
      <main>
        <div className="card">
          <button className="ghost" onClick={() => router.push('/dashboard')}>← Back</button>
          {error && <p className="err">{error}</p>}
          {!r && !error && <p className="loading-state">Loading request details...</p>}
          {r && (
            <>
              <h2>Request #{r.id} · {r.service} <StatusBadge status={r.status} /></h2>
              <p className="mut">
                {r.student_name} {r.usn && `(${r.usn})`} · {r.department} ·
                submitted {new Date(r.created_at).toLocaleString()}
              </p>
              <p>{r.details}</p>
              {r.file_name && <button className="ghost" onClick={downloadFile}>📎 {r.file_name}</button>}

              {user.role !== 'student' && <StatusUpdate key={r.status} request={r} onDone={load} />}

              <h3>Progress</h3>
              {r.history.length > 0 ? <div className="timeline">
                {r.history.map((h, i) => (
                  <div key={i}>
                    <b>{h.status}</b>{' '}
                    <small>{new Date(h.created_at).toLocaleString()} · {h.by_name}</small>
                    {h.note && <div>{h.note}</div>}
                  </div>
                ))}
              </div> : <p className="mut">No request history available.</p>}
            </>
          )}
        </div>
      </main>
    </>
  );
}