import { useEffect, useState } from 'react';
import { api } from '../api/client';
import StatusBadge, { ErrorBox, RequireAuth, money } from '../components/ui';

export default function BookingsPage() {
  return (
    <RequireAuth roles={['CUSTOMER']}>
      <List />
    </RequireAuth>
  );
}

function List() {
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');

  async function load() {
    const data = await api('/bookings');
    setBookings(data.bookings);
  }

  useEffect(() => { load().catch((e) => setError(e.message)); }, []);

  async function cancel(id) {
    if (!confirm('Cancel this booking? Refunds follow the 48-hour policy.')) return;
    try {
      await api(`/bookings/${id}/cancel`, { method: 'POST' });
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      <p className="kicker">UC-05 · Booking management</p>
      <h1>My bookings</h1>
      <ErrorBox error={error} />
      <table className="table">
        <thead>
          <tr>
            <th>Reference</th><th>Vehicle</th><th>Dates</th><th>Total</th><th>Status</th><th></th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => (
            <tr key={b.id}>
              <td>{b.reference}</td>
              <td>{b.vehicle.make} {b.vehicle.model}</td>
              <td>{new Date(b.pickupAt).toLocaleDateString()} – {new Date(b.returnAt).toLocaleDateString()}</td>
              <td>{money(b.totalAmount)}{b.refundAmount ? ` / refund ${money(b.refundAmount)}` : ''}</td>
              <td><StatusBadge value={b.status} /></td>
              <td>
                {['PAID', 'PENDING_PAYMENT'].includes(b.status) && (
                  <button className="btn danger" onClick={() => cancel(b.id)}>Cancel</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
