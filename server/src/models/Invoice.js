// Invoice.js
const mongoose = require('mongoose');
const tenantScope = require('./plugins/tenantScope');

const invoiceSchema = new mongoose.Schema(
    {
        number: { type: String, required: true, unique: true },
        items: [{ description: String, qty: Number, unitPaise: Number, amountPaise: Number }],
        subtotalPaise: { type: Number, required: true },
        taxPaise: { type: Number, required: true },
        totalPaise: { type: Number, required: true },
        status: { type: String, enum: ['OPEN', 'PAID'], default: 'OPEN' },
        processedEventIds: [{ type: String }],
    },
    { timestamps: true }
);

invoiceSchema.plugin(tenantScope);
module.exports = mongoose.model('Invoice', invoiceSchema);