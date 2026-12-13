const express = require('express');
const bcrypt = require('bcrypt');
const { z } = require('zod');
const Tenant = require('../../models/Tenant');
const User = require('../../models/User');
const Session = require('../../models/Session');
const Plan = require('../../models/Plan');
const Subscription = require('../../models/Subscription');
const { signAccessToken, signRefreshToken, hashToken } = require('../../utils/tokens');
const { requireAuth } = require('../../middleware/auth');

const router = express.Router();

const registerSchema = z.object({
    companyName: z.string().min(2).max(80),
    name: z.string().min(2).max(80),
    email: z.string().email(),
    password: z.string().min(8),
});

router.post('/register', async (req, res, next) => {
    try {
        const data = registerSchema.parse(req.body);
        const exists = await User.findOne({ email: data.email });
        if (exists) return res.status(409).json({ error: 'Email already registered' });

        const slug = `${data.companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
        const tenant = await Tenant.create({ name: data.companyName, slug });

        const passwordHash = await bcrypt.hash(data.password, 10);
        const user = await User.create({
            tenantId: tenant._id,
            name: data.name,
            email: data.email,
            passwordHash,
            role: 'OWNER',
        });

        const freePlan = await Plan.findOneAndUpdate(
            { code: 'FREE' },
            { name: 'KaryaGrid Free', priceMonthlyPaise: 0, includedSeats: 3, extraSeatPricePaise: 0, maxProjects: 2 },
            { upsert: true, new: true }
        );
        await Subscription.create({ tenantId: tenant._id, planId: freePlan._id });

        const accessToken = signAccessToken(user);
        const refreshToken = signRefreshToken(user._id);
        await Session.create({
            userId: user._id,
            tokenHash: hashToken(refreshToken),
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        });

        res.cookie('refreshToken', refreshToken, { httpOnly: true, sameSite: 'lax', path: '/api/auth' });
        res.status(201).json({
            accessToken,
            user: { id: user._id, name: user.name, email: user.email, role: user.role, tenantId: tenant._id },
        });
    } catch (err) {
        next(err);
    }
});

router.post('/login', async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email: (email || '').toLowerCase() });
        if (!user || user.status !== 'ACTIVE' || !(await bcrypt.compare(password || '', user.passwordHash))) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const accessToken = signAccessToken(user);
        const refreshToken = signRefreshToken(user._id);
        await Session.create({
            userId: user._id,
            tokenHash: hashToken(refreshToken),
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        });

        res.cookie('refreshToken', refreshToken, { httpOnly: true, sameSite: 'lax', path: '/api/auth' });
        res.json({
            accessToken,
            user: { id: user._id, name: user.name, email: user.email, role: user.role, tenantId: user.tenantId },
        });
    } catch (err) {
        next(err);
    }
});

router.get('/me', requireAuth, async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id).select('-passwordHash');
        res.json({ user });
    } catch (err) {
        next(err);
    }
});

module.exports = router;