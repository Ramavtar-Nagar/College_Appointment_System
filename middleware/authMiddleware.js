// Our Middleware to verify JWT Token and attch user to request object
const jwt = require('jsonwebtoken');

module.exports = function(req, res, next) {

    // Getting token from the header
    const token = req.header('x-auth-token');

    // Checking if there is no token
    if(!token){
        return res.status(401).json({
            msg: 'No Token Found, Authorization DENIED'
        })
    }

    // Verifying the Token that we got
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded.user;
        next();
    } catch( error ){
        res.status(401).json({
            msg: 'Token is INVALID'
        })
    }
};