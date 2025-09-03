// SErver Setup
require('dotenv').config();
const express= require('express');
const connectDB = require('./config/db');

const app = express();

// connecting to the databse
connectDB();

// Initializing our middleware
app.use(express.json({ extended : false}));
app.get('/', (req, res) => res.send('API RUNNING'));

// Defining our all required routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/professor', require('./routes/professorRoutes'));
app.use('/api/student', require('./routes/studentRoutes'));

const PORT = process.env.PORT || 5000;

// app.listen(PORT, () => console.log(`Our Server Started Successfully on port: ${PORT}`));


// Only starting to listen if not in test environment
if (require.main === module && process.env.NODE_ENV !== 'test') {
  connectDB();
  app.listen(PORT, () => console.log(`Our Server Started Successfully on port: ${PORT}`));
}


module.exports = app;