const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
    {
        tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, unique: true },
        planId: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan', required: true },
        status: { type: String, enum: ['TRIALING', 'ACTIVE', 'PAST_DUE', 'CANCELED'], default: 'ACTIVE' },
        cancelAtPeriodEnd: { type: Boolean, default: false },
        currentPeriodEnd: { type: Date, default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Subscription', subscriptionSchema);