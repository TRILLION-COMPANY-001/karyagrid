const jwt = require('jsonwebtoken');
const crypto = require('crypto');

function signAccessToken(user) {
    return jwt.sign(
        { sub: user._id.toString(), tenantId: user.tenantId?.toString() || null, role: user.role },
        process.env.JWT_ACCESS_SECRET,
        { expiresIn: '15m' }
    );
}

function signRefreshToken(userId) {
    return jwt.sign({ sub: userId.toString() }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
}

function hashToken(rawToken) {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
}

module.exports = { signAccessToken, signRefreshToken, hashToken };