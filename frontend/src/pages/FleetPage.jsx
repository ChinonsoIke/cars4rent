import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge, { ErrorBox, Field, RequireAuth, money } from '../components/ui';

export default function FleetPage() {
  return (
    <RequireAuth roles={['STAFF', 'FLEET_MANAGER', 'MANAGER']}>
      <Fleet />
    </RequireAuth>
  );
}

const empty = {
  make: 'Kia', model: 'Forte', year: 2024, color: 'Snow White', registrationPlate: '',
  category: 'COMPACT', transmission: 'AUTOMATIC', fuelType: 'PETROL', seatingCapacity: 5,
  dailyRate: 45, locationId: '', imageUrl: 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=1400&q=80',
  odometer: 1200, status: 'AVAILABLE',
};

function Fleet() {
  const { canFleet } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [locations, setLocations] = useState([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');

  async function load() {
    const [v, l] = await Promise.all([api('/ops/vehicles'), api('/vehicles/locations')]);
    setVehicles(v.vehicles);
    setLocations(l.locations);
    setForm((f) => ({ ...f, locationId: f.locationId || l.locations[0]?.id || '' }));
  }

  useEffect(() => { load().catch((e) => setError(e.message)); }, []);

  async function create(e) {
    e.preventDefault();
    try {
      await api('/ops/vehicles', { method: 'POST', body: JSON.stringify(form) });
      setForm({ ...empty, locationId: form.locationId, registrationPlate: '' });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function setStatus(id, status) {
    try {
      await api(`/ops/vehicles/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <p className="kicker">UC-07 · Fleet management</p>
      <h1>Ops fleet</h1>
      <ErrorBox error={error} />
      <table className="table">
        <thead>
          <tr><th>Plate</th><th>Vehicle</th><th>Branch</th><th>Rate</th><th>Status</th><th></th></tr>
        </thead>
        <tbody>
          {vehicles.map((v) => (
            <tr key={v.id}>
              <td>{v.registrationPlate}</td>
              <td>{v.make} {v.model}</td>
              <td>{v.location?.name}</td>
              <td>{money(v.dailyRate)}</td>
              <td><StatusBadge value={v.status} /></td>
              <td>
                {canFleet && v.status !== 'RETIRED' && (
                  <div className="row">
                    <button className="btn secondary" onClick={() => setStatus(v.id, 'UNDER_MAINTENANCE')}>Maintenance</button>
                    <button className="btn danger" onClick={() => setStatus(v.id, 'RETIRED')}>Retire</button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {canFleet && (
        <form className="panel" style={{ marginTop: 20 }} onSubmit={create}>
          <h2>Add vehicle</h2>
          <div className="grid-3">
            {['make', 'model', 'color', 'registrationPlate'].map((key) => (
              <Field key={key} label={key}><input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} required /></Field>
            ))}
            <Field label="Year"><input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} /></Field>
            <Field label="Daily rate"><input type="number" value={form.dailyRate} onChange={(e) => setForm({ ...form, dailyRate: Number(e.target.value) })} /></Field>
            <Field label="Category">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {['ECONOMY', 'COMPACT', 'SEDAN', 'SUV', 'VAN', 'LUXURY', 'PREMIUM'].map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Branch">
              <select value={form.locationId} onChange={(e) => setForm({ ...form, locationId: e.target.value })}>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </Field>
            <Field label="Image URL"><input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} /></Field>
          </div>
          <button className="btn" style={{ marginTop: 12 }}>Save vehicle</button>
        </form>
      )}
    </>
  );
}
