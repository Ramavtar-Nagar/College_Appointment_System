// Doing our Database Connection

const mongoose = require('mongoose');

const connectDB = async () => {
    try{
        await mongoose.connect(process.env.MONGO_URI);
        console.log(`Our MongoDB Connection Successfull`);
    } catch ( error ){
        console.log(error.message);
        // To exit our process with Failure
        process.exit(1);
    }
};

module.exports = connectDB;