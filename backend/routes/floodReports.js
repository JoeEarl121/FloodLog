
import express from 'express';
import db from '../config/db.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

// Calculate severity on the SERVER.
// Residents cannot choose their own severity.
function getSeverity(level) {
    if (level >= 80) return 'Critical';
    if (level >= 50) return 'High';
    if (level >= 20) return 'Moderate';
    return 'Low';
}

// Format a date for MySQL DATETIME.
function toMysqlDate(value) {
    const date = value ? new Date(value) : new Date();

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    return date.toISOString().slice(0, 19).replace('T', ' ');
}


// ==========================================
// PUBLIC: GET ALL FLOOD REPORTS
// ==========================================
router.get('/', async (req, res) => {
    try {
        const [reports] = await db.query(`
            SELECT
                fr.report_id AS id,
                fr.location_id,
                fr.reporter_id,
                fr.water_level_cm AS water_level,
                LOWER(fr.severity) AS severity,
                fr.description,
                LOWER(fr.status) AS status,
                fr.observed_at,
                fr.created_at,
                r.reporter_name AS reporter,
                l.barangay,
                l.purok,
                CONCAT(l.purok, ', ', l.barangay) AS location
            FROM FLOOD_REPORT fr
            INNER JOIN REPORTER r
                ON fr.reporter_id = r.reporter_id
            INNER JOIN LOCATION l
                ON fr.location_id = l.location_id
            ORDER BY fr.created_at DESC, fr.report_id DESC
        `);

        res.json({
            success: true,
            reports
        });

    } catch (error) {
        console.error('Fetch reports error:', error.message);

        res.status(500).json({
            message: 'Unable to retrieve flood reports.'
        });
    }
});

// ==========================================
// ADMIN ONLY: GET ALL FLOOD REPORTS
// Includes reporter contact information.
// ==========================================
router.get('/admin', authMiddleware, async (req, res) => {
    try {
        const [reports] = await db.query(`
            SELECT
                fr.report_id AS id,
                fr.location_id,
                fr.reporter_id,
                fr.water_level_cm AS water_level,
                LOWER(fr.severity) AS severity,
                fr.description,
                LOWER(fr.status) AS status,
                fr.observed_at,
                fr.created_at,
                r.reporter_name AS reporter,
                r.contact_num,
                l.barangay,
                l.purok,
                CONCAT(l.purok, ', ', l.barangay) AS location
            FROM FLOOD_REPORT fr
            INNER JOIN REPORTER r
                ON fr.reporter_id = r.reporter_id
            INNER JOIN LOCATION l
                ON fr.location_id = l.location_id
            ORDER BY fr.created_at DESC, fr.report_id DESC
        `);

        res.json({
            success: true,
            reports
        });
    } catch (error) {
        console.error('Fetch admin reports error:', error.message);

        res.status(500).json({
            message: 'Unable to retrieve flood reports.'
        });
    }
});


