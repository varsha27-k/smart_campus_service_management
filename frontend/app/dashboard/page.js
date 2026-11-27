'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useRequireAuth } from '@/lib/useRequireAuth';
import Navbar from '@/components/navbar';
import RequestTable from '@/components/RequestTable';

const STATUSES = ['Submitted', 'Under Review', 'Info Required', 'Approved',
  'Processing', 'Ready for Collection', 'Completed', 'Rejected'];

export default function Dashboard() {
  const { user, loading } = useRequireAuth();
  const [rows, setRows] = useState(null);
  const [stats, setStats] = useState(null);
  const [filter, setFilter] = useState('');
  const [requestError, setRequestError] = useState('');
  const [statsError, setStatsError] = useState('');
  const [activity, setActivity] = useState(null);
  const [activityError, setActivityError] = useState('');

  const isStudent = user?.role === 'student';

  useEffect(() => {
    if (!user) return;
    const q = filter ? `?status=${encodeURIComponent(filter)}` : '';
    api('/requests' + q).then((data) => {
      setRows(data);
      setRequestError('');
    }).catch((e) => setRequestError(e.message));
  }, [user, filter]);

  useEffect(() => {
    if (user && user.role !== 'student')
      api('/stats').then((data) => {
        setStats(data);
        setStatsError('');
      }).catch((e) => setStatsError(e.message));
  }, [user]);

  useEffect(() => {
    if (!user) return;
    api('/activity').then((data) => {
      setActivity(data);
      setActivityError('');
    }).catch((e) => setActivityError(e.message));
  }, [user]);

  if (loading || !user) return <p className="center">Loading...</p>;

  const open = stats ? stats.total - (stats.byStatus.Completed || 0) - (stats.byStatus.Rejected || 0) : 0;
  const statusEntries = rows
    ? Object.entries(rows.reduce((acc, row) => {
        acc[row.status] = (acc[row.status] || 0) + 1;
        return acc;
      }, {}))
    : [];
  const totalRows = rows?.length || 0;

  return (
    <>
      <Navbar />
      <main className="campus-shell">
        <aside className="campus-rail" aria-label="Dashboard navigation">
          <Link href="/dashboard" className="rail-active" title="Dashboard"><span>▦</span></Link>
          <Link href="/requests" title="Requests"><span>▤</span></Link>
          {user?.role !== 'student' && <Link href="/approvals" title="Approvals"><span>✓</span></Link>}
          <Link href="/notifications" title="Notifications"><span>◉</span></Link>
          <Link href="/settings" title="Settings"><span>⚙</span></Link>
        </aside>

        <section className="campus-content">
          <div className="dashboard-heading">
            <div>
              <p className="eyebrow">SMART CAMPUS</p>
              <h1>Dashboard</h1>
            </div>
            {isStudent
              ? <Link href="/requests/new" className="btn">+ New Request</Link>
              : (
                <select className="status-filter" value={filter} onChange={(e) => setFilter(e.target.value)}>
                  <option value="">All statuses</option>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              )}
          </div>

          {!isStudent && stats ? (
            <div className="summary-grid">
              <div className="summary-card violet"><small>Total students</small><b>{stats.totalStudents}</b></div>
              <div className="summary-card orange"><small>Pending requests</small><b>{open}</b></div>
              <div className="summary-card mint"><small>Approved requests</small><b>{(stats.byStatus.Approved || 0) + (stats.byStatus.Processing || 0) + (stats.byStatus['Ready for Collection'] || 0)}</b></div>
              <div className="summary-card rose"><small>Rejected requests</small><b>{stats.byStatus.Rejected || 0}</b></div>
            </div>
          ) : isStudent && rows ? (
            <div className="summary-grid">
              <div className="summary-card"><small>My requests</small><b>{totalRows}</b></div>
              <div className="summary-card"><small>In progress</small><b>{statusEntries.filter(([s]) => s !== 'Completed' && s !== 'Rejected').reduce((n, [, v]) => n + v, 0)}</b></div>
              <div className="summary-card"><small>Completed</small><b>{statusEntries.find(([s]) => s === 'Completed')?.[1] || 0}</b></div>
              <div className="summary-card"><small>Needs attention</small><b>{statusEntries.find(([s]) => s === 'Info Required')?.[1] || 0}</b></div>
            </div>
          ) : (
            <section className="card dashboard-data-state">
              {statsError && <p className="err">{statsError}</p>}
              {requestError && <p className="err">{requestError}</p>}
              {!statsError && !requestError && <p className="loading-state">Loading dashboard data...</p>}
            </section>
          )}

          <div className="dashboard-grid">
            <section className="card quick-card">
              <div className="section-heading">
                <div><h2>Quick actions</h2><p>Choose a campus service</p></div>
              </div>
              <Link href="/requests/new" className="service-card service-mint">
                <span className="service-icon">◎</span>
                <div><h3>New service request</h3><p>Submit documents or certificates</p></div>
              </Link>
              <Link href="/requests" className="service-card service-blue">
                <span className="service-icon">▣</span>
                <div><h3>Track my requests</h3><p>View progress and updates</p></div>
              </Link>
              <Link href="/notifications" className="service-card service-lilac">
                <span className="service-icon">⌁</span>
                <div><h3>Campus notifications</h3><p>Review updates and reminders</p></div>
              </Link>
            </section>

            <section className="card status-card">
              <div className="section-heading">
                <div><h2>Request activity</h2><p>Current status overview</p></div>
              </div>
              <div className="activity-chart" aria-label="Request status overview">
                {!rows && !requestError && <p className="loading-state">Loading request statistics...</p>}
                {requestError && <p className="err">{requestError}</p>}
                {rows && statusEntries.length === 0 && (
                  <div className="empty-state compact"><b>No request statistics yet</b><p>Statistics appear after a request is submitted.</p></div>
                )}
                {statusEntries.slice(0, 6).map(([status, value]) => (
                  <div className="activity-row" key={status}>
                    <span>{status}</span>
                    <div className="activity-track">
                      <div style={{ width: `${totalRows ? Math.max((value / totalRows) * 100, 8) : 0}%` }} />
                    </div>
                    <b>{value}</b>
                  </div>
                ))}
              </div>
              {!isStudent && stats && (
                <div className="chart-footer">
                  <span><i className="dot dot-blue" />Open</span>
                  <span><i className="dot dot-mint" />Completed</span>
                  <span><i className="dot dot-lilac" />Requests</span>
                </div>
              )}
            </section>

            <section className="card activity-card">
              <div className="section-heading">
                <div><h2>Recent campus activity</h2><p>Latest request updates</p></div>
              </div>
              {activityError ? (
                <p className="err">{activityError}</p>
              ) : activity === null ? (
                <p className="loading-state">Loading activity...</p>
              ) : activity.length === 0 ? (
                <div className="empty-state compact"><b>No recent activity</b><p>Updates will appear as requests move through the system.</p></div>
              ) : (
                <div className="activity-feed">
                  {activity.slice(0, 5).map((item) => (
                    <Link href={`/requests/${item.request_id}`} className="activity-feed-row" key={item.id}>
                      <span className={`activity-dot ${item.status.toLowerCase().replace(/\s+/g, '-')}`} />
                      <div><b>{item.service} · #{item.request_id}</b><p>{item.status}{item.note ? ` — ${item.note}` : ''}</p></div>
                      <small>{new Date(item.created_at).toLocaleString()}</small>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="card requests-card">
              <div className="section-heading">
                <div><h2>{isStudent ? 'Recent requests' : 'Requests'}</h2><p>{isStudent ? 'Latest campus activity' : 'Manage submitted requests'}</p></div>
              </div>
              {requestError && <p className="err">{requestError}</p>}
              {rows ? <RequestTable rows={rows.slice(0, 6)} showStudent={!isStudent} /> : !requestError && <p className="loading-state">Loading requests...</p>}
            </section>
          </div>
        </section>
      </main>
    </>
  );
}