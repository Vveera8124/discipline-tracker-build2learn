const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { JWT_SECRET, TOKEN_TTL_SECONDS } = require('../utils/jwt');
const { users, revokedTokens } = require('../models/client');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const BCRYPT_ROUNDS = 10;

function issueToken(userId) {
  return jwt.sign({ sub: userId }, JWT_SECRET, {
    expiresIn: TOKEN_TTL_SECONDS,
    jwtid: crypto.randomUUID(),
  });
}

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body || {};

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email, and password are required' });
  }

  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'password must be at least 8 characters' });
  }

  if (users.findOne({ email })) {
    return res.status(409).json({ error: 'Email is already registered' });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = users.create({ name, email, password_hash: passwordHash });

  return res.status(201).json({
    token: issueToken(user.id),
    user: { id: user.id, name: user.name, email: user.email },
  });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  const user = users.findOne({ email });
  if (!user || !user.password_hash) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  return res.json({
    token: issueToken(user.id),
    user: { id: user.id, name: user.name, email: user.email },
  });
});

router.post('/logout', requireAuth, (req, res) => {
  const { jti, exp } = req.tokenPayload;

  revokedTokens.create({
    jti,
    expires_at: new Date(exp * 1000).toISOString(),
  });

  return res.status(204).send();
});

module.exports = router;
