import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Dashboard.css';
import './RequestReport.css';

const API_URL = 'http://localhost:5000/api/reports';

const EMPTY_FORM = {
  reporter_name: '',
  contact_num: '',
  barangay: '',
  purok: '',
  water_level_cm: '',
  description: '',
};

function getSeverity(level) {
  if (level >= 80) return 'critical';
  if (level >= 50) return 'high';
  if (level >= 20) return 'moderate';
  return 'low';
}

async function getResponseData(response) {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Unable to submit your flood report.');
  }
  return data;
}

function RequestReport() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [reportId, setReportId] = useState(null);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const formSeverity =
    form.water_level_cm === ''
      ? null
      : getSeverity(Number(form.water_level_cm));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
      setReportId(data.report_id);
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err.message || 'Unable to submit your flood report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fd-page rr-page">
      <header className="fd-header rr-header">
        <div className="fd-header-inner">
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
          <Link to="/report" className="fd-back">Back to Dashboard</Link>
        </div>
        <div className="rr-hero">
          <span className="rr-eyebrow">COMMUNITY FLOOD REPORTING</span>
          <h1>Report a Flood Incident</h1>
          <p>
            Help your community stay informed. Share what is happening in your
            area so administrators can monitor the situation.
          </p>
        </div>
      </header>

      <main className="rr-main">
        {reportId ? (
          <section className="rr-card rr-success" role="status" aria-live="polite">
            <div className="rr-success-icon" aria-hidden="true">✓</div>
            <h2>Report submitted successfully!</h2>
            <p>
              Thank you for helping your community monitor flood incidents.
              Your report has been recorded and is awaiting administrative review.
            </p>
            <div className="rr-report-reference">
              <span>Report reference</span>
              <strong>#{reportId}</strong>
              <span className="rr-pending">Status: Pending</span>
            </div>
            <button
              type="button"
              className="rr-primary-btn"
              onClick={() => navigate('/report')}
            >
              Back to Dashboard
            </button>
            <button
              type="button"
              className="rr-secondary-btn"
              onClick={() => setReportId(null)}
            >
              Submit another report
            </button>
          </section>
        ) : (
          <section className="rr-card">
            <div className="rr-card-heading">
              <div>
                <h2>Flood report details</h2>
                <p>Fields marked with * are required.</p>
              </div>
              <span className="rr-public-label">No account required</span>
            </div>

            {error && <div className="rr-error" role="alert">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="rr-field">
                <label htmlFor="rr-reporter-name">Your name *</label>
                <input
                  id="rr-reporter-name"
                  name="reporter_name"
                  value={form.reporter_name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  maxLength={100}
                  autoComplete="name"
                  required
                />
              </div>

              <div className="rr-field">
                <label htmlFor="rr-contact">Contact number <span>(optional)</span></label>
                <input
                  id="rr-contact"
                  name="contact_num"
                  type="tel"
                  value={form.contact_num}
                  onChange={handleChange}
                  placeholder="Enter your contact number"
                  maxLength={20}
                  autoComplete="tel"
                />
              </div>

              <div className="rr-field-row">
                <div className="rr-field">
                  <label htmlFor="rr-barangay">Barangay *</label>
                  <input
                    id="rr-barangay"
                    name="barangay"
                    value={form.barangay}
                    onChange={handleChange}
                    placeholder="Enter barangay"
                    maxLength={100}
                    required
                  />
                </div>
                <div className="rr-field">
                  <label htmlFor="rr-purok">Purok *</label>
                  <input
                    id="rr-purok"
                    name="purok"
                    value={form.purok}
                    onChange={handleChange}
                    placeholder="Enter purok"
                    maxLength={100}
                    required
                  />
                </div>
              </div>

              <div className="rr-field">
                <label htmlFor="rr-water-level">Water level (cm) *</label>
                <input
                  id="rr-water-level"
                  name="water_level_cm"
                  type="number"
                  min="0"
                  max="9999.99"
                  step="0.01"
                  value={form.water_level_cm}
                  onChange={handleChange}
                  placeholder="Enter estimated water height"
                  required
                />
                <div className="rr-severity" aria-live="polite">
                  <span>Severity (automatic)</span>
                  {formSeverity ? (
                    <span className={`fd-pill sev-${formSeverity}`}>
                      {formSeverity}
                    </span>
                  ) : (
                    <span className="rr-muted">Enter a water level</span>
                  )}
                </div>
                <p className="rr-help">
                  Low: under 20 cm · Moderate: 20–49.99 cm · High: 50–79.99 cm ·
                  Critical: 80 cm or higher.
                </p>
              </div>

              <div className="rr-field">
                <label htmlFor="rr-description">What is happening?</label>
                <textarea
                  id="rr-description"
                  name="description"
                  rows={4}
                  maxLength={1000}
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe the flooding situation, nearby landmarks, or affected areas."
                />
              </div>

              <button type="submit" className="rr-primary-btn" disabled={submitting}>
                {submitting ? 'Submitting report...' : 'Submit Flood Report'}
              </button>
              <p className="rr-privacy-note">
                Your report will be visible on the public dashboard. Your contact
                number is collected for administrative follow-up and should not
                be displayed publicly.
              </p>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}

export default RequestReport;