const crypto = require('crypto');

const JWT_SECRET = process.env.JWT_SECRET || (() => {
  console.warn(
    'WARNING: JWT_SECRET is not set. Using an insecure, randomly generated ' +
    'dev-only secret that will invalidate all tokens on restart. Set ' +
    'JWT_SECRET before deploying.'
  );
  return crypto.randomBytes(32).toString('hex');
})();

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

module.exports = { JWT_SECRET, TOKEN_TTL_SECONDS };
