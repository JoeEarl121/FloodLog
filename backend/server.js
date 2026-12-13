import adminAuth from './routes/adminAuth.js';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { rateLimit } from 'express-rate-limit';
import floodReports from './routes/floodReports.js';
import floodAlerts from './routes/floodAlerts.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ==========================================
// RATE LIMITERS
// ==========================================

// Limit admin login and registration requests
const adminAuthLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many admin requests. Please try again after 15 minutes.'
    }
});

// Limit public flood report submissions
const reportLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many report submissions. Please try again after 15 minutes.'
    }
});

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Limit incoming JSON request size
app.use(express.json({ limit: '10kb' }));

// ==========================================
// API ROUTES
// ==========================================

// Admin authentication routes
app.use('/api/admin', adminAuthLimiter, adminAuth);

// Apply rate limiting only to public report submissions
app.use('/api/reports', (req, res, next) => {
    if (req.method === 'POST') {
        return reportLimiter(req, res, next);
    }
    next();
}, floodReports);

app.use('/api/alerts', floodAlerts);

// ==========================================
// HEALTH CHECK
// ==========================================

app.get('/', (req, res) => {
    res.json({
        message: 'FloodLog API is running!',
        status: 'success'
    });
});

app.get('/api/health', (req, res) => {
    res.json({
        message: 'FloodLog backend is healthy!',
        status: 'OK'
    });
});

// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, () => {
    console.log(`FloodLog server running on port ${PORT}`);
});