// ==========================================
// PUBLIC: SUBMIT A FLOOD REPORT
// No resident login required.
// ==========================================
router.post('/', async (req, res) => {
    const {
        reporter_name,
        contact_num,
        barangay,
        purok,
        water_level_cm,
        description,
        observed_at
    } = req.body;

    if (
        !reporter_name?.trim() ||
        !barangay?.trim() ||
        !purok?.trim() ||
        water_level_cm === undefined ||
        water_level_cm === null ||
        water_level_cm === ''
    ) {
        return res.status(400).json({
            message: 'Reporter name, barangay, purok, and water level are required.'
        });
    }

    const level = Number(water_level_cm);

    if (!Number.isFinite(level) || level < 0 || level > 9999.99) {
        return res.status(400).json({
            message: 'Enter a valid water level.'
        });
    }

    if (
        contact_num &&
        String(contact_num).trim().length > 20
    ) {
        return res.status(400).json({
            message: 'Contact number must not exceed 20 characters.'
        });
    }

    const reportDate = toMysqlDate(observed_at);

    if (!reportDate) {
        return res.status(400).json({
            message: 'Invalid observation date.'
        });
    }

    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        // Find an existing purok within the barangay.
        const [locations] = await connection.execute(
            `SELECT location_id
             FROM LOCATION
             WHERE barangay = ? AND purok = ?
             LIMIT 1`,
            [barangay.trim(), purok.trim()]
        );

        let locationId;

        if (locations.length > 0) {
            locationId = locations[0].location_id;
        } else {
            const [locationResult] = await connection.execute(
                `INSERT INTO LOCATION (barangay, purok)
                 VALUES (?, ?)`,
                [barangay.trim(), purok.trim()]
            );

            locationId = locationResult.insertId;
        }

        // Create a reporter record. No password or account required.
        const [reporterResult] = await connection.execute(
            `INSERT INTO REPORTER (reporter_name, contact_num)
             VALUES (?, ?)`,
            [
                reporter_name.trim(),
                contact_num?.trim() || null
            ]
        );

        const reporterId = reporterResult.insertId;

        // The server controls severity and initial status.
        const severity = getSeverity(level);

        const [reportResult] = await connection.execute(
            `INSERT INTO FLOOD_REPORT (
                location_id,
                reporter_id,
                reviewed_by_admin_id,
                water_level_cm,
                severity,
                description,
                status,
                observed_at
            )
            VALUES (?, ?, NULL, ?, ?, ?, 'Pending', ?)`,
            [
                locationId,
                reporterId,
                level,
                severity,
                description?.trim() || null,
                reportDate
            ]
        );

        await connection.commit();

        res.status(201).json({
            success: true,
            message: 'Flood report submitted successfully.',
            report_id: reportResult.insertId
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error('Submit report error:', error.message);

        res.status(500).json({
            message: 'Unable to submit flood report.'
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});


// ==========================================
// ADMIN ONLY: UPDATE REPORT STATUS
// ==========================================
router.patch('/:id/status', authMiddleware, async (req, res) => {
    const reportId = Number(req.params.id);
    const { status } = req.body;

    const allowedStatuses = [
        'Verified',
        'Monitoring',
        'Resolved',
        'Rejected'
    ];

    const selectedStatus = allowedStatuses.find(
        value => value.toLowerCase() === String(status || '').toLowerCase()
    );

    if (!Number.isInteger(reportId) || reportId < 1) {
        return res.status(400).json({
            message: 'Invalid report ID.'
        });
    }

    if (!selectedStatus) {
        return res.status(400).json({
            message: 'Invalid report status.'
        });
    }

    try {
        const [result] = await db.execute(
            `UPDATE FLOOD_REPORT
             SET status = ?,
                 reviewed_by_admin_id = ?
             WHERE report_id = ?`,
            [
                selectedStatus,
                req.admin.adminId,
                reportId
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Flood report not found.'
            });
        }

        res.json({
            success: true,
            message: 'Report status updated successfully.'
        });

    } catch (error) {
        console.error('Update report error:', error.message);

        res.status(500).json({
            message: 'Unable to update report status.'
        });
    }
});


// ==========================================
// ADMIN ONLY: DELETE REPORT
// ==========================================
router.delete('/:id', authMiddleware, async (req, res) => {
    const reportId = Number(req.params.id);

    if (!Number.isInteger(reportId) || reportId < 1) {
        return res.status(400).json({
            message: 'Invalid report ID.'
        });
    }

    try {
        const [result] = await db.execute(
            `DELETE FROM FLOOD_REPORT
             WHERE report_id = ?`,
            [reportId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Flood report not found.'
            });
        }

        res.json({
            success: true,
            message: 'Flood report deleted successfully.'
        });

    } catch (error) {
        console.error('Delete report error:', error.message);

        res.status(500).json({
            message: 'Unable to delete flood report.'
        });
    }
});

export default router;
