
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../config/db.js';

const router = express.Router();

// ADMIN REGISTRATION
router.post('/register', async (req, res) => {
    try {
        const { name, username, password, code } = req.body;

        if (!name || !username || !password || !code) {
            return res.status(400).json({
                message: 'All fields are required.'
            });
        }

        if (username.trim().length < 3 || password.length < 6) {
            return res.status(400).json({
                message: 'Username must have 3 characters and password 6 characters.'
            });
        }

        if (code !== process.env.ADMIN_CODE) {
            return res.status(403).json({
                message: 'Invalid administrator invitation code.'
            });
        }

        const cleanUsername = username.trim();

        const [existing] = await db.query(
            'SELECT admin_id FROM ADMIN WHERE username = ?',
            [cleanUsername]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                message: 'Username already exists.'
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        await db.query(
            `INSERT INTO ADMIN (full_name, username, password_hash)
             VALUES (?, ?, ?)`,
            [name.trim(), cleanUsername, passwordHash]
        );

        res.status(201).json({
            message: 'Administrator account created successfully.'
        });

    } catch (error) {
        console.error('Registration error:', error.message);

        res.status(500).json({
            message: 'Unable to register administrator.'
        });
    }
});


// ADMIN LOGIN
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                message: 'Username and password are required.'
            });
        }

        const [admins] = await db.query(
            `SELECT admin_id, full_name, username, password_hash
             FROM ADMIN
             WHERE username = ?`,
            [username.trim()]
        );

        if (admins.length === 0) {
            return res.status(401).json({
                message: 'Wrong username or password.'
            });
        }

        const admin = admins[0];

        const passwordMatch = await bcrypt.compare(
            password,
            admin.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: 'Wrong username or password.'
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error('JWT_SECRET is not configured.');
        }

        const token = jwt.sign(
            {
                adminId: admin.admin_id,
                username: admin.username
            },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.json({
            message: 'Login successful.',
            token,
            admin: {
                admin_id: admin.admin_id,
                name: admin.full_name,
                username: admin.username
            }
        });

    } catch (error) {
        console.error('Login error:', error.message);

        res.status(500).json({
            message: 'Unable to process login.'
        });
    }
});

export default router;