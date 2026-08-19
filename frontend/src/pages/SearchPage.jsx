import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import StatusBadge, { Field, money } from '../components/ui';

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const [locations, setLocations] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [error, setError] = useState('');
  const filters = {
    locationId: params.get('locationId') || '',
    pickupAt: params.get('pickupAt') || '',
    returnAt: params.get('returnAt') || '',
    category: params.get('category') || '',
    transmission: params.get('transmission') || '',
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    sort: params.get('sort') || '',
  };

  useEffect(() => {
    api('/vehicles/locations').then((d) => setLocations(d.locations));
  }, []);

  useEffect(() => {
    const q = new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([, v]) => v)));
    api(`/vehicles?${q}`).then((d) => { setVehicles(d.vehicles); setError(''); }).catch((e) => setError(e.message));
  }, [params.toString()]);

  function update(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }

  return (
    <>
      <p className="kicker">UC-02 · Browse & search</p>
      <h1>Available vehicles</h1>
      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="grid-4">
          <Field label="Branch">
            <select value={filters.locationId} onChange={(e) => update('locationId', e.target.value)}>
              <option value="">Any</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </Field>
          <Field label="Pickup"><input type="datetime-local" value={filters.pickupAt} onChange={(e) => update('pickupAt', e.target.value)} /></Field>
          <Field label="Return"><input type="datetime-local" value={filters.returnAt} onChange={(e) => update('returnAt', e.target.value)} /></Field>
          <Field label="Category">
            <select value={filters.category} onChange={(e) => update('category', e.target.value)}>
              <option value="">All</option>
              {['ECONOMY', 'COMPACT', 'SEDAN', 'SUV', 'VAN', 'LUXURY', 'PREMIUM'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Transmission">
            <select value={filters.transmission} onChange={(e) => update('transmission', e.target.value)}>
              <option value="">Any</option>
              <option>AUTOMATIC</option>
              <option>MANUAL</option>
            </select>
          </Field>
          <Field label="Min $/day"><input type="number" value={filters.minPrice} onChange={(e) => update('minPrice', e.target.value)} /></Field>
          <Field label="Max $/day"><input type="number" value={filters.maxPrice} onChange={(e) => update('maxPrice', e.target.value)} /></Field>
          <Field label="Sort">
            <select value={filters.sort} onChange={(e) => update('sort', e.target.value)}>
              <option value="">Relevance</option>
              <option value="price">Price</option>
              <option value="category">Category</option>
            </select>
          </Field>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {!vehicles.length && <p className="panel">No vehicles available. Broaden the search dates or filters.</p>}
      <div className="vehicle-grid">
        {vehicles.map((v) => (
          <article className="vehicle-card" key={v.id}>
            <img src={v.imageUrl} alt={`${v.make} ${v.model}`} />
            <div className="body">
              <div className="row">
                <StatusBadge value={v.category} />
                <StatusBadge value={v.status} />
              </div>
              <h3 style={{ margin: 0 }}>{v.make} {v.model}</h3>
              <div className="muted">{v.year} · {v.transmission} · {v.fuelType} · {v.location?.name}</div>
              <div className="price">{money(v.dailyRate)} <small>/ day</small></div>
              {v.estimatedTotal && filters.pickupAt && (
                <div className="muted">Est. total {money(v.estimatedTotal)} incl. tax</div>
              )}
              <Link className="btn" to={`/vehicles/${v.id}?${params.toString()}`}>View details</Link>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
