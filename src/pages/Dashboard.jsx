
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  getSession,
  getAuthToken,
  logoutAdmin,
} from '../auth.js';
import './Dashboard.css';

const API_URL = 'http://localhost:5000/api/reports';
const ALERT_API_URL = 'http://localhost:5000/api/alerts';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'verified', label: 'Verified' },
  { value: 'monitoring', label: 'Monitoring' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'rejected', label: 'Rejected' },
];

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
    timeZone: 'Asia/Manila',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}



function getTrendAlerts(reports) {
  const alerts = [];

  // Ignore reports that are already resolved or rejected.
  const active = reports.filter(
    (report) =>
      !['resolved', 'rejected'].includes(report.status)
  );

  // Group reports by their specific location.
  const byLocation = {};

  active.forEach((report) => {
    const key = report.location.trim().toLowerCase();

    if (!key) return;

    if (!byLocation[key]) {
      byLocation[key] = [];
    }

    byLocation[key].push(report);
  });

  // Analyze each location.
  Object.values(byLocation).forEach((group) => {
    if (group.length < 2) return;

    // Sort reports from oldest to newest.
    const sorted = [...group].sort(
      (a, b) =>
        new Date(a.observed_at || a.created_at) -
        new Date(b.observed_at || b.created_at)
    );

    // Compare the two latest reports.
    const previous = sorted[sorted.length - 2];
    const latest = sorted[sorted.length - 1];

    const difference =
      Number(latest.water_level) -
      Number(previous.water_level);

    if (difference > 0) {
      alerts.push({
        id: `rise-${latest.id}`,
        level: 'danger',
        title: `Rising water level at ${latest.location}`,
        text: `Water increased from ${previous.water_level} cm to ${latest.water_level} cm (+${difference.toFixed(2)} cm).`,
      });
    } else {
      alerts.push({
        id: `repeat-${latest.id}`,
        level: 'warn',
        title: `Repeated flood reports at ${latest.location}`,
        text: `${group.length} active reports have been submitted from this location. Latest water level: ${latest.water_level} cm.`,
      });
    }
  });

  // Detect critical water levels.
  const criticalReports = active.filter(
    (report) => Number(report.water_level) >= 80
  );

  if (criticalReports.length > 0) {
    alerts.push({
      id: 'critical-reports',
      level: 'danger',
      title: `${criticalReports.length} critical flood ${
        criticalReports.length === 1 ? 'report' : 'reports'
      } detected`,
      text: 'Water levels have reached 80 cm or higher. Immediate administrative review is recommended.',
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
  const [alerts, setAlerts] = useState([]);
  const [loadingAlerts, setLoadingAlerts] = useState(true);
  const [busyAlertId, setBusyAlertId] = useState(null);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [analysisPeriod, setAnalysisPeriod] = useState('7');

  const [admin, setAdmin] = useState(getSession);
  const isAdmin = Boolean(admin);

  const [loading, setLoading] = useState(true);
  const [busyReportId, setBusyReportId] = useState(null);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // GET reports directly from MySQL through the backend.


    const loadReports = useCallback(async () => {
      try {
        setLoading(true);
        setError('');

        const token = isAdmin ? getAuthToken() : null;

        if (isAdmin && !token) {
          throw new Error('Your admin session has expired. Please log in again.');
        }

        const response = await fetch(
          isAdmin ? `${API_URL}/admin` : API_URL,
          {
            headers: isAdmin
              ? { Authorization: `Bearer ${token}` }
              : {},
          }
        );

        const data = await getResponseData(response);
        setReports((data.reports || []).map(normalizeReport));

      } catch (err) {
        setError(err.message || 'Unable to load flood reports.');
      } finally {
        setLoading(false);
      }
    }, [isAdmin]);


  const loadAlerts = useCallback(async () => {
    try {
      setLoadingAlerts(true);

      const response = await fetch(ALERT_API_URL);
      const data = await getResponseData(response);

      setAlerts(data.alerts || []);
    } catch (err) {
      setError(err.message || 'Unable to load flood alerts.');
    } finally {
      setLoadingAlerts(false);
    }
  }, []);


  useEffect(() => {
  loadReports();
  loadAlerts();
}, [loadReports, loadAlerts]);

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

  const severityStats = {
    low: reports.filter((r) => r.severity === 'low').length,
    moderate: reports.filter((r) => r.severity === 'moderate').length,
    high: reports.filter((r) => r.severity === 'high').length,
    critical: reports.filter((r) => r.severity === 'critical').length,
  };

  // Phase 7: derive analytics from the reports already loaded from MySQL.
  const validWaterLevels = reports
    .map((report) => Number(report.water_level))
    .filter((level) => Number.isFinite(level) && level >= 0);

  const waterAnalytics = {
    average: validWaterLevels.length
      ? validWaterLevels.reduce((sum, level) => sum + level, 0) / validWaterLevels.length
      : 0,
    highest: validWaterLevels.length ? Math.max(...validWaterLevels) : 0,
    lowest: validWaterLevels.length ? Math.min(...validWaterLevels) : 0,
  };

  const locationAnalytics = Object.values(
    reports.reduce((groups, report) => {
      const key = `${report.barangay}|${report.purok}`.toLowerCase();
      if (!report.barangay && !report.purok) return groups;

      if (!groups[key]) {
        groups[key] = {
          key,
          barangay: report.barangay || 'Unknown barangay',
          purok: report.purok || 'Unknown purok',
          count: 0,
          highestWaterLevel: 0,
        };
      }

      groups[key].count += 1;
      groups[key].highestWaterLevel = Math.max(
        groups[key].highestWaterLevel,
        Number(report.water_level) || 0
      );
      return groups;
    }, {})
  ).sort((a, b) => b.count - a.count || b.highestWaterLevel - a.highestWaterLevel);

  // Phase 10: analyze all submitted reports within a selectable rolling period.
  // Resolved and rejected reports remain included because this analyzes incident history.
  const analysisNow = Date.now();
  const analysisStart = analysisNow - Number(analysisPeriod) * 24 * 60 * 60 * 1000;

  const selectedPeriodReports = reports.filter((report) => {
    const value = report.observed_at || report.created_at;
    if (!value) return false;

    const timestamp = new Date(value).getTime();
    return Number.isFinite(timestamp) &&
      timestamp >= analysisStart &&
      timestamp <= analysisNow;
  });

  const periodLocationAnalytics = Object.values(
    selectedPeriodReports.reduce((groups, report) => {
      const barangay = report.barangay || 'Unknown barangay';
      const purok = report.purok || 'Unknown purok';
      const key = `${barangay}|${purok}`.toLowerCase();

      if (!groups[key]) {
        groups[key] = {
          key,
          barangay,
          purok,
          count: 0,
          highestWaterLevel: 0,
        };
      }

      groups[key].count += 1;
      groups[key].highestWaterLevel = Math.max(
        groups[key].highestWaterLevel,
        Number(report.water_level) || 0
      );

      return groups;
    }, {})
  ).sort((a, b) => b.count - a.count || b.highestWaterLevel - a.highestWaterLevel);

  const repeatedPeriodLocations = periodLocationAnalytics.filter(
    (location) => location.count >= 2
  );

  const analysisPeriodLabel =
    analysisPeriod === '1'
      ? 'Last 24 hours'
      : `Last ${analysisPeriod} days`;

  const dateKeyForManila = (date) =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);

  const lastSevenDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.now() - (6 - index) * 24 * 60 * 60 * 1000);
    return {
      dateKey: dateKeyForManila(date),
      label: new Intl.DateTimeFormat('en-PH', {
        timeZone: 'Asia/Manila',
        month: 'short',
        day: 'numeric',
      }).format(date),
      count: 0,
    };
  });

  const dailyReportAnalytics = lastSevenDays.map((day) => ({
    ...day,
    count: reports.filter((report) => {
      const value = report.observed_at || report.created_at;
      if (!value) return false;
      const date = new Date(value);
      return !Number.isNaN(date.getTime()) &&
        dateKeyForManila(date) === day.dateKey;
    }).length,
  }));

  const maxDailyReports = Math.max(
    1,
    ...dailyReportAnalytics.map((day) => day.count)
  );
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

