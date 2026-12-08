import { Link } from 'react-router-dom';

// Simple inline SVG: a house in rising water with a water-level gauge.
function FloodIllustration() {
  return (
    <svg viewBox="0 0 400 320" className="hero-art" role="img" aria-label="House surrounded by rising flood water">
      <circle cx="330" cy="55" r="32" fill="#fff" opacity="0.35" />
      <g fill="#fff">
        <ellipse cx="120" cy="70" rx="58" ry="24" />
        <ellipse cx="170" cy="60" rx="44" ry="24" />
        <ellipse cx="85" cy="80" rx="38" ry="18" />
      </g>
      <g stroke="#E3F2FD" strokeWidth="4" strokeLinecap="round">
        <line x1="95" y1="115" x2="90" y2="135" />
        <line x1="130" y1="120" x2="125" y2="140" />
        <line x1="165" y1="115" x2="160" y2="135" />
      </g>
      <rect x="140" y="170" width="110" height="90" rx="6" fill="#fff" />
      <polygon points="130,172 195,118 260,172" fill="#1565C0" />
      <rect x="180" y="205" width="30" height="55" rx="4" fill="#87CEEB" />
      <rect x="318" y="140" width="22" height="120" rx="6" fill="#fff" />
      <g stroke="#2196F3" strokeWidth="3">
        <line x1="318" y1="160" x2="332" y2="160" />
        <line x1="318" y1="185" x2="332" y2="185" />
        <line x1="318" y1="210" x2="332" y2="210" />
      </g>
      <path d="M0 235 Q50 215 100 235 T200 235 T300 235 T400 235 V320 H0 Z" fill="#2196F3" opacity="0.85" />
      <path d="M0 268 Q50 248 100 268 T200 268 T300 268 T400 268 V320 H0 Z" fill="#1565C0" opacity="0.9" />
    </svg>
  );
}

function Hero() {
  return (
    <section id="home" className="hero">
      <div className="container">
        <div className="row align-items-center g-5">
          <div className="col-lg-6">
            <h1 className="display-4">Stay Informed. Stay Safe. Stay Prepared.</h1>
            <p className="lead my-4">
              FloodLog helps communities stay informed about flood situations through
              accessible monitoring, reporting, and flood-related updates.
            </p>
            <Link to="/dashboard" className="btn btn-fl-light btn-lg">Get Started</Link>
          </div>
          <div className="col-lg-6 text-center">
            <FloodIllustration />
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;