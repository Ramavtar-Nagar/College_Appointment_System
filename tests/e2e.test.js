// tests/e2e.test.js
const request = require('supertest');
const mongoose = require('mongoose');
// Loading environment variables immediately in the test file
require('dotenv').config({ path: '.env' }); 

const app = require('../server');
const User = require('../models/User');
const Availability = require('../models/Availability');
const Appointment = require('../models/Appointment');
const connectDB = require('../config/db');

// Using a separate database for testing
const TEST_MONGO_URI = process.env.MONGO_URI;
const TEST_DB_NAME = 'college-appointments-test';


beforeAll(async () => {
  // Ensuring we are in a test environment (useful for other logic if needed)
  process.env.NODE_ENV = 'test';

  // Connecting to the test database
  await connectDB(TEST_MONGO_URI, TEST_DB_NAME); 
  console.log(`Connected to test database: ${TEST_DB_NAME}`);


  // Waiting until the connection is fully open before attempting to drop the database
  // This is a more robust way to ensure 'db' is available
  while (mongoose.connection.readyState !== 1) {
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  // Clearing the database before tests to ensure a clean state
  await mongoose.connection.db.dropDatabase();
  console.log(`Dropped test database: ${TEST_DB_NAME}`);
}, 30000);

afterAll(async () => {
  // Cleaning up after tests
  if (mongoose.connection.db) {
    await mongoose.connection.db.dropDatabase(); 
    console.log(`Dropped test database after all tests: ${TEST_DB_NAME}`);
  }
  await mongoose.connection.close();
  console.log('MongoDB connection closed.');
});

describe('College Appointment System E2E User Flow', () => {
  let studentA1Token, studentA2Token, professorP1Token;
  let professorP1Id;
  let availabilitySlotT1Id, availabilitySlotT2Id;
  let appointmentA1T1Id, appointmentA2T2Id;

  // Helper to create a date in the near future for testing availability
  const getFutureDate = (hoursToAdd = 1, minutesOffset = 0) => {
    const date = new Date();
    date.setHours(date.getHours() + hoursToAdd);
    date.setMinutes(minutesOffset);
    date.setSeconds(0);
    date.setMilliseconds(0);
    return date;
  };

  // Your 'it' blocks (all 9 tests) go here, they should be exactly as you have them currently.
  // ... (insert the entire test block from previous response here) ...

  it('1. Student A1 authenticates to access the system.', async () => {
    console.log('\n--- Step 1: Student A1 authenticates ---');
    // Register Student A1
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Student A1',
        email: 'studentA1@example.com',
        password: 'password123',
        role: 'student',
      })
      .expect(200);

    // Login Student A1
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'studentA1@example.com',
        password: 'password123',
      })
      .expect(200);
    studentA1Token = res.body.token;
    expect(studentA1Token).toBeDefined();
    console.log('Student A1 Authenticated (Token Acquired)');
  });

  it('2. Professor P1 authenticates to access the system.', async () => {
    console.log('\n--- Step 2: Professor P1 authenticates ---');
    // Register Professor P1
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Professor P1',
        email: 'professorP1@example.com',
        password: 'password123',
        role: 'professor',
      })
      .expect(200);

    // Login Professor P1
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'professorP1@example.com',
        password: 'password123',
      })
      .expect(200);
    professorP1Token = res.body.token;
    expect(professorP1Token).toBeDefined();

    // Get Professor P1 ID for later steps
    const user = await User.findOne({ email: 'professorP1@example.com' });
    professorP1Id = user._id.toString();
    expect(professorP1Id).toBeDefined();
    console.log('Professor P1 Authenticated (Token & ID Acquired)');
  });

  it('3. Professor P1 specifies which time slots he is free for appointments.', async () => {
    console.log('\n--- Step 3: Professor P1 sets availability ---');
    const startTimeT1 = getFutureDate(1, 0); // 1 hour from now, on the hour
    const endTimeT1 = getFutureDate(1, 30); // 1 hour 30 mins from now
    const startTimeT2 = getFutureDate(2, 0); // 2 hours from now
    const endTimeT2 = getFutureDate(2, 30); // 2 hours 30 mins from now

    // Professor P1 sets availability T1
    const resT1 = await request(app)
      .post('/api/professor/availability')
      .set('x-auth-token', professorP1Token)
      .send({ startTime: startTimeT1.toISOString(), endTime: endTimeT1.toISOString() })
      .expect(200);
    availabilitySlotT1Id = resT1.body.availability._id;
    expect(availabilitySlotT1Id).toBeDefined();
    expect(resT1.body.availability.professor.toString()).toBe(professorP1Id);
    console.log(`Professor P1 set availability for T1 (${startTimeT1.toLocaleString()})`);

    // Professor P1 sets availability T2
    const resT2 = await request(app)
      .post('/api/professor/availability')
      .set('x-auth-token', professorP1Token)
      .send({ startTime: startTimeT2.toISOString(), endTime: endTimeT2.toISOString() })
      .expect(200);
    availabilitySlotT2Id = resT2.body.availability._id;
    expect(availabilitySlotT2Id).toBeDefined();
    expect(resT2.body.availability.professor.toString()).toBe(professorP1Id);
    console.log(`Professor P1 set availability for T2 (${startTimeT2.toLocaleString()})`);
  });

  it('4. Student A1 views available time slots for Professor P1.', async () => {
    console.log('\n--- Step 4: Student A1 views availability ---');
    const res = await request(app)
      .get(`/api/student/professors/${professorP1Id}/availability`)
      .set('x-auth-token', studentA1Token)
      .expect(200);

    expect(res.body.length).toBeGreaterThanOrEqual(2);
    expect(res.body[0].professor.toString()).toBe(professorP1Id);
    expect(res.body.some(slot => slot._id === availabilitySlotT1Id)).toBeTruthy();
    expect(res.body.some(slot => slot._id === availabilitySlotT2Id)).toBeTruthy();
    console.log('Student A1 viewed Professor P1\'s available slots.');
  });

  it('5. Student A1 books an appointment with Professor P1 for time T1.', async () => {
    console.log('\n--- Step 5: Student A1 books T1 ---');
    const res = await request(app)
      .post('/api/student/appointments')
      .set('x-auth-token', studentA1Token)
      .send({ availabilitySlotId: availabilitySlotT1Id })
      .expect(200);

    appointmentA1T1Id = res.body.appointment._id;
    expect(appointmentA1T1Id).toBeDefined();
    expect(res.body.appointment.availabilitySlot.toString()).toBe(availabilitySlotT1Id);
    expect(res.body.appointment.status).toBe('scheduled');

    // Verify availability slot is now booked
    const updatedSlot = await Availability.findById(availabilitySlotT1Id);
    expect(updatedSlot.isBooked).toBe(true);
    console.log('Student A1 booked appointment for T1.');
  });

  it('6. Student A2 authenticates to access the system.', async () => {
    console.log('\n--- Step 6: Student A2 authenticates ---');
    // Register Student A2
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Student A2',
        email: 'studentA2@example.com',
        password: 'password123',
        role: 'student',
      })
      .expect(200);

    // Login Student A2
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'studentA2@example.com',
        password: 'password123',
      })
      .expect(200);
    studentA2Token = res.body.token;
    expect(studentA2Token).toBeDefined();
    console.log('Student A2 Authenticated (Token Acquired)');
  });

  it('7. Student A2 books an appointment with Professor P1 for time T2.', async () => {
    console.log('\n--- Step 7: Student A2 books T2 ---');
    const res = await request(app)
      .post('/api/student/appointments')
      .set('x-auth-token', studentA2Token)
      .send({ availabilitySlotId: availabilitySlotT2Id })
      .expect(200);

    appointmentA2T2Id = res.body.appointment._id;
    expect(appointmentA2T2Id).toBeDefined();
    expect(res.body.appointment.availabilitySlot.toString()).toBe(availabilitySlotT2Id);
    expect(res.body.appointment.status).toBe('scheduled');

    // Verify availability slot is now booked
    const updatedSlot = await Availability.findById(availabilitySlotT2Id);
    expect(updatedSlot.isBooked).toBe(true);
    console.log('Student A2 booked appointment for T2.');
  });

  it('8. Professor P1 cancels the appointment with Student A1.', async () => {
    console.log('\n--- Step 8: Professor P1 cancels A1-T1 appointment ---');
    const res = await request(app)
      .put(`/api/professor/appointments/${appointmentA1T1Id}/cancel`)
      .set('x-auth-token', professorP1Token)
      .expect(200);

    expect(res.body.appointment.status).toBe('canceled');

    // Verify availability slot is now free again
    const updatedSlot = await Availability.findById(availabilitySlotT1Id);
    expect(updatedSlot.isBooked).toBe(false);
    expect(updatedSlot.bookedBy).toBeNull();
    console.log('Professor P1 cancelled the appointment with Student A1.');
  });

  it('9. Student A1 checks their appointments and realizes they do not have any pending appointments.', async () => {
    console.log('\n--- Step 9: Student A1 checks appointments ---');
    const res = await request(app)
      .get('/api/student/appointments/me')
      .set('x-auth-token', studentA1Token)
      .expect(200);

    expect(res.body).toEqual([]); // Student A1 should have no pending appointments
    console.log('Student A1 has no pending appointments.');

    // Optionally check if Student A2 still has their appointment
    console.log('\n--- Verification: Student A2 still has their appointment ---');
    const resA2 = await request(app)
      .get('/api/student/appointments/me')
      .set('x-auth-token', studentA2Token)
      .expect(200);
    expect(resA2.body.length).toBe(1);
    expect(resA2.body[0].availabilitySlot._id.toString()).toBe(availabilitySlotT2Id);
    console.log('Student A2 still has their appointment for T2.');
  });
});