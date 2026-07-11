const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../utils/jwt');
const { revokedTokens } = require('../models/client');

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header' });
  }

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  if (revokedTokens.findOne({ jti: payload.jti })) {
    return res.status(401).json({ error: 'Token has been revoked' });
  }

  req.userId = payload.sub;
  req.tokenPayload = payload;
  next();
}

module.exports = { requireAuth };
