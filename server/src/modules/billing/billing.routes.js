const express = require('express');
const Plan = require('../../models/Plan');
const Subscription = require('../../models/Subscription');
const Invoice = require('../../models/Invoice');
const User = require('../../models/User');
const { requireAuth, requireRole } = require('../../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// GET /api/billing/overview — Current plan, seat usage, and invoices
router.get('/overview', async (req, res, next) => {
    try {
        const subscription = await Subscription.findOne({ tenantId: req.user.tenantId }).populate('planId');
        const activeSeats = await User.countDocuments({ tenantId: req.user.tenantId, status: { $ne: 'DISABLED' } });
        const invoices = await Invoice.find({}).setOptions({ tenantId: req.user.tenantId }).sort({ createdAt: -1 });
        const plans = await Plan.find({}).sort({ priceMonthlyPaise: 1 });

        res.json({ subscription, activeSeats, invoices, plans });
    } catch (err) {
        next(err);
    }
});

// POST /api/billing/change-plan — Upgrade or downgrade plan
router.post('/change-plan', requireRole('OWNER'), async (req, res, next) => {
    try {
        const { planCode } = req.body;
        const plan = await Plan.findOne({ code: planCode });
        if (!plan) return res.status(404).json({ error: 'Selected plan not found' });

        const subscription = await Subscription.findOneAndUpdate(
            { tenantId: req.user.tenantId },
            { planId: plan._id, status: 'ACTIVE', cancelAtPeriodEnd: false },
            { returnDocument: 'after' }
        ).populate('planId');

        res.json({ subscription });
    } catch (err) {
        next(err);
    }
});

// POST /api/billing/generate-invoice — Integer-paise invoice with 18% GST
router.post('/generate-invoice', requireRole('OWNER', 'ADMIN'), async (req, res, next) => {
    try {
        const subscription = await Subscription.findOne({ tenantId: req.user.tenantId }).populate('planId');
        if (!subscription) return res.status(404).json({ error: 'No active subscription found' });

        const plan = subscription.planId;
        const activeSeats = await User.countDocuments({ tenantId: req.user.tenantId, status: { $ne: 'DISABLED' } });
        const extraSeats = Math.max(0, activeSeats - plan.includedSeats);

        const items = [
            {
                description: `${plan.name} Monthly Base`,
                qty: 1,
                unitPaise: plan.priceMonthlyPaise,
                amountPaise: plan.priceMonthlyPaise,
            },
        ];

        if (extraSeats > 0) {
            items.push({
                description: `Additional Seats (${extraSeats} extra)`,
                qty: extraSeats,
                unitPaise: plan.extraSeatPricePaise,
                amountPaise: extraSeats * plan.extraSeatPricePaise,
            });
        }

        const subtotalPaise = items.reduce((sum, item) => sum + item.amountPaise, 0);
        const taxPaise = Math.round(subtotalPaise * 0.18); // 18% GST in whole paise
        const totalPaise = subtotalPaise + taxPaise;

        const invoice = await Invoice.create({
            tenantId: req.user.tenantId,
            number: `KG-${Date.now().toString(36).toUpperCase()}`,
            items,
            subtotalPaise,
            taxPaise,
            totalPaise,
            status: 'OPEN',
        });

        res.status(201).json({ invoice });
    } catch (err) {
        next(err);
    }
});
// POST /api/billing/webhook — Idempotent payment confirmation
router.post('/webhook', async (req, res, next) => {
    try {
        const { eventId, type, invoiceId } = req.body;
        if (!eventId || !invoiceId) {
            return res.status(400).json({ error: 'Missing eventId or invoiceId' });
        }

        const existing = await Invoice.findOne({ _id: invoiceId, processedEventIds: eventId }).setOptions({
            tenantId: req.user.tenantId,
        });
        if (existing) {
            return res.json({ received: true, duplicate: true, invoice: existing });
        }

        if (type === 'invoice.paid') {
            const invoice = await Invoice.findOneAndUpdate(
                { _id: invoiceId },
                { status: 'PAID', $addToSet: { processedEventIds: eventId } },
                { returnDocument: 'after' }
            ).setOptions({ tenantId: req.user.tenantId });

            if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
            return res.json({ received: true, duplicate: false, invoice });
        }

        res.json({ received: true });
    } catch (err) {
        next(err);
    }
});
module.exports = router;