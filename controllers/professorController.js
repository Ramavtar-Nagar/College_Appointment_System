// Our all Profesor Specific APIs

const Availability = require('../models/Availability');
const Appointment = require('../models/Appointment');
const User = require('../models/User');

// @route   POST api/professor/availability
// @desc    Profesor sets ther availability
// @access  Private ( Only Professors )
exports.setAvailability = async( req, res) => {

    const { startTime, endTime} = req.body;

    try{
        // Getting form auth middleware
        const professorId = req.user.id;

        if(!startTime || !endTime){
            return res.status(400).json({
                msg: 'Start time and End Time are Required'
            });
        }

        const newAvailability = new Availability({
            professor: professorId,
            startTime,
            endTime
        });

        await newAvailability.save();
        res.json({
            msg: 'Availability Added Successfully',
             availability: newAvailability
        });
    } catch( error){
        console.error(error.message);
        // Checking Duplicate Error
        if (error.code === 11000){
            return res.status(400).json({
                msg: 'This same Availabilty slot Already Exists for you.'
            });
        }
        res.status(500).send("server error");
    }
};

// @route   DELETE api/professor/appointments/:appointmentId
// @desc    For Professors to Cancel Appointments 
// @access  Private ( Only Professors )

exports.cancelAppointment = async (req, res) => {
    try {
        const professorId = req.user.id;
        const appointmentId = req.params.appointmentId;

        let appointment = await Appointment.findById(appointmentId).populate('availabilitySlot');

        if(!appointment){
            return res.status(404).json({
                msg: 'Appointment Not Found'
            });
        }

        // Ensuring only Involved Professors can Cancel their Appointment
        if (appointment.professor.toString() !== professorId) {
            return res.status(401).json({
                msg: 'You are not Authorized to Cancel This Appointment'
            });
        }

        // Updating availability slot to free again
        await Availability.findByIdAndUpdate(appointment.availabilitySlot._id, {
            isBooked: false,
            bookedBy: null
        });
        
        // Marking the Appointment as Canceled
        appointment.status = 'canceled';
        await appointment.save();

        res.json({
            msg: 'Appointment Canceled Successfully', appointment
        });
    } catch(error) {
        console.error(error.message);
        res.status(500).send("server error");
    }
};
