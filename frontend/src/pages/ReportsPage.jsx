import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { api } from '../api/client';
import { RequireAuth, money } from '../components/ui';

export default function ReportsPage() {
  return (
    <RequireAuth roles={['MANAGER']}>
      <Dashboard />
    </RequireAuth>
  );
}

function Dashboard() {
  const [report, setReport] = useState(null);

  useEffect(() => {
    api('/ops/reports').then((d) => setReport(d.report));
  }, []);

  if (!report) return <p>Loading reports…</p>;
  const k = report.kpis;

  return (
    <>
      <p className="kicker">UC-08 · Reports & analytics</p>
      <div className="row">
        <h1>Operations pulse</h1>
        <a className="btn secondary" href="/api/ops/reports/export" onClick={(e) => {
          e.preventDefault();
          const token = localStorage.getItem('c4r_token');
          fetch('/api/ops/reports/export', { headers: { Authorization: `Bearer ${token}` } })
            .then((r) => r.blob())
            .then((blob) => {
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'cars4rent-report.csv';
              a.click();
            });
        }}>Export CSV</a>
      </div>
      <div className="stat-grid">
        <div className="stat"><b>{money(k.revenue)}</b>Revenue</div>
        <div className="stat"><b>{k.bookingCount}</b>Bookings</div>
        <div className="stat"><b>{k.utilisation}%</b>On-rent utilisation</div>
        <div className="stat"><b>{k.fleetSize}</b>Fleet size</div>
        <div className="stat"><b>{k.customers}</b>Customers</div>
        <div className="stat"><b>{k.cancelled}</b>Cancelled</div>
      </div>
      <div className="grid-2" style={{ marginTop: 22 }}>
        <div className="panel">
          <h3>Booking trend</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={report.trends}>
              <XAxis dataKey="date" hide />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="bookings" stroke="#d4a017" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="panel">
          <h3>Revenue by category</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={report.categoryRevenue}>
              <XAxis dataKey="category" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="amount" fill="#10141f" radius={6} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <table className="table" style={{ marginTop: 18 }}>
        <thead><tr><th>Reference</th><th>Customer</th><th>Vehicle</th><th>Status</th><th>Amount</th></tr></thead>
        <tbody>
          {report.recentBookings.map((b) => (
            <tr key={b.id}>
              <td>{b.reference}</td>
              <td>{b.customer}</td>
              <td>{b.vehicle}</td>
              <td>{b.status}</td>
              <td>{money(b.totalAmount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
