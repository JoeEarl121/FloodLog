// =====================================================
// AdminLogin.jsx - the admin page with "Log in" and "Register" tabs
// Open it at: http://localhost:5173/admin
//
// After a successful log in, the admin is sent to /dashboard.
// The login logic is in src/auth.js
// =====================================================

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginAdmin, registerAdmin } from '../auth.js';
import './AdminLogin.css';

function AdminLogin() {
  // Used to send the user to another page after logging in
  const navigate = useNavigate();

  // ---------- STATE (things the page remembers) ----------
  const [tab, setTab] = useState('login'); // 'login' or 'register'

  // What the user typed in the Log in form
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // What the user typed in the Register form
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regCode, setRegCode] = useState('');

  const [error, setError] = useState('');     // red error message
  const [message, setMessage] = useState(''); // green success message
  const [busy, setBusy] = useState(false);    // true while we are checking

  // ---------- FUNCTIONS ----------

  // Switch between the Log in and Register tabs
  function switchTab(newTab) {
    setTab(newTab);
    setError('');
    setMessage('');
  }

  // Runs when the Log in form is submitted
  async function handleLogin(event) {
    event.preventDefault(); // stop the page from reloading
    setBusy(true);

    const result = await loginAdmin(loginUsername.trim(), loginPassword);

    setBusy(false);
    if (result.ok) {
      navigate('/dashboard'); // go to the dashboard
    } else {
      setError(result.error);
    }
  }

  // Runs when the Register form is submitted
  async function handleRegister(event) {
    event.preventDefault();
    setError('');

    // Check the form first
    if (regUsername.trim().length < 3) {
      setError('Username must have at least 3 characters.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Password must have at least 6 characters.');
      return;
    }
    if (regPassword !== regConfirm) {
      setError('The passwords do not match.');
      return;
    }

    setBusy(true);
    const result = await registerAdmin(
      regName.trim(),
      regUsername.trim(),
      regPassword,
      regCode.trim()
    );
    setBusy(false);

    if (result.ok) {
      // Clear the form and show the Log in tab
      setRegName('');
      setRegUsername('');
      setRegPassword('');
      setRegConfirm('');
      setRegCode('');
      setTab('login');
      setMessage('Account created. You can log in now.');
    } else {
      setError(result.error);
    }
  }

  // ---------- WHAT SHOWS ON THE SCREEN ----------
  return (
    <div className="al-page">

      {/* Blue header */}
      <header className="al-header">
        <div className="al-header-inner">
          <Link to="/" className="al-logo">
            <i className="bi bi-droplet-half"></i>
            FloodLog
          </Link>
          <Link to="/" className="al-back">Back to home</Link>
        </div>
      </header>

      <main className="al-main">
        <section className="al-card">
          <h2>Admin access</h2>
          <p className="al-hint">Admins can change report status and delete reports.</p>

          {/* The two tabs */}
          <div className="al-tabs">
            <button
              className={tab === 'login' ? 'al-tab active' : 'al-tab'}
              onClick={() => switchTab('login')}
            >
              Log in
            </button>
            <button
              className={tab === 'register' ? 'al-tab active' : 'al-tab'}
              onClick={() => switchTab('register')}
            >
              Register
            </button>
          </div>

          {/* Green success message */}
          {message && <p className="al-success">{message}</p>}

          {/* ----- LOG IN FORM ----- */}
          {tab === 'login' && (
            <form onSubmit={handleLogin}>
              <label htmlFor="login-username">Username</label>
              <input
                id="login-username"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                required
              />

              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
              />

              {error && <p className="al-error">{error}</p>}

              <button type="submit" className="al-btn" disabled={busy}>
                {busy ? 'Checking...' : 'Log in'}
              </button>
            </form>
          )}

          {/* ----- REGISTER FORM ----- */}
          {tab === 'register' && (
            <form onSubmit={handleRegister}>
              <label htmlFor="reg-name">Full name</label>
              <input
                id="reg-name"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                required
              />

              <label htmlFor="reg-username">Username</label>
              <input
                id="reg-username"
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value)}
                required
              />

              <label htmlFor="reg-password">Password</label>
              <input
                id="reg-password"
                type="password"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                required
              />

              <label htmlFor="reg-confirm">Confirm password</label>
              <input
                id="reg-confirm"
                type="password"
                value={regConfirm}
                onChange={(e) => setRegConfirm(e.target.value)}
                required
              />

              <label htmlFor="reg-code">Admin code</label>
              <input
                id="reg-code"
                value={regCode}
                onChange={(e) => setRegCode(e.target.value)}
                placeholder="Ask your team lead for the code"
                required
              />

              {error && <p className="al-error">{error}</p>}

              <button type="submit" className="al-btn" disabled={busy}>
                {busy ? 'Creating...' : 'Create account'}
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminLogin;