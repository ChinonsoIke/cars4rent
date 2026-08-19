import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import SearchPage from './pages/SearchPage';
import VehiclePage from './pages/VehiclePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import BookPage from './pages/BookPage';
import PayPage from './pages/PayPage';
import BookingsPage from './pages/BookingsPage';
import CheckoutPage from './pages/CheckoutPage';
import ReturnPage from './pages/ReturnPage';
import FleetPage from './pages/FleetPage';
import ReportsPage from './pages/ReportsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/vehicles/:id" element={<VehiclePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/book/:vehicleId" element={<BookPage />} />
            <Route path="/pay/:bookingId" element={<PayPage />} />
            <Route path="/bookings" element={<BookingsPage />} />
            <Route path="/staff/checkout" element={<CheckoutPage />} />
            <Route path="/staff/return" element={<ReturnPage />} />
            <Route path="/fleet" element={<FleetPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
