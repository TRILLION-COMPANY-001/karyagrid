const mongoose = require('mongoose');
const tenantScope = require('./plugins/tenantScope');

const projectSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        description: { type: String, trim: true, default: '' },
        status: { type: String, enum: ['ACTIVE', 'ARCHIVED'], default: 'ACTIVE' },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    },
    { timestamps: true }
);

projectSchema.plugin(tenantScope);
module.exports = mongoose.model('Project', projectSchema);