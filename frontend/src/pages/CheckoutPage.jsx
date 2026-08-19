import { useState } from 'react';
import { api } from '../api/client';
import StatusBadge, { ErrorBox, Field, RequireAuth, money } from '../components/ui';

export default function CheckoutPage() {
  return (
    <RequireAuth roles={['STAFF', 'FLEET_MANAGER', 'MANAGER']}>
      <Desk />
    </RequireAuth>
  );
}

function Desk() {
  const [q, setQ] = useState('C4R-20260820-DEMO');
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    licenseVerified: true,
    odometerOut: 0,
    fuelLevelOut: 'FULL',
    depositAmount: 300,
    conditionOut: 'Clean interior\nNo dashboard lights',
  });

  async function lookup(e) {
    e.preventDefault();
    try {
      const data = await api(`/staff/lookup?q=${encodeURIComponent(q)}`);
      setBooking(data.booking);
      setForm((f) => ({ ...f, odometerOut: data.booking.vehicle.odometer }));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function checkout(e) {
    e.preventDefault();
    try {
      const data = await api('/staff/checkout', {
        method: 'POST',
        body: JSON.stringify({
          reference: booking.reference,
          licenseVerified: form.licenseVerified,
          odometerOut: Number(form.odometerOut),
          fuelLevelOut: form.fuelLevelOut,
          depositAmount: Number(form.depositAmount),
          conditionOut: form.conditionOut.split('\n').filter(Boolean),
        }),
      });
      setBooking(data.booking);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <p className="kicker">UC-06 · Vehicle check-out</p>
      <h1>Counter checkout</h1>
      <form className="panel row" onSubmit={lookup}>
        <Field label="Booking reference">
          <input value={q} onChange={(e) => setQ(e.target.value)} />
        </Field>
        <button className="btn" style={{ marginTop: 22 }}>Retrieve</button>
      </form>
      <ErrorBox error={error} />
      {booking && (
        <div className="detail" style={{ marginTop: 18 }}>
          <div className="panel">
            <h2>{booking.reference}</h2>
            <p>{booking.customer.firstName} {booking.customer.lastName} · licence {booking.customer.driversLicenceNumber}</p>
            <p>{booking.vehicle.make} {booking.vehicle.model} · {booking.vehicle.registrationPlate}</p>
            <p>{money(booking.totalAmount)} prepaid · <StatusBadge value={booking.status} /></p>
            {booking.agreement && <p className="success">Agreement created. Deposit hold {money(booking.agreement.depositAmount)}.</p>}
          </div>
          {booking.status === 'PAID' && (
            <form className="panel" onSubmit={checkout}>
              <label style={{ textTransform: 'none' }}>
                <input type="checkbox" checked={form.licenseVerified} onChange={(e) => setForm({ ...form, licenseVerified: e.target.checked })} />
                {' '}Photo ID and licence match the booking
              </label>
              <Field label="Odometer out"><input type="number" value={form.odometerOut} onChange={(e) => setForm({ ...form, odometerOut: e.target.value })} /></Field>
              <Field label="Fuel">
                <select value={form.fuelLevelOut} onChange={(e) => setForm({ ...form, fuelLevelOut: e.target.value })}>
                  {['FULL', '3/4', '1/2', '1/4', 'EMPTY'].map((f) => <option key={f}>{f}</option>)}
                </select>
              </Field>
              <Field label="Deposit hold"><input type="number" value={form.depositAmount} onChange={(e) => setForm({ ...form, depositAmount: e.target.value })} /></Field>
              <Field label="Inspection notes (one per line)">
                <textarea rows="4" value={form.conditionOut} onChange={(e) => setForm({ ...form, conditionOut: e.target.value })} />
              </Field>
              <button className="btn">Generate rental agreement</button>
            </form>
          )}
        </div>
      )}
    </>
  );
}
