import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getSession, logoutAdmin } from '../auth.js';
import './Dashboard.css';

/* ---------- Settings you can change ---------- */
// Water level (cm) -> severity. Edit the numbers to fit your area.
function getSeverity(level) {
  if (level >= 80) return 'critical';
  if (level >= 50) return 'high';
  if (level >= 20) return 'moderate';
  return 'low';
}

const STORAGE_KEY = 'floodlog_reports';

const SAMPLE_REPORTS = [
  { id: 1, reporter: 'Maria Santos', location: 'Brgy. Centro, Main Street', water_level: 45, severity: 'moderate', description: 'Water is knee-deep near the market.', status: 'monitoring', created_at: '2026-12-08T08:30:00' },
  { id: 5, reporter: 'Juan Dela Cruz', location: 'Riverside Road', water_level: 70, severity: 'high', description: 'River is close to the road.', status: 'reported', created_at: '2026-12-08T07:50:00' },
  { id: 2, reporter: 'Ana Reyes', location: 'Riverside Road', water_level: 90, severity: 'critical', description: 'River overflowed. Road is impassable.', status: 'reported', created_at: '2026-12-08T09:15:00' },
  { id: 3, reporter: 'Pedro Lim', location: 'Mabini Subdivision', water_level: 15, severity: 'low', description: 'Minor ponding in front of the covered court.', status: 'resolved', created_at: '2026-12-07T17:40:00' },
  { id: 4, reporter: 'Liza Gomez', location: 'Bridge Crossing', water_level: 60, severity: 'high', description: 'Water rising slowly after heavy rain.', status: 'monitoring', created_at: '2026-12-08T10:05:00' },
];

const EMPTY_FORM = { reporter: '', location: '', water_level: '', description: '' };
const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'reported', label: 'Reported' },
  { value: 'monitoring', label: 'Monitoring' },
  { value: 'resolved', label: 'Resolved' },
];

function loadReports() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {
    /* ignore and use sample data */
  }
  return SAMPLE_REPORTS;
}

