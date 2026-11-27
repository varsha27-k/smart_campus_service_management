'use client';
import { useRouter } from 'next/navigation';
import StatusBadge from './StatusBadge';

export default function RequestTable({ rows, showStudent }) {
  const router = useRouter();
  if (!rows.length) return <p className="mut">No requests yet.</p>;
  return (
    <div className="table">
      <table>
        <thead>
          <tr>
            <th>#</th><th>Service</th>
            {showStudent && <th>Student</th>}
            <th>Status</th><th>Last updated</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="row" onClick={() => router.push(`/requests/${r.id}`)}>
              <td>{r.id}</td>
              <td>{r.service}</td>
              {showStudent && <td>{r.student_name}</td>}
              <td><StatusBadge status={r.status} /></td>
              <td>{new Date(r.updated_at).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}