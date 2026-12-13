const mongoose = require('mongoose');
const tenantScope = require('./plugins/tenantScope');

const taskSchema = new mongoose.Schema(
    {
        projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
        title: { type: String, required: true, trim: true, maxlength: 200 },
        status: { type: String, enum: ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE', 'ARCHIVED'], default: 'TODO' },
        priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'MEDIUM' },
        assigneeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        dueDate: { type: Date, default: null },
    },
    { timestamps: true }
);

taskSchema.plugin(tenantScope);
taskSchema.index({ tenantId: 1, projectId: 1, status: 1 });
module.exports = mongoose.model('Task', taskSchema);