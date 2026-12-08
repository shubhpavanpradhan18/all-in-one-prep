// Usage: requireRole('admin') or requireRole('admin', 'contributor')
// Must run AFTER requireAuth, since it reads req.user set by that middleware.
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized for this action' });
    }
    next();
  };
}

module.exports = requireRole;
