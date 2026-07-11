const express = require('express');
const { domains, subcategories } = require('../models/client');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const allDomains = domains.find({}, { orderBy: 'id' });
  const allSubcategories = subcategories.find({}, { orderBy: 'id' });

  const result = allDomains.map((domain) => ({
    ...domain,
    subcategories: allSubcategories.filter((sub) => sub.domain_id === domain.id),
  }));

  return res.json(result);
});

module.exports = router;
