'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useRequireAuth } from '@/lib/useRequireAuth';
import Navbar from '@/components/navbar';
import RequestTable from '@/components/RequestTable';
import Pagination from '@/components/Pagination';

const PAGE_SIZE = 10;

export default function RequestsPage() {
  const { user, loading } = useRequireAuth();
  const [rows, setRows] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    api('/requests' + query).then((data) => {
      setRows(data);
      setError('');
    }).catch((e) => {
      setRows(null);
      setError(e.message);
    });
  }, [user, status]);

  if (loading || !user) return <p className="center">Loading...</p>;
  const visible = (rows || []).filter((row) => {
    const text = `${row.service} ${row.student_name || ''} ${row.usn || ''} ${row.status}`.toLowerCase();
    return text.includes(search.toLowerCase());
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
          <Link href="/requests" className="rail-active" title="Requests"><span>▤</span></Link>
          {user.role !== 'student' && <Link href="/approvals" title="Approvals"><span>✓</span></Link>}
          <Link href="/notifications" title="Notifications"><span>◉</span></Link>
          <Link href="/settings" title="Settings"><span>⚙</span></Link>
        </aside>
        <section className="campus-content">
          <div className="dashboard-heading">
            <div><p className="eyebrow">CAMPUS SERVICES</p><h1>{user.role === 'student' ? 'My Requests' : 'Request Management'}</h1></div>
            {user.role === 'student' && <Link href="/requests/new" className="btn">+ New Request</Link>}
          </div>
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
            {!rows && !error && <p className="loading-state">Loading requests...</p>}
            {rows && visible.length === 0 && <div className="empty-state"><b>No requests found</b><p>Try changing the search or status filter.</p></div>}
            {rows && visible.length > 0 && (
              <>
                <RequestTable rows={pageRows} showStudent={user.role !== 'student'} />
                <Pagination page={currentPage} pageSize={PAGE_SIZE} total={visible.length} onPageChange={setPage} />
              </>
            )}
          </section>
        </section>
      </main>
    </>
  );
}
