import { useState } from 'react';
import { api } from '../api/client';
import StatusBadge, { ErrorBox, Field, RequireAuth, money } from '../components/ui';

export default function ReturnPage() {
  return (
    <RequireAuth roles={['STAFF', 'FLEET_MANAGER', 'MANAGER']}>
      <Desk />
    </RequireAuth>
  );
}

function Desk() {
  const [q, setQ] = useState('C4R-20260818-LIVE');
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    odometerIn: 0,
    fuelLevelIn: 'FULL',
    damageCharge: 0,
    sendToMaintenance: false,
    conditionIn: 'Returned clean',
  });

  async function lookup(e) {
    e.preventDefault();
    try {
      const data = await api(`/staff/lookup?q=${encodeURIComponent(q)}`);
      setBooking(data.booking);
      setForm((f) => ({
        ...f,
        odometerIn: (data.booking.agreement?.odometerOut || data.booking.vehicle.odometer) + 80,
      }));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function checkin(e) {
    e.preventDefault();
    try {
      const data = await api('/staff/checkin', {
        method: 'POST',
        body: JSON.stringify({
          reference: booking.reference,
          odometerIn: Number(form.odometerIn),
          fuelLevelIn: form.fuelLevelIn,
          damageCharge: Number(form.damageCharge),
          sendToMaintenance: form.sendToMaintenance,
          conditionIn: form.conditionIn.split('\n').filter(Boolean),
        }),
      });
      setBooking(data.booking);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <p className="kicker">UC-06 · Vehicle check-in</p>
      <h1>Return desk</h1>
      <form className="panel row" onSubmit={lookup}>
        <Field label="Booking or agreement reference">
          <input value={q} onChange={(e) => setQ(e.target.value)} />
        </Field>
        <button className="btn" style={{ marginTop: 22 }}>Retrieve</button>
      </form>
      <ErrorBox error={error} />
      {booking && (
        <div className="detail" style={{ marginTop: 18 }}>
          <div className="panel">
            <h2>{booking.reference} · <StatusBadge value={booking.status} /></h2>
            <p>{booking.vehicle.make} {booking.vehicle.model}</p>
            {booking.agreement && (
              <p>Out: {booking.agreement.odometerOut} km · {booking.agreement.fuelLevelOut}</p>
            )}
            {booking.invoices?.filter((i) => i.type === 'FINAL').map((i) => (
              <p key={i.id} className="success">Final invoice {money(i.total)}</p>
            ))}
          </div>
          {booking.status === 'ACTIVE' && (
            <form className="panel" onSubmit={checkin}>
              <Field label="Odometer in"><input type="number" value={form.odometerIn} onChange={(e) => setForm({ ...form, odometerIn: e.target.value })} /></Field>
              <Field label="Fuel in">
                <select value={form.fuelLevelIn} onChange={(e) => setForm({ ...form, fuelLevelIn: e.target.value })}>
                  {['FULL', '3/4', '1/2', '1/4', 'EMPTY'].map((f) => <option key={f}>{f}</option>)}
                </select>
              </Field>
              <Field label="Damage charge">
                <input type="number" value={form.damageCharge} onChange={(e) => setForm({ ...form, damageCharge: e.target.value })} />
              </Field>
              <Field label="Return inspection">
                <textarea rows="3" value={form.conditionIn} onChange={(e) => setForm({ ...form, conditionIn: e.target.value })} />
              </Field>
              <label style={{ textTransform: 'none' }}>
                <input type="checkbox" checked={form.sendToMaintenance} onChange={(e) => setForm({ ...form, sendToMaintenance: e.target.checked })} />
                {' '}Send vehicle to maintenance
              </label>
              <button className="btn">Complete return & invoice</button>
            </form>
          )}
        </div>
      )}
    </>
  );
}
