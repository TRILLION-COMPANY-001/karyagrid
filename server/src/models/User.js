const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
    {
        tenantId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Tenant',
            required: function () {
                return this.role !== 'SUPER_ADMIN';
            },
        },
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        passwordHash: { type: String, required: true },
        role: { type: String, enum: ['OWNER', 'ADMIN', 'MEMBER', 'SUPER_ADMIN'], default: 'MEMBER' },
        status: { type: String, enum: ['INVITED', 'ACTIVE', 'DISABLED'], default: 'ACTIVE' },
    },
    { timestamps: true }
);

userSchema.index({ tenantId: 1, role: 1 });
module.exports = mongoose.model('User', userSchema);