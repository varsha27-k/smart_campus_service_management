'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useRequireAuth } from '@/lib/useRequireAuth';
import Navbar from '@/components/navbar';
import Pagination from '@/components/Pagination';

const PAGE_SIZE = 10;

export default function UsersPage() {
  const { user, loading } = useRequireAuth(['admin']);
  const [users, setUsers] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'staff',
    department: 'Examination',
  });

  function load() {
    api('/users').then((data) => {
      setUsers(data);
      setError('');
    }).catch((e) => setError(e.message));
  }

  useEffect(() => { if (user) load(); }, [user]);

  async function createUser(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await api('/users', { method: 'POST', body: form });
      setForm({ name: '', email: '', password: '', role: 'staff', department: 'Examination' });
      setMessage('Staff or admin account created successfully.');
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading || !user) return <p className="center">Loading...</p>;
  const visible = (users || []).filter((item) =>
    `${item.name} ${item.email} ${item.role} ${item.department || ''}`
      .toLowerCase()
      .includes(search.toLowerCase()));
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageUsers = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <>
      <Navbar />
      <main className="campus-shell page-shell">
        <aside className="campus-rail">
          <Link href="/dashboard" title="Dashboard"><span>▦</span></Link>
          <Link href="/requests" title="Requests"><span>▤</span></Link>
          <Link href="/approvals" title="Approvals"><span>✓</span></Link>
          <Link href="/notifications" title="Notifications"><span>◉</span></Link>
          <Link href="/settings" title="Settings"><span>⚙</span></Link>
        </aside>
        <section className="campus-content">
          <div className="dashboard-heading">
            <div><p className="eyebrow">ADMINISTRATION</p><h1>User Management</h1></div>
          </div>
          <div className="settings-grid">
            <section className="card data-card">
              <div className="section-heading">
                <div><h2>Campus users</h2><p>{users ? `${users.length} registered accounts` : 'Loading accounts...'}</p></div>
              </div>
              <input className="search-input" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search users..." />
              {error && <p className="err">{error}</p>}
              {message && <p className="okmsg">{message}</p>}
              {!users && !error && <p className="loading-state">Loading users...</p>}
              {users && (
                <div className="user-list">
                  {pageUsers.map((item) => (
                    <div className="user-row" key={item.id}>
                      <span className="approval-avatar">{item.name?.charAt(0)?.toUpperCase()}</span>
                      <div><b>{item.name}</b><span>{item.email}</span></div>
                      <span className={`role-pill ${item.role}`}>{item.role}</span>
                      <small>{item.department || '—'}</small>
                    </div>
                  ))}
                  {visible.length === 0 && <div className="empty-state compact"><b>No users found</b></div>}
                  <Pagination page={currentPage} pageSize={PAGE_SIZE} total={visible.length} onPageChange={setPage} />
                </div>
              )}
            </section>
            <form className="card settings-card" onSubmit={createUser}>
              <h2>Add staff account</h2>
              <p className="mut">Use a unique email and a password of at least 12 characters.</p>
              <label>Full name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              <label>Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              <label>Password</label>
              <input type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} minLength={12} required />
              <label>Role</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
              {form.role === 'staff' && (
                <>
                  <label>Department</label>
                  <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
                    <option>Examination</option>
                    <option>Administration</option>
                    <option>Principal Office</option>
                  </select>
                </>
              )}
              <button disabled={busy}>{busy ? 'Creating...' : 'Create account'}</button>
            </form>
          </div>
        </section>
      </main>
    </>
  );
}
