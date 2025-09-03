// Our all Student Specific APIs

const Availability = require('../models/Availability');
const Appointment = require('../models/Appointment');
const User = require('../models/User');

// @route   GET api/student/professors/:professorId/availability
// @desc    Student view available time slots of a specific professor
// @access  Private (Only Students)
exports.getProfessorAvailability = async (req, res) => {
    try{
        const professorId = req.params.professorId;

        // Verifying if Professor Exists
        const professor = await User.findById(professorId);
        if ( !professor || professor.role !== 'professor'){
            return res.status(400).json({
                msg: 'Professor Not Found'
            });
        }

        // Finding Available slots that are Not Booked and are in the Future
        const availableSlots = await Availability.find({
            professor: professorId,
            isBooked: false,
            // Only showing Future Slots
            startTime: {$gte: new Date() }
        })
        // Sorting by Start Time fopr better readability
        .sort('startTime');
        res.json(availableSlots);
    } catch (error) {
        console.error(error.message);
        res.status(500).send('Server Error ');
    }
};


// @route   POST api/student/appointments
// @desc    Student Books an appointments with a professor
// @access  Private (Only Student)
exports.bookAppointment = async (req, res) => {
    const { availabilitySlotId } = req.body;
    const studentId = req.user.id;

    try {
        // Finding the Avaiulability Slot
        let availabilitySlot = await Availability.findById(availabilitySlotId);

        if(!availabilitySlot){
            return res.status(400).json({
                msg: 'Availability Slot Not Found'
            });
        }

        if (availabilitySlot.isBooked) {
            return res.status(400).json({
                msg: 'This Slot is Already Booked'
            });
        }

        // Preventing Booking Past Slots
        if(new Date(availabilitySlot.startTime) < new Date()){
            return res.status(400).json({
                msg: 'Can Not Book a Past Slot'
            });
        }

        // Marking the Availability Slot as Booked
        availabilitySlot.isBooked = true;
        availabilitySlot.bookedBy = studentId;
        await availabilitySlot.save();

        // Creating the Appointment
        const newAppointment = new Appointment({
            student: studentId,
            professor: availabilitySlot.professor,
            availabilitySlot: availabilitySlot._id,
            appointmentDate: availabilitySlot.startTime
        });

        await newAppointment.save();
        res.json({
            msg: 'Appointment Booked Succesfully', appointment: newAppointment
        });
    } catch (error){
        console.error(error.message);
        res.status(500).send('Server Error');
    }
};

// @route   GET api/student/appointments/me
// @desc    Students View their own Pending Appointments
// @access  Private (Only Student)
exports.getMyAppointments = async(req, res) => {
    try{
        const studentId = req.user.id;

        const appointments = await Appointment.find({
            student: studentId,
            // Only Showing active/pending Appointments
            status: 'scheduled',
            // Only Showing Future Appointments
            appointmentDate: { $gte: new Date()}
        })
          .populate('professor', ['name', 'email'])
          .populate('availabilitySlot', ['startTime', 'endTime'])
          .sort('appointmentDate');
        res.json(appointments);
    } catch (error){
        console.error(error.message);
        res.status(500).send('Server Eror');
    }
};