
import { Routes, Route, Navigate } from 'react-router-dom';

import LandingPage from './pages/LandingPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import RequestReport from './pages/RequestReport.jsx';
import './App.css';

import { getSession } from './auth.js';

function ProtectedRoute({ children }) {
    const admin = getSession();

    if (!admin) {
        return <Navigate to="/admin" replace />;
    }

    return children;
}

function App() {
    return (
        <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/report" element={<Dashboard />} />
            <Route path="/request-report" element={<RequestReport />} />
            <Route path="/admin" element={<AdminLogin />} />

            <Route
                path="/dashboard"
                element={
                    <ProtectedRoute>
                        <Dashboard />
                    </ProtectedRoute>
                }
            />
        </Routes>
    );
}

export default App;
