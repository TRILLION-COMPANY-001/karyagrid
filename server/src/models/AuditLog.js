// AuditLog.js
const mongoose = require('mongoose');
const tenantScope = require('./plugins/tenantScope');

const auditLogSchema = new mongoose.Schema(
    {
        actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        action: { type: String, required: true },
        entity: { type: String, required: true },
        meta: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
    { timestamps: true }
);

auditLogSchema.plugin(tenantScope);
auditLogSchema.index({ tenantId: 1, createdAt: -1 });
module.exports = mongoose.model('AuditLog', auditLogSchema);