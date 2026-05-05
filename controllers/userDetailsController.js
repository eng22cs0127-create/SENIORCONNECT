const db = require('../config/database');

exports.saveDetails = async (req, res) => {
    const { age, state, income, language } = req.body;
    const userId = req.user.id;

    if (!age || !state || !income) {
        return res.status(400).json({
            success: false,
            message: 'Age, state, and income are required'
        });
    }

    try {
        // Always insert new record (no update)
        await db.query(
            `INSERT INTO user_details 
             (user_id, age, state, monthly_income, preferred_language)
             VALUES (?, ?, ?, ?, ?)`,
            [userId, age, state, income, language || 'en-IN']
        );

        res.status(201).json({
            success: true,
            message: 'User details saved successfully'
        });

    } catch (err) {
        res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

