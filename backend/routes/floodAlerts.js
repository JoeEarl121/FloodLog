import express from 'express';
import db from '../config/db.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

// Check whether an active or acknowledged alert already exists.
async function hasExistingAlert(connection, locationId, alertType) {
    const [rows] = await connection.execute(
        `SELECT alert_id
         FROM FLOOD_ALERT
         WHERE location_id = ?
           AND alert_type = ?
           AND status IN ('Active', 'Acknowledged')
         LIMIT 1`,
        [locationId, alertType]
    );

    return rows.length > 0;
}

// Create an alert only when no unresolved alert of the same
// type exists for that location.
async function createAlert(connection, alert) {
    const exists = await hasExistingAlert(
        connection,
        alert.location_id,
        alert.alert_type
    );

    if (exists) return false;

    await connection.execute(
        `INSERT INTO FLOOD_ALERT (
            location_id,
            alert_type,
            message,
            report_count,
            period_start,
            period_end
        )
        VALUES (?, ?, ?, ?, ?, ?)`,
        [
            alert.location_id,
            alert.alert_type,
            alert.message,
            alert.report_count,
            alert.period_start,
            alert.period_end
        ]
    );

    return true;
}

// Evaluate a newly submitted report and save applicable alerts.
// This function is also called from floodReports.js.
export async function evaluateAndCreateAlerts(
    connection,
    { locationId, reportId, waterLevel, reportDate }

) {
    const createdAlerts = [];

    // Lock this location to prevent simultaneous duplicate alert creation.
    const [lockedLocations] = await connection.execute(
        `SELECT location_id
         FROM LOCATION
         WHERE location_id = ?
         FOR UPDATE`,
        [locationId]
    );

    if (lockedLocations.length === 0) {
        throw new Error('Location not found while evaluating flood alerts.');
    }

    // Find the previous report from the same location.
    const [previousReports] = await connection.execute(
        `SELECT water_level_cm, observed_at
         FROM FLOOD_REPORT
         WHERE location_id = ?
           AND report_id <> ?
         ORDER BY observed_at DESC, report_id DESC
         LIMIT 1`,
        [locationId, reportId]
    );

    // Rule 1: Rising water level.
    if (previousReports.length > 0) {
        const previous = previousReports[0];

        if (Number(waterLevel) > Number(previous.water_level_cm)) {
            const created = await createAlert(connection, {
                location_id: locationId,
                alert_type: 'RISING_WATER',
                message: `Water level increased from ${previous.water_level_cm} cm to ${waterLevel} cm.`,
                report_count: 2,
                period_start: previous.observed_at,
                period_end: reportDate
            });

            if (created) createdAlerts.push('RISING_WATER');
        }
    }

    // Count active reports from the same location.
    const [activeReports] = await connection.execute(
        `SELECT COUNT(*) AS total
         FROM FLOOD_REPORT
         WHERE location_id = ?
           AND status NOT IN ('Resolved', 'Rejected')`,
        [locationId]
    );

    const reportCount = Number(activeReports[0].total);

    // Rule 2: Repeated flood reports.
    if (reportCount >= 2) {
        const created = await createAlert(connection, {
            location_id: locationId,
            alert_type: 'REPEATED_REPORTS',
            message: `${reportCount} active flood reports have been submitted from this location.`,
            report_count: reportCount,
            period_start: reportDate,
            period_end: reportDate
        });

        if (created) createdAlerts.push('REPEATED_REPORTS');
    }

    // Rule 3: Critical water level.
    if (Number(waterLevel) >= 80) {
        const created = await createAlert(connection, {
            location_id: locationId,
            alert_type: 'CRITICAL_WATER',
            message: `Critical water level detected: ${waterLevel} cm.`,
            report_count: 1,
            period_start: reportDate,
            period_end: reportDate
        });

        if (created) createdAlerts.push('CRITICAL_WATER');
    }

    return createdAlerts;
}

// PUBLIC: GET ALL ALERTS
router.get('/', async (req, res) => {
    try {
        const [alerts] = await db.query(
            `SELECT
                fa.alert_id,
                fa.location_id,
                fa.alert_type,
                fa.message,
                fa.report_count,
                fa.period_start,
                fa.period_end,
                fa.status,
                fa.triggered_at,
                fa.resolved_at,
                l.barangay,
                l.purok,
                CONCAT(l.purok, ', ', l.barangay) AS location
             FROM FLOOD_ALERT fa
             INNER JOIN LOCATION l
                ON fa.location_id = l.location_id
             ORDER BY fa.triggered_at DESC, fa.alert_id DESC`
        );

        res.json({
            success: true,
            alerts
        });
    } catch (error) {
        console.error('Fetch alerts error:', error.message);

        res.status(500).json({
            message: 'Unable to retrieve flood alerts.'
        });
    }
});

// ADMIN ONLY: UPDATE ALERT STATUS
router.patch('/:id/status', authMiddleware, async (req, res) => {
    const alertId = Number(req.params.id);
    const allowedStatuses = [
        'Active',
        'Acknowledged',
        'Resolved'
    ];

    const selectedStatus = allowedStatuses.find(
        value =>
            value.toLowerCase() ===
            String(req.body.status || '').toLowerCase()
    );

    if (!Number.isInteger(alertId) || alertId < 1) {
        return res.status(400).json({
            message: 'Invalid alert ID.'
        });
    }

    if (!selectedStatus) {
        return res.status(400).json({
            message: 'Invalid alert status.'
        });
    }

    try {
        const [result] = await db.execute(
            `UPDATE FLOOD_ALERT
             SET status = ?,
                 resolved_at = CASE
                    WHEN ? = 'Resolved' THEN CURRENT_TIMESTAMP
                    ELSE NULL
                 END
             WHERE alert_id = ?`,
            [selectedStatus, selectedStatus, alertId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Flood alert not found.'
            });
        }

        res.json({
            success: true,
            message: 'Alert status updated successfully.'
        });
    } catch (error) {
        console.error('Update alert error:', error.message);

        res.status(500).json({
            message: 'Unable to update alert status.'
        });
    }
});

export default router;