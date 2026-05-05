const db = require('../config/database');

exports.getSchemes = async (req, res) => {
    const { age, income, state } = req.query;

    if (!age || !income || !state) {
        return res.status(400).json({
            success: false,
            message: 'Age, income, and state are required'
        });
    }

    try {
        const [schemes] = await db.query(
            `SELECT * FROM schemes
             WHERE min_age <= ?
             AND max_income >= ?
             AND (state = 'ALL' OR state = ?)`,
            [age, income, state]
        );

        res.json({
            success: true,
            data: {
                schemes
            }
        });

    } catch (err) {
        res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

exports.saveUserSchemes = async (req, res) => {
    const { schemeIds } = req.body;
    const userId = req.user.id;

    if (!schemeIds || !Array.isArray(schemeIds)) {
        return res.status(400).json({
            success: false,
            message: 'schemeIds must be an array'
        });
    }

    try {
        for (const schemeId of schemeIds) {
            await db.query(
                'INSERT INTO user_schemes (user_id, scheme_id) VALUES (?, ?)',
                [userId, schemeId]
            );
        }

        res.status(201).json({
            success: true,
            message: 'User schemes saved successfully'
        });

    } catch (err) {
        res.status(500).json({
            success: false,
            message: err.message
        });
    }
};
exports.getUserSchemes = async (req, res) => {
    try {
        const userId = req.user.id;

        const [rows] = await db.query(`
            SELECT s.*
            FROM user_schemes us
            JOIN schemes s ON us.scheme_id = s.id
            WHERE us.user_id = ?
        `, [userId]);

        res.status(200).json({
            success: true,
            data: rows
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch user schemes"
        });
    }
};

