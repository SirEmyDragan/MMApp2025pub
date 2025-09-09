const Project = require('../models/project');
// const ObjectId = require('mongodb').ObjectId;
const { ObjectId } = require('mongodb');

const cloudinary = require("cloudinary").v2;
const fs = require("fs");

// Make sure Cloudinary is configured (could also be in app.js)
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_KEY,
    api_secret: process.env.CLOUDINARY_SECRET,
});

module.exports.index = async (req, res) => {
    const projects = await Project.find({});
    res.render('projects/index', { projects });
};

module.exports.renderNewForm = (req, res) => {
    res.render('projects/new');
};

module.exports.createProject = async (req, res, next) => {
    const project = new Project(req.body.project);

    // Upload each file to Cloudinary
    for (let file of req.files) {
        const result = await cloudinary.uploader.upload(file.path, {
            folder: "myAppUploads", // optional folder
        });

        // Save Cloudinary URL + filename to project.images
        project.images.push({ url: result.secure_url, filename: result.public_id });

        // Delete local file
        fs.unlinkSync(file.path);
    }

    project.author = req.user._id;
    await project.save();

    console.log(project);
    req.flash('success', 'Successfully made a new project!');
    res.redirect(`/projects/${project._id}`);
};

module.exports.showProject = async (req, res) => {
    if (!ObjectId.isValid(req.params.id)) {
        req.session.returnTo = req.session.previousReturnTo;
        console.log('Invalid project show id, returnTo reset to:', req.session.returnTo);
    }
    const project = await Project.findById(req.params.id).populate({
        path: 'comments',
        populate: { path: 'author' }
    }).populate('author');
    if (!project) {
        req.flash('error', 'Cannot find that project!');
        return res.redirect('/projects');
    }
    res.render('projects/show', { project });
};

// module.exports.showProject = async (req, res) => {
//     const project = await Project.findById(req.params.id)
//         .populate('author') // 👈 this is what gives you author.username
//         .populate({
//             path: 'comments',
//             populate: { path: 'author' } // 👈 makes comment.author.username available
//         });

//     if (!project) {
//         req.flash('error', 'Cannot find that project!');
//         return res.redirect('/projects');
//     }
//     res.render('projects/show', { project });
// };


module.exports.renderEditForm = async (req, res) => {
    const { id } = req.params;
    const project = await Project.findById(id);
    if (!project) {
        req.flash('error', 'Cannot find that project!');
        return res.redirect('/projects');
    }
    res.render('projects/edit', { project });
};

module.exports.updateProject = async (req, res) => {
    const { id } = req.params;
    const project = await Project.findByIdAndUpdate(id, { ...req.body.project });

    // Upload new files to Cloudinary
    for (let file of req.files) {
        const result = await cloudinary.uploader.upload(file.path, {
            folder: "myAppUploads",
        });
        project.images.push({ url: result.secure_url, filename: result.public_id });
        fs.unlinkSync(file.path);
    }

    await project.save();

    // Delete selected images from Cloudinary + DB
    if (req.body.deleteImages) {
        for (let filename of req.body.deleteImages) {
            await cloudinary.uploader.destroy(filename);
        }
        await project.updateOne({
            $pull: { images: { filename: { $in: req.body.deleteImages } } },
        });
    }

    console.log(project);
    req.flash("success", "Successfully updated a project!");
    res.redirect(`/projects/${project._id}`);
};

module.exports.deleteProject = async (req, res) => {
    const { id } = req.params;
    await Project.findByIdAndDelete(id);
    req.flash('success', 'Successfully deleted project!');
    res.redirect('/projects');
};
