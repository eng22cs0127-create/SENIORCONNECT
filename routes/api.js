const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const userDetailsController = require('../controllers/userDetailsController');
const schemesController = require('../controllers/schemesController');
const authMiddleware = require('../middleware/auth');

// Health Check
router.get('/health', (req, res) => {
    res.json({
        success: true,
        message: 'SeniorConnect API is running'
    });
});

// Auth Routes
router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/profile', authMiddleware, authController.profile);

// User Details
router.post('/user-details', authMiddleware, userDetailsController.saveDetails);

// Schemes
router.get('/schemes', authMiddleware, schemesController.getSchemes);
router.post('/user-schemes', authMiddleware, schemesController.saveUserSchemes);
router.get('/my-schemes', authMiddleware, schemesController.getUserSchemes);

module.exports = router;
