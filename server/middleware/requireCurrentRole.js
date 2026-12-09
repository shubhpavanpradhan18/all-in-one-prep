const User = require('../models/User');

// Like requireRole, but checks the role stored in the database right now
// instead of the one inside the login token. Used for the placement cell,
// where a removed officer must lose access at once, not when their token
// expires a week later.
function requireCurrentRole(...allowedRoles) {
  return async (req, res, next) => {
    try {
      if (!req.user) return res.status(401).json({ message: 'Not authenticated' });
      const user = await User.findById(req.user.id).select('role');
      if (!user || !allowedRoles.includes(user.role)) {
        return res.status(403).json({ message: 'Your account doesn\'t have access to this page.' });
      }
      req.user.role = user.role;
      next();
    } catch (err) {
      res.status(500).json({ message: 'Could not check your access', error: err.message });
    }
  };
}

module.exports = requireCurrentRole;
