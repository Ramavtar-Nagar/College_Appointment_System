// Our Schema for Availability

const mongoose = require('mongoose');

const AvailabilitySchema = new mongoose.Schema({
  professor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date,
    required: true
  },
  isBooked: {
    type: Boolean,
    default: false
  },
  bookedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  date: {
    type: Date,
    default: Date.now
  }
});

// Adding compound index so that we can prevent duplication of availability slots for a professor
AvailabilitySchema.index({ professor: 1, startTime: 1, endTime: 1 }, { unique: true });

module.exports = mongoose.model('Availability', AvailabilitySchema);