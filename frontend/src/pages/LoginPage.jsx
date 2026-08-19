import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ErrorBox, Field } from '../components/ui';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: 'customer@cars4rent.com', password: 'Customer123!' });
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    try {
      const user = await login(form.email, form.password);
      const next = new URLSearchParams(location.search).get('next');
      if (next) navigate(next);
      else if (['STAFF', 'FLEET_MANAGER', 'MANAGER', 'ADMIN'].includes(user.role)) navigate('/staff/checkout');
      else navigate('/search');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="panel" style={{ maxWidth: 460, margin: '40px auto' }}>
      <p className="kicker">UC-01</p>
      <h1>Sign in</h1>
      <form onSubmit={submit} className="grid-2" style={{ gridTemplateColumns: '1fr' }}>
        <Field label="Email"><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label="Password"><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
        <ErrorBox error={error} />
        <button className="btn" type="submit">Enter garage</button>
      </form>
      <p className="muted">New here? <Link to="/register">Create an account</Link></p>
      <p className="muted">Demo: customer@cars4rent.com · staff@cars4rent.com · fleet@cars4rent.com · manager@cars4rent.com · admin@cars4rent.com (passwords match the role, e.g. Customer123!)</p>
    </div>
  );
}
