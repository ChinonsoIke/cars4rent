import { useAuth } from '../context/AuthContext';

export default function StatusBadge({ value }) {
  return <span className={`badge ${value || ''}`}>{(value || '').replaceAll('_', ' ')}</span>;
}

export function Field({ label, children }) {
  return (
    <div>
      <label>{label}</label>
      {children}
    </div>
  );
}

export function ErrorBox({ error }) {
  if (!error) return null;
  return <div className="error">{error}</div>;
}

export function isoDate(offsetDays = 1, hour = 10) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(hour, 0, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}

export function money(n) {
  return `$${Number(n || 0).toFixed(2)}`;
}

export function RequireAuth({ children, roles }) {
  const { user } = useAuth();
  if (!user) return <p className="panel">Please sign in to continue.</p>;
  if (roles && user.role !== 'ADMIN' && !roles.includes(user.role)) {
    return <p className="panel">You do not have access to this area.</p>;
  }
  return children;
}
