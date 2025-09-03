// Authenticatin Controller
// This file contains the complete logic for user Registration and Login

const bcrypt = require('bcryptjs');
const jsonWebToken = require('jsonwebtoken');
const User = require('../models/User');

// @route POST api/auth/register
// @desc Registering an user
// @access Public

exports.registerUser = async(req, res) => {
    const { name, email, password, role } = req.body;

    try {
        let user = await User.findOne({ email });
        if (user){
            return res.status(400).json({
                msg: 'This User Already Exists'
            });
        }

        user = new User({
            name,
            email,
            password,
            role
        });

        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(password, salt);

        await user.save();
        const payload = {
            user: {
                id: user.id,
                role: user.role
            }
        };

        jsonWebToken.sign(
            payload,
            process.env.JWT_SECRET,
            // Setting time for token expiry as 5 hours
            { expiresIn: '5h'},
            (err, token) => {
                if (err) throw err;
                res.json({ token });
            }
        );
    } catch ( error ){
        console.error(error.message);
        res.status(500).send("server errorr");
    }
};

// @route POST api/auth/login
// @desc Authenticating user and getting the Token
// @access Public

exports.loginUser = async (req, res) => {

    const { email, password} = req.body;

    try{
        let user = await User.findOne({ email});

        if(!user){
            return res.status(400).json({
                msg: 'Invalid Email OR Password'
            });
        }

        const isMatching = await bcrypt.compare(password, user.password);

        if(!isMatching){
            return res.status(400).json({
                msg: 'Invalid Password'
            });
        }

        const payload = {
            user: {
                id: user.id,
                role: user.role
            }
        };

        jsonWebToken.sign(
            payload,
            process.env.JWT_SECRET,
            // Setting time for token expiry as 5 hours
            { expiresIn: '5h'},
            ( err, token) => {
                if (err) throw err;
                res.json({ token});
            }
        );
    } catch ( error) {
        console.error(error.message);
        res.status(500).send("server error");
    }
};



// @route GET api/auth
// @desc Getting logged in user for testing complete auth middleware
// @access Private

exports.getAuthenticatedUser = async ( req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        res.json(user);
    } catch( error) {
        console.error(error.message);
        res.status(500).send("server Error");
    }
};