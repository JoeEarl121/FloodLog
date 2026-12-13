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