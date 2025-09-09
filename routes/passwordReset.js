const express = require('express');
const router = express.Router();
const catchAsync = require('../utils/catchAsync');

const forgotPasswordController = require('../controllers/reset-password');

router.route('/forgot-password')
    .get(forgotPasswordController.renderForgotPassword)
    .post(catchAsync(forgotPasswordController.forgotPassword));


router.route('/reset-password')
    .post(catchAsync(forgotPasswordController.resetPassword));

router.route('/reset-password/:userId/:token')
    .get(forgotPasswordController.renderResetPassword)


module.exports = router;