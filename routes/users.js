const express = require('express');
const router = express.Router();
const { storeReturnTo } = require('../middleware');

const users = require('../controllers/users');
const catchAsync = require('../utils/catchAsync'); //catchAsync() instead of try {} catch(e){next(e)} to catch the async errors from async function
const passport = require('passport');


router.route('/register')
    .get(users.renderRegister)
    .post(catchAsync(users.register));

router.post('/login',
    // use the storeReturnTo middleware to save the returnTo value from session to res.locals
    storeReturnTo,
    // passport.authenticate logs the user in and clears req.session
    passport.authenticate('local', { failureFlash: true, failureRedirect: '/login' }),
    // Now we can use res.locals.returnTo to redirect the user after login
    (req, res) => {
        req.flash('success', 'Welcome back!');
        const redirectUrl = res.locals.returnTo || '/projects'; // update this line to use res.locals.returnTo now
        res.redirect(redirectUrl);
    });
    
router.route('/login')
    .get(users.renderLogin)
    .post(passport.authenticate('local', { failureFlash: true, failureRedirect: '/login' }), users.login)


// router.get('/logout', users.logout)
router.get('/logout', (req, res, next) => {
    req.logout(function (err) {
        if (err) {
            return next(err);
        }
        req.flash('success', 'Goodbye!');
        res.redirect('/projects');
    });
});

module.exports = router;