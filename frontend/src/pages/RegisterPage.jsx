import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ErrorBox, Field } from '../components/ui';

export default function RegisterPage() {
  const { register, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '',
    driversLicenceNumber: '', licenceExpiry: '2030-01-01', dateOfBirth: '1998-05-12', password: '',
  });
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    try {
      await register(form);
      await login(form.email, form.password);
      navigate('/search');
    } catch (err) {
      setError(err.message);
    }
  }

  function set(key) {
    return (e) => setForm({ ...form, [key]: e.target.value });
  }

  return (
    <div className="panel" style={{ maxWidth: 720, margin: '20px auto' }}>
      <p className="kicker">UC-01 · Registration</p>
      <h1>Create a driver profile</h1>
      <form onSubmit={submit}>
        <div className="grid-2">
          <Field label="First name"><input required value={form.firstName} onChange={set('firstName')} /></Field>
          <Field label="Last name"><input required value={form.lastName} onChange={set('lastName')} /></Field>
          <Field label="Email"><input required type="email" value={form.email} onChange={set('email')} /></Field>
          <Field label="Phone"><input value={form.phone} onChange={set('phone')} /></Field>
          <Field label="Driver licence #"><input required value={form.driversLicenceNumber} onChange={set('driversLicenceNumber')} /></Field>
          <Field label="Licence expiry"><input type="date" value={form.licenceExpiry} onChange={set('licenceExpiry')} /></Field>
          <Field label="Date of birth"><input type="date" value={form.dateOfBirth} onChange={set('dateOfBirth')} /></Field>
          <Field label="Password (8+ chars)"><input required type="password" value={form.password} onChange={set('password')} /></Field>
        </div>
        <ErrorBox error={error} />
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn" type="submit">Create account</button>
          <Link to="/login">Already registered</Link>
        </div>
      </form>
    </div>
  );
}
