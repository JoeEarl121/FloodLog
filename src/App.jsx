import { useState } from 'react';
import './App.css';

const INITIAL_LOGS = [
  {
    id: 1,
    location: 'A.S. Fortuna St. (Banilad Border)',
    depthCm: 45,
    severity: 'High',
    status: 'Passable to Trucks Only',
    timestamp: '2:15 PM',
  },
  {
    id: 2,
    location: 'Subangdaku Flyover Underpass',
    depthCm: 25,
    severity: 'Moderate',
    status: 'Slow Moving',
    timestamp: '1:50 PM',
  },
  {
    id: 3,
    location: 'Tipolo Creek Bridge',
    depthCm: 10,
    severity: 'Low',
    status: 'Passable',
    timestamp: '1:20 PM',
  },
  {
    id: 4,
    location: 'Umapad Low-Lying Zone',
    depthCm: 68,
    severity: 'Critical',
    status: 'Impassable',
    timestamp: '12:45 PM',
  },
];

export default function App() {
  const [logs, setLogs] = useState(INITIAL_LOGS);
  const [filter, setFilter] = useState('All');
  const [location, setLocation] = useState('');
  const [depthCm, setDepthCm] = useState('');
  const [severity, setSeverity] = useState('Moderate');
  const [status, setStatus] = useState('Passable');

  const handleAddLog = (e) => {
    e.preventDefault();
    if (!location.trim() || !depthCm) return;

    const now = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const newEntry = {
      id: Date.now(),
      location: location.trim(),
      depthCm: Number(depthCm),
      severity,
      status,
      timestamp: now,
    };

    setLogs([newEntry, ...logs]);
    setLocation('');
    setDepthCm('');
    setSeverity('Moderate');
    setStatus('Passable');
  };

  const filteredLogs =
    filter === 'All'
      ? logs
      : logs.filter((log) => log.severity === filter);

  const criticalCount = logs.filter(
    (l) => l.severity === 'High' || l.severity === 'Critical'
  ).length;
  const maxDepth = logs.length
    ? Math.max(...logs.map((l) => l.depthCm))
    : 0;

  return (
    <div className="dashboard">
      <header className="topbar">
        <div>
          <h1>FloodLog</h1>
          <p className="subtitle">Real-Time Community Flood Monitoring</p>
        </div>
        <span className="live-badge">● Live Feed</span>
      </header>

      {/* Summary Cards */}
      <section className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Total Reports</span>
          <strong className="stat-value">{logs.length}</strong>
        </div>
        <div className="stat-card alert">
          <span className="stat-label">High / Critical Alerts</span>
          <strong className="stat-value">{criticalCount}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Peak Water Depth</span>
          <strong className="stat-value">{maxDepth} cm</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">System Status</span>
          <strong className="stat-value status-ok">Active</strong>
        </div>
      </section>

      <div className="main-grid">
        {/* New Report Form */}
        <section className="panel">
          <h2>Log New Flood Report</h2>
          <form onSubmit={handleAddLog} className="log-form">
            <label>
              Location / Barangay
              <input
                type="text"
                placeholder="e.g., Hernan Cortes St."
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
              />
            </label>

            <div className="form-row">
              <label>
                Water Depth (cm)
                <input
                  type="number"
                  min="1"
                  max="500"
                  placeholder="e.g., 30"
                  value={depthCm}
                  onChange={(e) => setDepthCm(e.target.value)}
                  required
                />
              </label>

              <label>
                Severity
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                >
                  <option value="Low">Low</option>
                  <option value="Moderate">Moderate</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </label>
            </div>

            <label>
              Road Status
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="Passable">Passable</option>
                <option value="Slow Moving">Slow Moving</option>
                <option value="Passable to Trucks Only">
                  Passable to Trucks Only
                </option>
                <option value="Impassable">Impassable</option>
              </select>
            </label>

            <button type="submit" className="btn-primary">
              + Submit Report
            </button>
          </form>
        </section>

        {/* Logs Table */}
        <section className="panel">
          <div className="panel-header">
            <h2>Recent Flood Logs</h2>
            <div className="filter-group">
              {['All', 'Critical', 'High', 'Moderate', 'Low'].map((level) => (
                <button
                  key={level}
                  type="button"
                  className={`filter-btn ${filter === level ? 'active' : ''}`}
                  onClick={() => setFilter(level)}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Location</th>
                  <th>Depth</th>
                  <th>Severity</th>
                  <th>Road Status</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="loc-cell">{log.location}</td>
                    <td>{log.depthCm} cm</td>
                    <td>
                      <span
                        className={`badge badge-${log.severity.toLowerCase()}`}
                      >
                        {log.severity}
                      </span>
                    </td>
                    <td>{log.status}</td>
                    <td className="time-cell">{log.timestamp}</td>
                  </tr>
                ))}
                {filteredLogs.length === 0 && (
                  <tr>
                    <td colSpan="5" className="empty-state">
                      No flood reports match this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

