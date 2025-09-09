const express = require('express');
const router = express.Router();

const projects = require('../controllers/projects');
const catchAsync = require('../utils/catchAsync');
const { isLoggedIn, validateProject, isAuthor } = require('../middleware.js');

const multer = require('multer'); // Multer for file uploads
const upload = multer({ dest: 'uploads/' }); // store temp files locally

const Project = require('../models/project');

router.route('/')
    .get(catchAsync(projects.index))
    // upload.array('image') saves files to /uploads, then projects.createProject will push them to Cloudinary
    .post(isLoggedIn, upload.array('image'), validateProject, catchAsync(projects.createProject));

router.get('/new', isLoggedIn, projects.renderNewForm);

router.route('/:id')
    .get(catchAsync(projects.showProject))
    .put(isLoggedIn, isAuthor, upload.array('image'), validateProject, catchAsync(projects.updateProject))
    .delete(isLoggedIn, isAuthor, catchAsync(projects.deleteProject));

router.get('/:id/edit', isLoggedIn, isAuthor, catchAsync(projects.renderEditForm));

module.exports = router;
