import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { ErrorBox, Field, RequireAuth, money } from '../components/ui';

export default function PayPage() {
  return (
    <RequireAuth roles={['CUSTOMER']}>
      <PayForm />
    </RequireAuth>
  );
}

function PayForm() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');
  const [card, setCard] = useState({ name: 'Jordan Adeyemi', cardNumber: '4242424242424242', method: 'CARD' });

  useEffect(() => {
    api(`/bookings/${bookingId}`).then((d) => setBooking(d.booking)).catch((e) => setError(e.message));
  }, [bookingId]);

  async function submit(e) {
    e.preventDefault();
    try {
      await api(`/bookings/${bookingId}/pay`, { method: 'POST', body: JSON.stringify(card) });
      navigate('/bookings');
    } catch (err) {
      setError(err.message);
    }
  }

  if (!booking) return <p>{error || 'Loading…'}</p>;

  return (
    <div className="detail">
      <div className="panel">
        <p className="kicker">UC-04 · Payment</p>
        <h1>Pay {booking.reference}</h1>
        <p>{booking.vehicle.make} {booking.vehicle.model}</p>
        <p>{new Date(booking.pickupAt).toLocaleString()} → {new Date(booking.returnAt).toLocaleString()}</p>
        <p>Base {money(booking.baseAmount)} · add-ons {money(booking.addOnAmount)} · tax {money(booking.taxAmount)}</p>
        <h2>{money(booking.totalAmount)}</h2>
        {booking.expiresAt && <p className="muted">Hold expires {new Date(booking.expiresAt).toLocaleTimeString()}.</p>}
      </div>
      <form className="panel" onSubmit={submit}>
        <Field label="Name on card"><input value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} /></Field>
        <Field label="Card number">
          <input value={card.cardNumber} onChange={(e) => setCard({ ...card, cardNumber: e.target.value })} />
        </Field>
        <p className="muted">Sandbox gateway. 4242… succeeds, 4000000000000002 declines. Card data is not stored.</p>
        <ErrorBox error={error} />
        <button className="btn" type="submit">Charge and confirm</button>
      </form>
    </div>
  );
}
