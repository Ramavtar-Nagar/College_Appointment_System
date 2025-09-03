// Defining our API Endpoints for Authentication

const express = require('express');
const router = express.Router();
const { registerUser, loginUser, getAuthenticatedUser} = require('../controllers/authController');
const auth = require('../middleware/authMiddleware');

// @route POST api/auth/register
// @desc Registers an user
// @access Public
router.post('/register', registerUser);

// @route   POST api/auth/login
// @desc    Authenticate user and getting token
// @access  Public
router.post('/login', loginUser);

// @route   GET api/auth
// @desc    Get logged in user (for testing auth middleware)
// @access  Private
router.get('/', auth, getAuthenticatedUser);

module.exports = router;