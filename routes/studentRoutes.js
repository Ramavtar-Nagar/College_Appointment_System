const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const { getProfessorAvailability, bookAppointment, getMyAppointments } = require('../controllers/studentController');


// Using Middleware to Ensure Only Students Can Access These Routes
const authorizeStudent = (req, res, next) => {
  if (req.user && req.user.role === 'student') {
    next();
  } else {
    res.status(403).json({ msg: 'Authorization denied, Student access only' });
  }
};


// @route   GET api/student/professors/:professorId/availability
// @desc    Student view available time slots of a specific professor
// @access  Private (OnlyStudent)
router.get('/professors/:professorId/availability', auth, authorizeStudent, getProfessorAvailability);


// @route   POST api/student/appointments
// @desc    Student Books an appointments with a professor
// @access  Private (Only Student)
router.post('/appointments', auth, authorizeStudent, bookAppointment);

// @route   GET api/student/appointments/me
// @desc    Student View their own Pending Appointments
// @access  Private (Only Student)
router.get('/appointments/me', auth, authorizeStudent, getMyAppointments);

module.exports = router;