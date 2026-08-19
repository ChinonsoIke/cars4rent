import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge, { ErrorBox, money } from '../components/ui';

export default function VehiclePage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [vehicle, setVehicle] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const q = params.toString();
    api(`/vehicles/${id}${q ? `?${q}` : ''}`)
      .then((d) => setVehicle(d.vehicle))
      .catch((e) => setError(e.message));
  }, [id, params]);

  if (!vehicle) return <p>{error || 'Loading…'}</p>;

  const bookTo = user
    ? `/book/${vehicle.id}?${params.toString()}`
    : `/login?next=/book/${vehicle.id}?${params.toString()}`;

  return (
    <div className="detail">
      <img src={vehicle.imageUrl} alt={`${vehicle.make} ${vehicle.model}`} />
      <div className="panel">
        <p className="kicker">{vehicle.location?.name}</p>
        <h1>{vehicle.make} {vehicle.model}</h1>
        <div className="row">
          <StatusBadge value={vehicle.category} />
          <StatusBadge value={vehicle.status} />
        </div>
        <p className="muted">{vehicle.year} · {vehicle.color} · {vehicle.seatingCapacity} seats · {vehicle.fuelType} · {vehicle.transmission}</p>
        <div className="chips">
          {(vehicle.features || []).map((f) => <span className="chip" key={f}>{f}</span>)}
        </div>
        <p>Mileage allowance {vehicle.mileageAllowanceKm} km/day · excess {money(vehicle.excessMileageRate)}/km · min age {vehicle.minAge}</p>
        <div className="price">{money(vehicle.dailyRate)} <small>/ day</small></div>
        {vehicle.estimatedTotal && <p>Estimated total for selected dates: <b>{money(vehicle.estimatedTotal)}</b> incl. tax</p>}
        <ErrorBox error={error} />
        <div className="row">
          <button className="btn" onClick={() => navigate(bookTo)}>Book this car</button>
          <Link className="btn secondary" to={`/search?${params.toString()}`}>Back to search</Link>
        </div>
      </div>
    </div>
  );
}
