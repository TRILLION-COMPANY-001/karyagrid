const express = require('express');
const { z } = require('zod');
const Project = require('../../models/Project');
const Subscription = require('../../models/Subscription');
const { requireAuth, requireRole } = require('../../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const createProjectSchema = z.object({
    name: z.string().min(2).max(100),
    description: z.string().max(500).optional(),
});

router.get('/', async (req, res, next) => {
    try {
        const projects = await Project.find({}).setOptions({ tenantId: req.user.tenantId }).sort({ createdAt: -1 });
        res.json({ projects });
    } catch (err) {
        next(err);
    }
});

router.post('/', requireRole('OWNER', 'ADMIN'), async (req, res, next) => {
    try {
        const data = createProjectSchema.parse(req.body);
        const sub = await Subscription.findOne({ tenantId: req.user.tenantId }).populate('planId');
        const activeCount = await Project.countDocuments({ status: 'ACTIVE' }).setOptions({ tenantId: req.user.tenantId });

        if (sub && sub.planId.maxProjects !== -1 && activeCount >= sub.planId.maxProjects) {
            return res.status(403).json({ error: `Plan limit reached (${sub.planId.maxProjects} active projects max)` });
        }

        const project = await Project.create({
            tenantId: req.user.tenantId,
            name: data.name,
            description: data.description || '',
            createdBy: req.user.id,
        });
        res.status(201).json({ project });
    } catch (err) {
        next(err);
    }
});

module.exports = router;