import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ErrorBox, Field, RequireAuth, isoDate, money } from '../components/ui';

export default function BookPage() {
  return (
    <RequireAuth roles={['CUSTOMER']}>
      <BookForm />
    </RequireAuth>
  );
}

function BookForm() {
  const { vehicleId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [vehicle, setVehicle] = useState(null);
  const [locations, setLocations] = useState([]);
  const [addOns, setAddOns] = useState([]);
  const [selected, setSelected] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    pickupAt: params.get('pickupAt') || isoDate(1),
    returnAt: params.get('returnAt') || isoDate(4),
    pickupLocationId: params.get('locationId') || '',
    returnLocationId: params.get('locationId') || '',
  });

  useEffect(() => {
    api(`/vehicles/${vehicleId}?pickupAt=${form.pickupAt}&returnAt=${form.returnAt}`).then((d) => {
      setVehicle(d.vehicle);
      setForm((f) => ({
        ...f,
        pickupLocationId: f.pickupLocationId || d.vehicle.locationId,
        returnLocationId: f.returnLocationId || d.vehicle.locationId,
      }));
    });
    api('/vehicles/locations').then((d) => setLocations(d.locations));
    api('/vehicles/addons').then((d) => setAddOns(d.addOns));
  }, [vehicleId]);

  async function submit(e) {
    e.preventDefault();
    try {
      const data = await api('/bookings', {
        method: 'POST',
        body: JSON.stringify({ ...form, vehicleId, addOnCodes: selected }),
      });
      navigate(`/pay/${data.booking.id}`);
    } catch (err) {
      setError(err.message);
    }
  }

  if (!vehicle) return <p>Loading…</p>;

  return (
    <form className="panel" onSubmit={submit}>
      <p className="kicker">UC-03 · Booking</p>
      <h1>Reserve the {vehicle.make} {vehicle.model}</h1>
      <p className="muted">Booking as {user.firstName}. Minimum age for this car is {vehicle.minAge}.</p>
      <div className="grid-2">
        <Field label="Pickup">
          <input type="datetime-local" value={form.pickupAt} onChange={(e) => setForm({ ...form, pickupAt: e.target.value })} />
        </Field>
        <Field label="Return">
          <input type="datetime-local" value={form.returnAt} onChange={(e) => setForm({ ...form, returnAt: e.target.value })} />
        </Field>
        <Field label="Pickup branch">
          <select value={form.pickupLocationId} onChange={(e) => setForm({ ...form, pickupLocationId: e.target.value })}>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </Field>
        <Field label="Return branch">
          <select value={form.returnLocationId} onChange={(e) => setForm({ ...form, returnLocationId: e.target.value })}>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </Field>
      </div>
      <h3>Add-ons</h3>
      {addOns.map((a) => (
        <label key={a.code} style={{ display: 'flex', gap: 8, textTransform: 'none', letterSpacing: 0, marginBottom: 8 }}>
          <input
            type="checkbox"
            checked={selected.includes(a.code)}
            onChange={(e) => setSelected(e.target.checked ? [...selected, a.code] : selected.filter((c) => c !== a.code))}
          />
          {a.name} · {money(a.dailyRate)}/day
        </label>
      ))}
      {vehicle.estimatedTotal && <p>Guide price for the selected dates: <b>{money(vehicle.estimatedTotal)}</b> before add-ons.</p>}
      <ErrorBox error={error} />
      <button className="btn" type="submit">Confirm reservation</button>
    </form>
  );
}
