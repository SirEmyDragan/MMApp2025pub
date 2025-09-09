const User = require('../models/user');
const Token = require("../models/token");
const Joi = require("joi");
const crypto = require("crypto");

const sendEmail = require("../utils/sendEmail");

let userId;
let token;

module.exports.renderForgotPassword = (req, res) => {
    res.render('users/forgot-password');
}

module.exports.renderResetPassword = (req, res) => {
    this.userId = req.params.userId;
    this.token = req.params.token;
    console.log(this.userId);
    res.render('users/reset-password');
}

module.exports.forgotPassword = async (req, res, next) => {
    try {
        const schema = Joi.object({ email: Joi.string().email().required() });
        const { error } = schema.validate(req.body);
        if (error) return res.status(400).send(error.details[0].message);

        const user = await User.findOne({ email: req.body.email });

        if (!user)
            return res.status(400).send("user with given email doesn't exist");

        let token = await Token.findOne({ userId: user._id });
        if (!token) {
            token = await new Token({
                userId: user._id,
                token: crypto.randomBytes(32).toString("hex"),
            }).save();
        }
        const link = `${process.env.BASE_URL}/reset-password/${user._id}/${token.token}`.toString();
        const generateLink = `<p>Click <a href="${link}">here</a> to reset your password</p>`;

        //<p>Click <a href="${process.env.BASE_URL}/password-reset/${user._id}/${token.token}"> to reset password </a> </p>

        await sendEmail(user.email, "Password reset", generateLink);

        res.redirect('/login');
        res.send("password reset link sent to your email account");
    } catch (error) {
        res.send("An error occured");
        console.log(error);
    }
};

module.exports.resetPassword = async (req, res) => {
    try {
        const schema = Joi.object({
            password: Joi.string().min(8).max(256).required(),
            confirmPassword: Joi.ref('password')
        });
        const { error } = schema.validate(req.body);
        if (error) return res.status(400).send(error.details[0].message);


        await User.findById(this.userId).then(function (sanitizedUser) {
            if (sanitizedUser) {
                const token = Token.findOne({
                    userId: this.userId,
                    token: this.token,
                });
                if (!token) return res.status(400).send("Invalid link or expired");

                sanitizedUser.setPassword(req.body.password, function () {
                    sanitizedUser.save();
                    res.status(200).json({ message: 'password reset successful' });
                    res.redirect('/login');
                });
            } else {
                res.status(400).json({ message: 'This user does not exist' });
            }
        }, function (err) {
            console.error(err);
        })
    } catch (error) {
        res.send("An error occured");
        res.redirect('/login');
        console.log(error);
    }
};