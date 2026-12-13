// Comment.js
const mongoose = require('mongoose');
const tenantScope = require('./plugins/tenantScope');

const commentSchema = new mongoose.Schema(
    {
        taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
        authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        body: { type: String, required: true, trim: true },
    },
    { timestamps: true }
);

commentSchema.plugin(tenantScope);
module.exports = mongoose.model('Comment', commentSchema);