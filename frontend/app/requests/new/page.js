'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useRequireAuth } from '@/lib/useRequireAuth';
import Navbar from '@/components/navbar';

export default function NewRequest() {
  const { user, loading } = useRequireAuth(['student']);
  const router = useRouter();
  const [services, setServices] = useState({});
  const [service, setService] = useState('');
  const [studentName, setStudentName] = useState('');
  const [usn, setUsn] = useState('');
  const [details, setDetails] = useState('');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [servicesLoading, setServicesLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    queueMicrotask(() => {
      setStudentName(user.name || '');
      setUsn(user.usn || '');
    });
    api('/requests/services')
      .then((d) => {
        setServices(d.services);
        setService(Object.keys(d.services)[0] || '');
        setError('');
      })
      .catch((err) => setError(err.message))
      .finally(() => setServicesLoading(false));
  }, [user]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (file && file.size > 2 * 1024 * 1024) return setError('File must be under 2 MB');
    setBusy(true);
    try {
      const form = new FormData();
      form.append('service', service);
      form.append('student_name', studentName);
      form.append('usn', usn);
      form.append('details', details);
      if (file) form.append('file', file);
      const { id } = await api('/requests', { method: 'POST', form });
      router.push(`/requests/${id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (loading || !user) return <p className="center">Loading...</p>;

  return (
    <>
      <Navbar />
      <main>
        <form className="card" onSubmit={submit}>
          <h2>Submit a service request</h2>
          {error && <p className="err">{error}</p>}

          <div className="row2">
            <div>
              <label>Student name</label>
              <input value={studentName} onChange={(e) => setStudentName(e.target.value)} required />
            </div>
            <div>
              <label>USN</label>
              <input value={usn} onChange={(e) => setUsn(e.target.value)}
                placeholder="Enter your USN" maxLength={20} required />
            </div>
          </div>

          <label>Service</label>
          <select value={service} onChange={(e) => setService(e.target.value)}>
            {Object.entries(services).map(([s, dept]) => (
              <option key={s} value={s}>{s} ({dept})</option>
            ))}
          </select>
          <label>Details</label>
          <textarea rows={4} value={details} onChange={(e) => setDetails(e.target.value)}
            placeholder="Semester, purpose, number of copies..." required />
          <label>Supporting document (PDF, JPG or PNG, max 2 MB, optional)</label>
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files[0])} />
          <button disabled={busy || servicesLoading || !service}>{busy ? 'Submitting...' : servicesLoading ? 'Loading services...' : 'Submit request'}</button>
        </form>
      </main>
    </>
  );
}