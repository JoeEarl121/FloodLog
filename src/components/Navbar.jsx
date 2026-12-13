import { Link } from 'react-router-dom';

const links = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Features', href: '#features' },
];

function Navbar() {
  return (
    <nav className="navbar navbar-expand-lg fixed-top fl-navbar">
      <div className="container">
        <a className="navbar-brand fl-brand d-flex align-items-center gap-2" href="#home">
          <i className="bi bi-droplet-half fs-4"></i>
          FloodLog
        </a>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navMenu"
          aria-controls="navMenu"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="navMenu">
          <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-2">
            {links.map((link) => (
              <li className="nav-item" key={link.href}>
                <a className="nav-link" href={link.href}>{link.label}</a>
              </li>
            ))}
            <li className="nav-item">
              <Link to="/admin" className="nav-link">Admin</Link>
            </li>
            <li className="nav-item ms-lg-2 mt-2 mt-lg-0">
              <Link to="/dashboard" className="btn btn-fl">Get Started</Link>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;