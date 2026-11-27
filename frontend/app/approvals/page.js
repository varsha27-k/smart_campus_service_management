'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useRequireAuth } from '@/lib/useRequireAuth';
import Navbar from '@/components/navbar';
import StatusBadge from '@/components/StatusBadge';
import Pagination from '@/components/Pagination';

const PAGE_SIZE = 10;

export default function ApprovalsPage() {
  const { user, loading } = useRequireAuth(['staff', 'admin']);
  const [rows, setRows] = useState(null);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(() => {
    api('/requests').then((data) => {
      setRows(data);
      setError('');
    }).catch((e) => {
      setRows(null);
      setError(e.message);
    });
  }, []);

  useEffect(() => { if (user) load(); }, [user, load]);

  if (loading || !user) return <p className="center">Loading...</p>;
  const visible = (rows || []).filter((row) => {
    const matchesStatus = !status || row.status === status;
    const matchesSearch = `${row.service} ${row.student_name} ${row.usn || ''}`
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRows = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <>
      <Navbar />
      <main className="campus-shell page-shell">
        <aside className="campus-rail">
          <Link href="/dashboard" title="Dashboard"><span>▦</span></Link>
          <Link href="/requests" title="Requests"><span>▤</span></Link>
          <Link href="/approvals" className="rail-active" title="Approvals"><span>✓</span></Link>
          <Link href="/notifications" title="Notifications"><span>◉</span></Link>
          <Link href="/settings" title="Settings"><span>⚙</span></Link>
        </aside>
        <section className="campus-content">
          <div className="dashboard-heading">
            <div><p className="eyebrow">ADMINISTRATION</p><h1>Approvals</h1></div>
          </div>
          {rows && <div className="summary-grid approval-summary">
            <div className="summary-card violet"><small>Submitted</small><b>{rows?.filter(r => r.status === 'Submitted').length || 0}</b></div>
            <div className="summary-card orange"><small>Under review</small><b>{rows?.filter(r => r.status === 'Under Review').length || 0}</b></div>
            <div className="summary-card mint"><small>Approved</small><b>{rows?.filter(r => r.status === 'Approved').length || 0}</b></div>
            <div className="summary-card rose"><small>Rejected</small><b>{rows?.filter(r => r.status === 'Rejected').length || 0}</b></div>
          </div>}
          {!rows && !error && <p className="loading-state">Loading approval data...</p>}
          <div className="page-toolbar">
            <input className="search-input" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search requests..." />
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              <option>Submitted</option><option>Under Review</option><option>Info Required</option>
              <option>Approved</option><option>Processing</option><option>Ready for Collection</option>
              <option>Completed</option><option>Rejected</option>
            </select>
          </div>
          <section className="card data-card">
            {error && <p className="err">{error}</p>}
            {!rows && !error && <p className="loading-state">Loading approvals...</p>}
            {rows && visible.length === 0 && <div className="empty-state"><b>No requests to review</b><p>Submitted campus requests will appear here.</p></div>}
            {rows && visible.length > 0 && (
              <div className="approval-list">
                {pageRows.map((r) => (
                  <Link href={`/requests/${r.id}`} key={r.id} className="approval-row">
                    <div className="approval-avatar">{r.student_name?.charAt(0)?.toUpperCase()}</div>
                    <div className="approval-info"><b>{r.service}</b><span>{r.student_name} · {r.usn || 'No USN'}</span></div>
                    <StatusBadge status={r.status} />
                    <small>{new Date(r.updated_at).toLocaleDateString()}</small>
                    <span className="row-arrow">→</span>
                  </Link>
                ))}
                <Pagination page={currentPage} pageSize={PAGE_SIZE} total={visible.length} onPageChange={setPage} />
              </div>
            )}
          </section>
        </section>
      </main>
    </>
  );
}
