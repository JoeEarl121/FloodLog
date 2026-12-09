import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginAdmin, registerAdmin } from '../auth.js';
import './Dashboard.css';

const EMPTY_REGISTER = { name: '', username: '', password: '', confirm: '', code: '' };

function AdminLogin() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('login');
  const [login, setLogin] = useState({ username: '', password: '' });
  const [register, setRegister] = useState(EMPTY_REGISTER);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const switchTab = (next) => {
    setTab(next);
    setError('');
    setMessage('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    const result = await loginAdmin(login.username.trim(), login.password);
    setBusy(false);
    if (result.ok) {
      navigate('/dashboard');
    } else {
      setError(result.error);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (register.username.trim().length < 3) return setError('Username must have at least 3 characters.');
    if (register.password.length < 6) return setError('Password must have at least 6 characters.');
    if (register.password !== register.confirm) return setError('The passwords do not match.');

    setBusy(true);
    const result = await registerAdmin({
      name: register.name.trim(),
      username: register.username.trim(),
      password: register.password,
      code: register.code.trim(),
    });
    setBusy(false);

    if (result.ok) {
      setRegister(EMPTY_REGISTER);
      setTab('login');
      setMessage('Account created. You can log in now.');
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="fd-page">
      <header className="fd-header fd-header-short">
        <div className="fd-header-inner">
          <Link to="/" className="fd-logo">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2C12 2 5 10 5 15a7 7 0 0014 0c0-5-7-13-7-13z" />
            </svg>
            FloodLog
          </Link>
          <Link to="/" className="fd-back">Back to home</Link>
        </div>
      </header>

      <main className="fd-login-main">
        <section className="fd-card fd-login-card">
          <h2>Admin access</h2>
          <p className="fd-hint">Admins can change report status and delete reports.</p>

          <div className="fd-filters fd-login-tabs" role="tablist">
            <button
              role="tab"
              aria-selected={tab === 'login'}
              className={tab === 'login' ? 'fd-filter active' : 'fd-filter'}
              onClick={() => switchTab('login')}
            >
              Log in
            </button>
            <button
              role="tab"
              aria-selected={tab === 'register'}
              className={tab === 'register' ? 'fd-filter active' : 'fd-filter'}
              onClick={() => switchTab('register')}
            >
              Register
            </button>
          </div>

          {message && <p className="fd-login-success" role="status">{message}</p>}

          {tab === 'login' ? (
            <form onSubmit={handleLogin}>
              <label htmlFor="login-username">Username</label>
              <input
                id="login-username"
                value={login.username}
                onChange={(e) => setLogin({ ...login, username: e.target.value })}
                autoComplete="username"
                required
              />
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                value={login.password}
                onChange={(e) => setLogin({ ...login, password: e.target.value })}
                autoComplete="current-password"
                required
              />
              {error && <p className="fd-login-error" role="alert">{error}</p>}
              <button type="submit" className="fd-btn" disabled={busy}>
                {busy ? 'Checking...' : 'Log in'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister}>
              <label htmlFor="reg-name">Full name</label>
              <input
                id="reg-name"
                value={register.name}
                onChange={(e) => setRegister({ ...register, name: e.target.value })}
                autoComplete="name"
                required
              />
              <label htmlFor="reg-username">Username</label>
              <input
                id="reg-username"
                value={register.username}
                onChange={(e) => setRegister({ ...register, username: e.target.value })}
                autoComplete="username"
                required
              />
              <label htmlFor="reg-password">Password</label>
              <input
                id="reg-password"
                type="password"
                value={register.password}
                onChange={(e) => setRegister({ ...register, password: e.target.value })}
                autoComplete="new-password"
                required
              />
              <label htmlFor="reg-confirm">Confirm password</label>
              <input
                id="reg-confirm"
                type="password"
                value={register.confirm}
                onChange={(e) => setRegister({ ...register, confirm: e.target.value })}
                autoComplete="new-password"
                required
              />
              <label htmlFor="reg-code">Admin code</label>
              <input
                id="reg-code"
                value={register.code}
                onChange={(e) => setRegister({ ...register, code: e.target.value })}
                placeholder="Ask your team lead for the code"
                required
              />
              {error && <p className="fd-login-error" role="alert">{error}</p>}
              <button type="submit" className="fd-btn" disabled={busy}>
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