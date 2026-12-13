import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  getSession,
  getAuthToken,
  logoutAdmin,
} from '../auth.js';
import './Dashboard.css';

const API_URL = 'http://localhost:5000/api/reports';

const EMPTY_FORM = {
  reporter_name: '',
  contact_num: '',
  barangay: '',
  purok: '',
  water_level_cm: '',
  description: '',
};

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'verified', label: 'Verified' },
  { value: 'monitoring', label: 'Monitoring' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'rejected', label: 'Rejected' },
];

function getSeverity(level) {
  if (level >= 80) return 'critical';
  if (level >= 50) return 'high';
  if (level >= 20) return 'moderate';
  return 'low';
}

function normalizeReport(report) {
  const barangay = report.barangay || '';
  const purok = report.purok || '';

  return {
    ...report,
    id: report.id,
    reporter: report.reporter || '',
    location: report.location || `${purok}, ${barangay}`,
    barangay,
    purok,
    water_level: Number(report.water_level),
    severity: String(report.severity).toLowerCase(),
    status: String(report.status).toLowerCase(),
  };
}

function formatDate(value) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getTrendAlerts(reports) {
  const alerts = [];

  const active = reports.filter(
    (r) => !['resolved', 'rejected'].includes(r.status)
  );

  const byLocation = {};

  active.forEach((report) => {
    const key = report.location.trim().toLowerCase();

    (byLocation[key] = byLocation[key] || []).push(report);
  });

  Object.values(byLocation).forEach((group) => {
    if (group.length < 2) return;

    const sorted = [...group].sort(
      (a, b) => new Date(a.observed_at) - new Date(b.observed_at)
    );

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

  const critical = active.filter(
    (r) => r.severity === 'critical'
  ).length;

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

async function getResponseData(response) {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Request failed.');
  }

  return data;
}

function Dashboard() {
  const navigate = useNavigate();

  const [reports, setReports] = useState([]);
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState(EMPTY_FORM);

  const [admin, setAdmin] = useState(getSession);
  const isAdmin = Boolean(admin);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyReportId, setBusyReportId] = useState(null);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // GET reports directly from MySQL through the backend.
  const loadReports = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const response = await fetch(API_URL);
      const data = await getResponseData(response);

      setReports((data.reports || []).map(normalizeReport));
    } catch (err) {
      setError(err.message || 'Unable to load flood reports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const stats = {
    total: reports.length,

    active: reports.filter(
      (r) => !['resolved', 'rejected'].includes(r.status)
    ).length,

    critical: reports.filter(
      (r) =>
        r.severity === 'critical' &&
        !['resolved', 'rejected'].includes(r.status)
    ).length,

    resolved: reports.filter(
      (r) => r.status === 'resolved'
    ).length,
  };

  const alerts = getTrendAlerts(reports);

  const handleChange = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const formSeverity =
    form.water_level_cm === ''
      ? null
      : getSeverity(Number(form.water_level_cm));

  // POST a new report into MySQL.
  const handleSubmit = async (e) => {
    e.preventDefault();

    setSubmitting(true);
    setError('');
    setNotice('');

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reporter_name: form.reporter_name.trim(),
          contact_num: form.contact_num.trim(),
          barangay: form.barangay.trim(),
          purok: form.purok.trim(),
          water_level_cm: Number(form.water_level_cm),
          description: form.description.trim(),
          observed_at: new Date().toISOString(),
        }),
      });

      const data = await getResponseData(response);

      setForm(EMPTY_FORM);
      setNotice(
        `Flood report submitted successfully! Report ID: ${data.report_id}`
      );

      await loadReports();
    } catch (err) {
      setError(err.message || 'Unable to submit flood report.');
    } finally {
      setSubmitting(false);
    }
  };

  // PATCH report status. Requires administrator JWT.
  const updateStatus = async (id, status) => {
    if (!isAdmin) return;

    setBusyReportId(id);
    setError('');
    setNotice('');

    try {
      const token = getAuthToken();

      if (!token) {
        throw new Error('Your session has expired. Please log in again.');
      }

      const formattedStatus =
        status.charAt(0).toUpperCase() + status.slice(1);

      const response = await fetch(
        `${API_URL}/${id}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: formattedStatus,
          }),
        }
      );

      await getResponseData(response);

      setNotice('Report status updated successfully.');
      await loadReports();
    } catch (err) {
      setError(err.message || 'Unable to update report status.');
    } finally {
      setBusyReportId(null);
    }
  };

  // DELETE report. Requires administrator JWT.
  const deleteReport = async (id) => {
    if (!isAdmin) return;

    if (!window.confirm('Are you sure you want to delete this report?')) {
      return;
    }
    
    setBusyReportId(id);
    setError('');
    setNotice('');

    try {
      const token = getAuthToken();

      if (!token) {
        throw new Error('Your session has expired. Please log in again.');
      }

      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      await getResponseData(response);

      setNotice('Flood report deleted successfully.');
      await loadReports();
    } catch (err) {
      setError(err.message || 'Unable to delete flood report.');
    } finally {
      setBusyReportId(null);
    }
  };

  const handleLogout = () => {
    logoutAdmin();
    setAdmin(null);
    navigate('/admin');
  };

  const visibleReports =
    filter === 'all'
      ? reports
      : reports.filter((r) => r.status === filter);

  const logo = (
    <Link to="/" className="fd-logo">
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 2C12 2 5 10 5 15a7 7 0 0014 0c0-5-7-13-7-13z" />
      </svg>
      FloodLog
    </Link>
  );

  return (
    <div className="fd-page">
      <header className="fd-header">
        <div className="fd-header-inner">
          {logo}

          <div className="fd-header-actions">
            {isAdmin ? (
              <>
                <span className="fd-admin-badge">
                  Admin: {admin.name}
                </span>

                <button
                  className="fd-back"
                  onClick={handleLogout}
                >
                  Log out
                </button>
              </>
            ) : (
              <button
                className="fd-back"
                onClick={() => navigate('/admin')}
              >
                Admin login
              </button>
            )}

            <Link to="/" className="fd-back">
              Back to home
            </Link>
          </div>
        </div>

        <div className="fd-header-title">
          <h1>Dashboard</h1>
          <p>Track flood reports and update their status in one place.</p>
        </div>
      </header>

      <main className="fd-main">

        {error && (
          <div className="fd-error" role="alert">
            {error}
          </div>
        )}

        {notice && (
          <div className="fd-login-success" role="status">
            {notice}
          </div>
        )}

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
            <p className="fd-empty fd-empty-small">
              No trends detected. Alerts appear when reports pile up
              or water keeps rising in one area.
            </p>
          ) : (
            <ul>
              {alerts.map((alert) => (
                <li
                  key={alert.id}
                  className={`fd-alert fd-alert-${alert.level}`}
                >
                  <strong>{alert.title}</strong>
                  <span>{alert.text}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="fd-grid">

          {/* REPORT SUBMISSION */}
          <section className="fd-card fd-form-card">
            <h2>Report a flood</h2>

            <form onSubmit={handleSubmit}>
              <label htmlFor="reporter_name">Your name</label>
              <input
                id="reporter_name"
                name="reporter_name"
                value={form.reporter_name}
                onChange={handleChange}
                placeholder="Who is reporting?"
                required
              />

              <label htmlFor="contact_num">Contact number</label>
              <input
                id="contact_num"
                name="contact_num"
                value={form.contact_num}
                onChange={handleChange}
                placeholder="Optional contact number"
                maxLength="20"
              />

              <div className="fd-row">
                <div>
                  <label htmlFor="barangay">Barangay</label>
                  <input
                    id="barangay"
                    name="barangay"
                    value={form.barangay}
                    onChange={handleChange}
                    placeholder="Barangay"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="purok">Purok</label>
                  <input
                    id="purok"
                    name="purok"
                    value={form.purok}
                    onChange={handleChange}
                    placeholder="Purok"
                    required
                  />
                </div>
              </div>

              <label htmlFor="water_level_cm">
                Water level (cm)
              </label>

              <input
                id="water_level_cm"
                name="water_level_cm"
                type="number"
                min="0"
                max="9999.99"
                step="0.01"
                value={form.water_level_cm}
                onChange={handleChange}
                placeholder="Enter the water height"
                required
              />

              <div className="fd-auto-severity" aria-live="polite">
                <span>Severity (automatic)</span>

                {formSeverity ? (
                  <span className={`fd-pill sev-${formSeverity}`}>
                    {formSeverity}
                  </span>
                ) : (
                  <span className="fd-hint">
                    Enter a water level
                  </span>
                )}
              </div>

              <p className="fd-hint">
                Low: under 20 cm. Moderate: 20–49.99 cm.
                High: 50–79.99 cm. Critical: 80 cm or higher.
              </p>

              <label htmlFor="description">
                What is happening?
              </label>

              <textarea
                id="description"
                name="description"
                rows="3"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the situation"
              />

              <button
                type="submit"
                className="fd-btn"
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Submit report'}
              </button>
            </form>
          </section>

          {/* FLOOD REPORTS TABLE */}
          <section className="fd-card fd-table-card">
            <div className="fd-table-top">
              <h2>Flood reports</h2>

              <div className="fd-filters" role="tablist">
                {FILTERS.map((f) => (
                  <button
                    key={f.value}
                    role="tab"
                    aria-selected={filter === f.value}
                    className={
                      filter === f.value
                        ? 'fd-filter active'
                        : 'fd-filter'
                    }
                    onClick={() => setFilter(f.value)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {!isAdmin && (
              <p className="fd-hint fd-admin-note">
                Log in as admin to change a report's status or delete it.
              </p>
            )}

            {loading ? (
              <p className="fd-empty">Loading flood reports...</p>
            ) : visibleReports.length === 0 ? (
              <p className="fd-empty">
                No reports here yet. Add one using the form.
              </p>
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
                      {isAdmin && <th>Actions</th>}
                    </tr>
                  </thead>

                  <tbody>
                    {visibleReports.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.location}</strong>

                          {r.description && (
                            <span className="fd-desc">
                              {r.description}
                            </span>
                          )}
                        </td>

                        <td>{r.reporter}</td>

                        <td>{r.water_level} cm</td>

                        <td>
                          <span className={`fd-pill sev-${r.severity}`}>
                            {r.severity}
                          </span>
                        </td>

                        <td>
                          {isAdmin ? (
                            <select
                              className={`fd-status st-${r.status}`}
                              value={r.status}
                              disabled={busyReportId === r.id}
                              onChange={(e) =>
                                updateStatus(r.id, e.target.value)
                              }
                              aria-label={`Status for ${r.location}`}
                            >
                              <option value="pending" disabled>
                                Pending
                              </option>
                              <option value="verified">Verified</option>
                              <option value="monitoring">Monitoring</option>
                              <option value="resolved">Resolved</option>
                              <option value="rejected">Rejected</option>
                            </select>
                          ) : (
                            <span className={`fd-pill stp-${r.status}`}>
                              {r.status}
                            </span>
                          )}
                        </td>

                        <td className="fd-date">
                          {formatDate(r.observed_at || r.created_at)}
                        </td>

                        {isAdmin && (
                          <td>
                            <button
                              className="fd-delete"
                              disabled={busyReportId === r.id}
                              onClick={() => deleteReport(r.id)}
                            >
                              {busyReportId === r.id
                                ? 'Working...'
                                : 'Delete'}
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <button
              type="button"
              className="fd-filter"
              onClick={loadReports}
              disabled={loading}
            >
              Refresh reports
            </button>
          </section>
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
