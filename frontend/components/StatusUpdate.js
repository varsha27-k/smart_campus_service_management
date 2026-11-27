'use client';
import { useState } from 'react';
import { api } from '@/lib/api';

const STATUSES = ['Submitted', 'Under Review', 'Info Required', 'Approved',
  'Processing', 'Ready for Collection', 'Completed', 'Rejected'];

export default function StatusUpdate({ request, onDone }) {
  const [status, setStatus] = useState(request.status);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(nextStatus) {
    setError('');
    setBusy(true);
    try {
      const chosenStatus = nextStatus || status;
      if (['Rejected', 'Info Required'].includes(chosenStatus) && !note.trim()) {
        setStatus(chosenStatus);
        setError('A reason/note is required for this status');
        return;
      }
      await api(`/requests/${request.id}/status`, {
        method: 'PATCH',
        body: { status: chosenStatus, note },
      });
      setStatus(chosenStatus);
      setNote('');
      onDone();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }

  }

  return (
    <div className="panel">
      <h3>Update status</h3>
      {error && <p className="err">{error}</p>}
      <div className="approval-actions">
        <button type="button" className="approve-button" disabled={busy} onClick={() => save('Approved')}>Approve</button>
        <button type="button" className="info-button" disabled={busy} onClick={() => save('Info Required')}>Request info</button>
        <button type="button" className="reject-button" disabled={busy} onClick={() => save('Rejected')}>Reject</button>
      </div>
      <div className="row2">
        <div>
          <label>New status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label>Note (required for Rejected / Info Required)</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      </div>
      <button type="button" onClick={() => save()} disabled={busy}>{busy ? 'Saving...' : 'Save update'}</button>
    </div>
  );
} 