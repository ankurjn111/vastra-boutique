const jwt = require('jsonwebtoken');
exports.protect = (req, res, next) => {
  const match = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
  if (!match) return res.status(401).json({ message: 'Authentication required.' });
  try {
    req.user = jwt.verify(match[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
    return next();
  } catch {
    return res.status(401).json({ message: 'Your session is invalid or has expired. Please sign in again.' });
  }
};
exports.adminOnly = (req, res, next) => req.user?.role === 'admin'
  ? next() : res.status(403).json({ message: 'Admin access required.' });
