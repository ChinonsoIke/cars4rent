import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout, isStaff, canFleet, canReports } = useAuth();

  return (
    <div className="shell">
      <header className="nav">
        <NavLink to="/" className="brand">Cars<span>4</span>Rent</NavLink>
        <nav className="nav-links">
          <NavLink to="/search">Fleet</NavLink>
          {user?.role === 'CUSTOMER' && <NavLink to="/bookings">My bookings</NavLink>}
          {isStaff && <NavLink to="/staff/checkout">Checkout</NavLink>}
          {isStaff && <NavLink to="/staff/return">Returns</NavLink>}
          {(canFleet || isStaff) && <NavLink to="/fleet">Ops fleet</NavLink>}
          {canReports && <NavLink to="/reports">Reports</NavLink>}
          {!user && <NavLink to="/login">Sign in</NavLink>}
          {!user && <NavLink to="/register">Join</NavLink>}
          {user && (
            <>
              <span className="muted">{user.firstName} · {user.role.replace('_', ' ')}</span>
              <button className="btn ghost" onClick={logout}>Sign out</button>
            </>
          )}
        </nav>
      </header>
      <main className="main">
        <Outlet />
      </main>
      <footer className="footer">
        <div>Cars4Rent · CS425 Vehicle Rental Management System</div>
        <div>Pay with test card 4242 4242 4242 4242 · decline with 4000 0000 0000 0002</div>
      </footer>
    </div>
  );
}