function formatDate(value) {
  return new Date(value).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/* Looks at the active reports and finds patterns worth warning about */
function getTrendAlerts(reports) {
  const alerts = [];
  const active = reports.filter((r) => r.status !== 'resolved');

  // Group active reports by location
  const byLocation = {};
  active.forEach((r) => {
    const key = r.location.trim().toLowerCase();
    (byLocation[key] = byLocation[key] || []).push(r);
  });

  Object.values(byLocation).forEach((group) => {
    if (group.length < 2) return;
    const sorted = [...group].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    const first = sorted[0];
    const last = sorted[sorted.length - 1];

    if (last.water_level > first.water_level) {
      alerts.push({
        id: `rise-${last.id}`,
        level: 'danger',
        title: `Water is rising at ${last.location}`,
        text: `Reports went from ${first.water_level} cm to ${last.water_level} cm.`,
      });
    } else {
      alerts.push({
        id: `multi-${last.id}`,
        level: 'warn',
        title: `Repeated reports at ${last.location}`,
        text: `${group.length} active reports from the same area.`,
      });
    }
  });

  const critical = active.filter((r) => r.severity === 'critical').length;
  if (critical > 0) {
    alerts.push({
      id: 'critical',
      level: 'danger',
      title: `${critical} critical ${critical === 1 ? 'report needs' : 'reports need'} attention`,
      text: 'Water level is 80 cm or higher. Review and update the status.',
    });
  }

  return alerts;
}

function Dashboard() {
  const [reports, setReports] = useState(loadReports);
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState(EMPTY_FORM);

  const navigate = useNavigate();
  const [admin, setAdmin] = useState(getSession);
  const isAdmin = Boolean(admin);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
    } catch {
      /* storage unavailable, keep working without saving */
    }
  }, [reports]);

  const stats = {
    total: reports.length,
    active: reports.filter((r) => r.status !== 'resolved').length,
    critical: reports.filter((r) => r.severity === 'critical' && r.status !== 'resolved').length,
    resolved: reports.filter((r) => r.status === 'resolved').length,
  };
  const alerts = getTrendAlerts(reports);

  /* ----- Report form ----- */
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const formSeverity = form.water_level === '' ? null : getSeverity(Number(form.water_level));

  const handleSubmit = (e) => {
    e.preventDefault();
    const level = Number(form.water_level);
    const newReport = {
      id: Date.now(),
      reporter: form.reporter.trim(),
      location: form.location.trim(),
      water_level: level,
      severity: getSeverity(level),
      description: form.description.trim(),
      status: 'reported',
      created_at: new Date().toISOString(),
    };
    setReports([newReport, ...reports]);
    setForm(EMPTY_FORM);
  };

  /* ----- Admin only actions ----- */
  const updateStatus = (id, status) => {
    if (!isAdmin) return;
    setReports(reports.map((r) => (r.id === id ? { ...r, status } : r)));
  };

  const deleteReport = (id) => {
    if (!isAdmin) return;
    if (!window.confirm('Delete this report?')) return;
    setReports(reports.filter((r) => r.id !== id));
  };

  const handleLogout = () => {
    logoutAdmin();
    setAdmin(null);
  };

  const visibleReports = filter === 'all' ? reports : reports.filter((r) => r.status === filter);

  const logo = (
    <Link to="/" className="fd-logo">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2C12 2 5 10 5 15a7 7 0 0014 0c0-5-7-13-7-13z" />
      </svg>
      FloodLog
    </Link>
  );

  /* ---------- Dashboard ---------- */
  return (
    <div className="fd-page">
      <header className="fd-header">
        <div className="fd-header-inner">
          {logo}
          <div className="fd-header-actions">
            {isAdmin ? (
              <>
                <span className="fd-admin-badge">Admin: {admin.name}</span>
                <button className="fd-back" onClick={handleLogout}>Log out</button>
              </>
            ) : (
              <button className="fd-back" onClick={() => navigate('/admin')}>Admin login</button>
            )}
            <Link to="/" className="fd-back">Back to home</Link>
          </div>
        </div>
        <div className="fd-header-title">
          <h1>Dashboard</h1>
          <p>Track flood reports and update their status in one place.</p>
        </div>
      </header>

      <main className="fd-main">
        <section className="fd-stats" aria-label="Summary">
          <div className="fd-stat">
            <span className="fd-stat-value">{stats.total}</span>
            <span className="fd-stat-label">Total reports</span>
          </div>
          <div className="fd-stat">
            <span className="fd-stat-value">{stats.active}</span>
            <span className="fd-stat-label">Active</span>
          </div>
          <div className="fd-stat fd-stat-critical">
            <span className="fd-stat-value">{stats.critical}</span>
            <span className="fd-stat-label">Critical</span>
          </div>
          <div className="fd-stat">
            <span className="fd-stat-value">{stats.resolved}</span>
            <span className="fd-stat-label">Resolved</span>
          </div>
        </section>

        <section className="fd-card fd-alerts" aria-label="Trend alerts">
          <h2>Trend alerts</h2>
          {alerts.length === 0 ? (
            <p className="fd-empty fd-empty-small">No trends detected. Alerts appear when reports pile up or water keeps rising in one area.</p>
          ) : (
            <ul>
              {alerts.map((a) => (
                <li key={a.id} className={`fd-alert fd-alert-${a.level}`}>
                  <strong>{a.title}</strong>
                  <span>{a.text}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="fd-grid">
          <section className="fd-card fd-form-card">
            <h2>Report a flood</h2>
            <form onSubmit={handleSubmit}>
              <label htmlFor="reporter">Your name</label>
              <input
                id="reporter"
                name="reporter"
                value={form.reporter}
                onChange={handleChange}
                placeholder="Who is reporting?"
                required
              />

              <label htmlFor="location">Location</label>
              <input
                id="location"
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="Street, barangay, or landmark"
                required
              />

              <label htmlFor="water_level">Water level (cm)</label>
              <input
                id="water_level"
                name="water_level"
                type="number"
                min="0"
                value={form.water_level}
                onChange={handleChange}
                placeholder="Enter the water height"
                required
              />
              <div className="fd-auto-severity" aria-live="polite">
                <span>Severity (automatic)</span>
                {formSeverity ? (
                  <span className={`fd-pill sev-${formSeverity}`}>{formSeverity}</span>
                ) : (
                  <span className="fd-hint">Enter a water level</span>
                )}
              </div>
              <p className="fd-hint">Low: under 20 cm. Moderate: 20 to 49. High: 50 to 79. Critical: 80 or more.</p>

              <label htmlFor="description">What is happening?</label>
              <textarea
                id="description"
                name="description"
                rows="3"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the situation"
              />

              <button type="submit" className="fd-btn">Submit report</button>
            </form>
          </section>

          <section className="fd-card fd-table-card">
            <div className="fd-table-top">
              <h2>Flood reports</h2>
              <div className="fd-filters" role="tablist">
                {FILTERS.map((f) => (
                  <button
                    key={f.value}
                    role="tab"
                    aria-selected={filter === f.value}
                    className={filter === f.value ? 'fd-filter active' : 'fd-filter'}
                    onClick={() => setFilter(f.value)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {!isAdmin && (
              <p className="fd-hint fd-admin-note">Log in as admin to change a report's status or delete it.</p>
            )}

            {visibleReports.length === 0 ? (
              <p className="fd-empty">No reports here yet. Add one using the form.</p>
            ) : (
              <div className="fd-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Location</th>
                      <th>Reporter</th>
                      <th>Water level</th>
                      <th>Severity</th>
                      <th>Status</th>
                      <th>Reported</th>
                      {isAdmin && <th></th>}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleReports.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.location}</strong>
                          {r.description && <span className="fd-desc">{r.description}</span>}
                        </td>
                        <td>{r.reporter}</td>
                        <td>{r.water_level} cm</td>
                        <td>
                          <span className={`fd-pill sev-${r.severity}`}>{r.severity}</span>
                        </td>
                        <td>
                          {isAdmin ? (
                            <select
                              className={`fd-status st-${r.status}`}
                              value={r.status}
                              onChange={(e) => updateStatus(r.id, e.target.value)}
                              aria-label={`Status for ${r.location}`}
                            >
                              <option value="reported">Reported</option>
                              <option value="monitoring">Monitoring</option>
                              <option value="resolved">Resolved</option>
                            </select>
                          ) : (
                            <span className={`fd-pill stp-${r.status}`}>{r.status}</span>
                          )}
                        </td>
                        <td className="fd-date">{formatDate(r.created_at)}</td>
                        {isAdmin && (
                          <td>
                            <button className="fd-delete" onClick={() => deleteReport(r.id)}>
                              Delete
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default Dashboard;