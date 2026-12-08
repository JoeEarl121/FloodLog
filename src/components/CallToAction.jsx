import { Link } from 'react-router-dom';

function CallToAction() {
  return (
    <section className="cta section-pad text-center">
      <div className="container">
        <h2 className="fw-bold">Be Aware. Be Prepared. Help Your Community.</h2>
        <p className="lead my-4">
          Start exploring FloodLog and stay updated about flood situations in your community.
        </p>
        <Link to="/dashboard" className="btn btn-fl-light btn-lg">Get Started</Link>
      </div>
    </section>
  );
}

export default CallToAction;