const updateAlertStatus = async (id, status) => {
  if (!isAdmin) return;

  setBusyAlertId(id);
  setError('');
  setNotice('');

  try {
    const token = getAuthToken();

    if (!token) {
      throw new Error('Your session has expired. Please log in again.');
    }

    const response = await fetch(
      `${ALERT_API_URL}/${id}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      }
    );

    await getResponseData(response);

    setNotice('Alert status updated successfully.');
    await loadAlerts();
  } catch (err) {
    setError(err.message || 'Unable to update alert status.');
  } finally {
    setBusyAlertId(null);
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

  const visibleReports = reports.filter((r) => {
  const matchesStatus =
    filter === 'all' || r.status === filter;

  const matchesSeverity =
    severityFilter === 'all' ||
    r.severity === severityFilter;

  const search = searchTerm.trim().toLowerCase();

  const matchesSearch =
    !search ||
    [
      r.reporter,
      r.location,
      r.barangay,
      r.purok,
      r.description,
    ].some((value) =>
      String(value || '').toLowerCase().includes(search)
    );

  return matchesStatus && matchesSeverity && matchesSearch;
  });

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

        <div className="fd-header-title fd-header-title-row">
          <div>
            <h1>Dashboard</h1>
            <p>Track flood reports and update their status in one place.</p>
          </div>

          {!isAdmin && (
            <Link to="/request-report" className="fd-request-cta">
              <span aria-hidden="true">＋</span> SUBMIT REPORT
            </Link>
          )}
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


        <section className="fd-severity-section">
          <h2>Reports by Severity</h2>

          <div className="fd-severity-grid">
            <div className="fd-severity-card sev-low">
              <span>Low</span>
              <strong>{severityStats.low}</strong>
              <small>Under 20 cm</small>
            </div>

            <div className="fd-severity-card sev-moderate">
              <span>Moderate</span>
              <strong>{severityStats.moderate}</strong>
              <small>20–49.99 cm</small>
            </div>

            <div className="fd-severity-card sev-high">
              <span>High</span>
              <strong>{severityStats.high}</strong>
              <small>50–79.99 cm</small>
            </div>

            <div className="fd-severity-card sev-critical">
              <span>Critical</span>
              <strong>{severityStats.critical}</strong>
              <small>80 cm or higher</small>
            </div>
          </div>
        </section>


     
        {/* PHASE 7: LOCATION AND ANALYTICS */}
        <section className="fd-analytics-section" aria-label="Flood analytics">
          <div className="fd-analytics-heading">
            <div>
              <h2>Flood Analytics</h2>
              <p>Insights calculated from submitted flood reports.</p>
            </div>
            <span className="fd-analytics-live">Based on {reports.length} reports</span>
          </div>

          <div className="fd-analytics-summary">
            <article className="fd-analytics-metric">
              <span>Average water level</span>
              <strong>{waterAnalytics.average.toFixed(1)} <small>cm</small></strong>
            </article>
            <article className="fd-analytics-metric">
              <span>Highest water level</span>
              <strong>{waterAnalytics.highest.toFixed(1)} <small>cm</small></strong>
            </article>
            <article className="fd-analytics-metric">
              <span>Lowest water level</span>
              <strong>{waterAnalytics.lowest.toFixed(1)} <small>cm</small></strong>
            </article>
            <article className="fd-analytics-metric">
              <span>Reported locations</span>
              <strong>{locationAnalytics.length}</strong>
            </article>
          </div>

          <div className="fd-analytics-grid">
            <section className="fd-analytics-card">
              <h3>Reports by location</h3>
              {locationAnalytics.length === 0 ? (
                <p className="fd-empty fd-empty-small">No location data available yet.</p>
              ) : (
                <div className="fd-location-list">
                  {locationAnalytics.slice(0, 5).map((location) => (
                    <div className="fd-location-row" key={location.key}>
                      <div className="fd-location-info">
                        <strong>{location.purok}, {location.barangay}</strong>
                        <span>
                          {location.count} {location.count === 1 ? 'report' : 'reports'}
                          {' · '}Highest: {location.highestWaterLevel.toFixed(1)} cm
                        </span>
                      </div>
                      <span className="fd-location-count">{location.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="fd-analytics-card">
              <h3>Reporting trend · Last 7 days</h3>
              <div className="fd-trend-chart">
                {dailyReportAnalytics.map((day) => (
                  <div className="fd-trend-column" key={day.dateKey}>
                    <strong>{day.count}</strong>
                    <div className="fd-trend-track">
                      <div
                        className="fd-trend-bar"
                        style={{ height: `${(day.count / maxDailyReports) * 100}%` }}
                        title={`${day.count} reports`}
                      />
                    </div>
                    <span>{day.label}</span>
                  </div>
                ))}
              </div>
              <p className="fd-analytics-note">
                Daily counts use observation time, falling back to submission time.
              </p>
            </section>
          </div>
        </section>

        {/* PHASE 10: DATA INTELLIGENCE AND SELECTED-PERIOD TREND ANALYSIS */}
        <section className="fd-period-analysis" aria-label="Data intelligence and trend analysis">
          <div className="fd-period-heading">
            <div>
              <h2>Data Intelligence &amp; Trend Analysis</h2>
              <p>Identify locations with repeated flood reports within a selected period.</p>
            </div>

            <label className="fd-period-control">
              <span>Analysis period</span>
              <select
                value={analysisPeriod}
                onChange={(e) => setAnalysisPeriod(e.target.value)}
                aria-label="Select flood analysis period"
              >
                <option value="1">Last 24 hours</option>
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
              </select>
            </label>
          </div>

          <p className="fd-period-caption">
            Showing reports observed during the {analysisPeriodLabel.toLowerCase()}.
            Historical reports are included regardless of their current status.
          </p>

          <div className="fd-period-summary">
            <article className="fd-period-metric">
              <span>Reports in period</span>
              <strong>{selectedPeriodReports.length}</strong>
            </article>
            <article className="fd-period-metric">
              <span>Reported locations</span>
              <strong>{periodLocationAnalytics.length}</strong>
            </article>
            <article className="fd-period-metric">
              <span>Repeated locations</span>
              <strong>{repeatedPeriodLocations.length}</strong>
            </article>
            <article className="fd-period-metric">
              <span>Most reports at one location</span>
              <strong>
                {periodLocationAnalytics.length > 0
                  ? periodLocationAnalytics[0].count
                  : 0}
              </strong>
            </article>
          </div>

          <div className="fd-period-results">
            <div className="fd-period-results-heading">
              <h3>Locations with repeated incidents</h3>
              <span>{repeatedPeriodLocations.length} trend alert(s)</span>
            </div>

            {repeatedPeriodLocations.length === 0 ? (
              <p className="fd-empty fd-empty-small">
                No locations have multiple reports within this selected period.
              </p>
            ) : (
              <div className="fd-location-list">
                {repeatedPeriodLocations.slice(0, 5).map((location) => (
                  <div className="fd-period-alert" key={location.key}>
                    <div className="fd-location-info">
                      <strong>{location.purok}, {location.barangay}</strong>
                      <span>
                        {location.count} reports within {analysisPeriodLabel.toLowerCase()}
                        {' · '}Highest water level: {location.highestWaterLevel.toFixed(1)} cm
                      </span>
                    </div>
                    <span className="fd-period-alert-count">
                      {location.count} reports
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <p className="fd-analytics-note">
            Trend alerts are generated when at least two reports are recorded
            for the same purok and barangay during the selected period.
          </p>
        </section>

        <section className="fd-card fd-alerts" aria-label="Flood alerts">
          <div className="fd-table-top">
            <h2>Flood Alerts</h2>

            <button
              type="button"
              className="fd-filter"
              onClick={loadAlerts}
              disabled={loadingAlerts}
            >
              {loadingAlerts ? 'Loading...' : 'Refresh alerts'}
            </button>
          </div>

          {loadingAlerts ? (
            <p className="fd-empty">Loading flood alerts...</p>
          ) : alerts.length === 0 ? (
            <p className="fd-empty fd-empty-small">
              No saved flood alerts yet.
              Alerts will appear when flood reports meet the alert conditions.
            </p>
          ) : (
            <ul>
              {alerts.map((alert) => {
                const alertType = alert.alert_type;
                const isCritical = alertType === 'CRITICAL_WATER';
                const alertLevel = isCritical ? 'danger' : 'warn';

                return (
                  <li
                    key={alert.alert_id}
                    className={`fd-alert fd-alert-${alertLevel}`}
                  >
                    <strong>
                      {alertType.replaceAll('_', ' ')}
                    </strong>

                    <span>{alert.message}</span>

                    <span>
                      Location: {alert.location}
                    </span>

                    <span>
                      Reports involved: {alert.report_count}
                    </span>

                    <span>
                      Triggered: {formatDate(alert.triggered_at)}
                    </span>

                    <span>
                      Status: {alert.status}
                    </span>

                    {isAdmin && (
                      <select
                        className="fd-status"
                        value={alert.status}
                        disabled={busyAlertId === alert.alert_id}
                        onChange={(e) =>
                          updateAlertStatus(
                            alert.alert_id,
                            e.target.value
                          )
                        }
                        aria-label={`Status for alert ${alert.alert_id}`}
                      >
                        <option value="Active">Active</option>
                        <option value="Acknowledged">Acknowledged</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>


        <div className="fd-grid fd-grid-reports-only">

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

            {/* STEP 3: SEARCH AND SEVERITY FILTER */}
            <div className="fd-search-filters">
              <input
                type="search"
                className="fd-search-input"
                placeholder="Search reporter, barangay, purok..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search flood reports"
              />

              <select
                className="fd-severity-filter"
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                aria-label="Filter by severity"
              >
                <option value="all">All Severities</option>
                <option value="low">Low</option>
                <option value="moderate">Moderate</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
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
                    <th>Report ID</th>
                    <th>Location</th>
                    <th>Reporter</th>
                    <th>Water level</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Reported</th>
                    {isAdmin && <th>Contact Number</th>}
                    {isAdmin && <th>Actions</th>}
                  </tr>
                </thead>

                  <tbody>
                    {visibleReports.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <strong>#{r.id}</strong>
                        </td>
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
                          <td className="fd-contact">
                            {r.contact_num || 'Not provided'}
                          </td>
                        )}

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
