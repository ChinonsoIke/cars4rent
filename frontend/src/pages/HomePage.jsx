import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { Field, isoDate } from '../components/ui';

export default function HomePage() {
  const navigate = useNavigate();
  const [locations, setLocations] = useState([]);
  const [form, setForm] = useState({
    locationId: '',
    pickupAt: isoDate(1),
    returnAt: isoDate(4),
    category: '',
  });

  useEffect(() => {
    api('/vehicles/locations').then((d) => setLocations(d.locations)).catch(() => {});
  }, []);

  function search(e) {
    e.preventDefault();
    const params = new URLSearchParams(
      Object.fromEntries(Object.entries(form).filter(([, v]) => v))
    );
    navigate(`/search?${params.toString()}`);
  }

  return (
    <>
      <section className="hero">
        <div>
          <div className="kicker">Iowa · Multi-branch fleet</div>
          <h1>The keys are already on the way.</h1>
          <p>
            Cars4Rent is a full rental desk in a browser — search live availability, lock a car,
            pay, then let staff handle pickup and return without a clipboard.
          </p>
        </div>
        <form className="search-card" onSubmit={search}>
          <h2>Find a car</h2>
          <div className="grid-2">
            <Field label="Pickup branch">
              <select value={form.locationId} onChange={(e) => setForm({ ...form, locationId: e.target.value })}>
                <option value="">Any branch</option>
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>{l.name} · {l.city}</option>
                ))}
              </select>
            </Field>
            <Field label="Category">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="">All</option>
                {['ECONOMY', 'COMPACT', 'SEDAN', 'SUV', 'VAN', 'LUXURY', 'PREMIUM'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Pickup">
              <input type="datetime-local" value={form.pickupAt} onChange={(e) => setForm({ ...form, pickupAt: e.target.value })} />
            </Field>
            <Field label="Return">
              <input type="datetime-local" value={form.returnAt} onChange={(e) => setForm({ ...form, returnAt: e.target.value })} />
            </Field>
          </div>
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn" type="submit">Show available cars</button>
            <Link to="/search" className="btn secondary">Browse catalogue</Link>
          </div>
        </form>
      </section>
      <section>
        <p className="kicker">How it works</p>
        <div className="stat-grid">
          <div className="stat"><b>01</b>Search by dates, branch, and class</div>
          <div className="stat"><b>02</b>Book as a verified customer 21+</div>
          <div className="stat"><b>03</b>Pay in 15 minutes to keep the hold</div>
          <div className="stat"><b>04</b>Staff checkout, inspect, and return</div>
        </div>
      </section>
    </>
  );
}
