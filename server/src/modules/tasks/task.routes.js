const express = require('express');
const { z } = require('zod');
const Task = require('../../models/Task');
const Project = require('../../models/Project');
const { requireAuth } = require('../../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const createTaskSchema = z.object({
    projectId: z.string().min(1),
    title: z.string().min(2).max(200),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
    assigneeId: z.string().nullable().optional(),
    dueDate: z.string().nullable().optional(),
});

router.get('/', async (req, res, next) => {
    try {
        const filter = req.query.projectId ? { projectId: req.query.projectId } : {};
        const tasks = await Task.find(filter).setOptions({ tenantId: req.user.tenantId }).sort({ createdAt: -1 });
        res.json({ tasks });
    } catch (err) {
        next(err);
    }
});

router.post('/', async (req, res, next) => {
    try {
        const data = createTaskSchema.parse(req.body);
        const project = await Project.findOne({ _id: data.projectId }).setOptions({ tenantId: req.user.tenantId });
        if (!project) return res.status(404).json({ error: 'Project not found in your workspace' });

        const task = await Task.create({
            tenantId: req.user.tenantId,
            projectId: data.projectId,
            title: data.title,
            priority: data.priority || 'MEDIUM',
            assigneeId: data.assigneeId || null,
            dueDate: data.dueDate ? new Date(data.dueDate) : null,
        });
        res.status(201).json({ task });
    } catch (err) {
        next(err);
    }
});

router.patch('/:id', async (req, res, next) => {
    try {
        const updates = {};
        if (req.body.title !== undefined) updates.title = req.body.title;
        if (req.body.status !== undefined) updates.status = req.body.status;
        if (req.body.priority !== undefined) updates.priority = req.body.priority;
        if (req.body.assigneeId !== undefined) updates.assigneeId = req.body.assigneeId;

        const task = await Task.findOneAndUpdate({ _id: req.params.id }, updates, { returnDocument: 'after' }).setOptions({
            tenantId: req.user.tenantId,
        });
        if (!task) return res.status(404).json({ error: 'Task not found' });
        res.json({ task });
    } catch (err) {
        next(err);
    }
});

module.exports = router;