const Project = require('../models/project');
const Comment = require('../models/comment');

// Create a new comment
module.exports.createComment = async (req, res) => {
    const project = await Project.findById(req.params.id);
    const comment = new Comment(req.body.comment);
    comment.author = req.user._id;
    project.comments.push(comment);
    await comment.save();
    await project.save();
    req.flash('success', 'Created a new comment!');
    res.redirect(`/projects/${project._id}`);
};

// Render edit form for a comment
module.exports.renderCommentEditForm = async (req, res) => {
    const { id } = req.query; // project id
    const { commentId } = req.params;

    const project = await Project.findById(id);
    const comment = await Comment.findById(commentId);

    if (!project) {
        req.flash('error', 'Cannot find that project!');
        return res.redirect('/projects');
    }
    if (!comment) {
        req.flash('error', 'Cannot find that comment!');
        return res.redirect(`/projects/${id}`);
    }

    res.render('projects/editTask', { project, comment });
};

// Update an existing comment
module.exports.updateComment = async (req, res) => {
    const { id, commentId } = req.params; // project id & comment id
    const { comment } = req.body; // { taskstatus, body }

    // Update the comment in the DB
    await Comment.findByIdAndUpdate(commentId, comment, { new: true });

    req.flash('success', 'Successfully updated the task!');
    res.redirect(`/projects/${id}`);
};

module.exports.deleteComment = async (req, res) => {
    const { id, commentId } = req.params;
    await Project.findByIdAndUpdate(id, { $pull: { comments: commentId } });
    await Comment.findByIdAndDelete(req.params.commentId);
    req.flash('success', 'Successfully deleted comment!')
    res.redirect(`/projects/${id}`);
}