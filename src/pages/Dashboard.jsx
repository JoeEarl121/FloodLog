import { Link } from 'react-router-dom';

// Placeholder: replace with the real user dashboard later.
function Dashboard() {
  return (
    <div className="container py-5 text-center">
      <h1 className="section-title">FloodLog Dashboard</h1>
      <p className="text-muted">The dashboard will be built here.</p>
      <Link to="/" className="btn btn-fl">Back to Home</Link>
    </div>
  );
}

export default Dashboard;