const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const { setAvailability, cancelAppointment } = require('../controllers/professorController');

// Using Middleware to ensure only Professors can Access These Routes
const authorizeProfessor = ( req, res, next ) => {
    
    if(req.user && req.user.role === 'professor') { // Corrected: req.user
        next();
    } else {
        res.status(403).json({
            msg: 'Authorization Denied, Professor Access Only'
        });
    }
};

// @route   POST api/professor/availability
// @desc    Profesor sets ther availability
// @access  Private (Professor only)
router.post('/availability', auth, authorizeProfessor, setAvailability);


// @route   PUT api/professor/appointments/:appointmentId/cancel
// @desc    For Professors to Cancel Appointments 
// @access  Private (Professor only)
router.put('/appointments/:appointmentId/cancel', auth, authorizeProfessor, cancelAppointment);

module.exports = router;