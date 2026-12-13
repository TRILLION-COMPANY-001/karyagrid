const mongoose = require('mongoose');

const planSchema = new mongoose.Schema(
    {
        code: { type: String, enum: ['FREE', 'STARTER', 'PRO'], required: true, unique: true },
        name: { type: String, required: true },
        priceMonthlyPaise: { type: Number, required: true },
        includedSeats: { type: Number, required: true },
        extraSeatPricePaise: { type: Number, default: 0 },
        maxProjects: { type: Number, required: true },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Plan', planSchema);