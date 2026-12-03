const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const session = require('express-session');
const passport = require('./config/passport');
const { validateEnvironment } = require('./config/env');
const rateLimit = require('./middleware/rateLimit');
const MongoSessionStore = require('./config/mongoSessionStore');

const productRoutes = require('./routes/productRoutes');
const authRoutes = require('./routes/authRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const aiRoutes = require('./routes/aiRoutes');
const orderRoutes = require('./routes/orderRoutes');
const app = express();
const mongoSessionStore = new MongoSessionStore({
  collection: mongoose.connection.collection('sessions'),
});

const isProduction = process.env.NODE_ENV === 'production';
const configuredOrigins = [process.env.CLIENT_URL, ...(process.env.CORS_ORIGINS || '').split(',')]
  .map((value) => String(value || '').trim()).filter(Boolean);
const allowedOrigins = new Set(configuredOrigins.map((value) => new URL(value).origin));

if (process.env.TRUST_PROXY === 'true') app.set('trust proxy', 1);
app.disable('x-powered-by');

// Baseline security headers. CSP remains disabled until all client asset origins are inventoried.
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  if (isProduction) res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  next();
});

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
  maxAge: 86400,
}));
app.use(express.json({ limit: '1mb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300 }));

app.use(session({
  store: mongoSessionStore,
  name: 'vastra.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  proxy: isProduction && process.env.TRUST_PROXY === 'true',
  cookie: {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    maxAge: 10 * 60 * 1000,
  },
}));
app.use(passport.initialize());
app.use(passport.session());

app.get('/', (req, res) => res.json({ message: 'Vastra Boutique API is running' }));
app.use('/api/products', productRoutes);
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }), authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/ai', rateLimit({ windowMs: 60 * 60 * 1000, max: 10 }), aiRoutes);
app.use('/api/orders', orderRoutes);

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.message === 'Origin is not allowed by CORS') return res.status(403).json({ message: 'This website origin is not allowed.' });
  console.error('Unhandled API error:', { name: err.name || 'Error', status: err.status || 500, path: req.path });
  return res.status(err.status || 500).json({ message: err.status && err.status < 500 ? err.message : 'An unexpected server error occurred.' });
});

async function startServer() {
  validateEnvironment();
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB Connected');
  await mongoSessionStore.ensureIndexes();
  console.log('MongoDB Session Store Ready');
  const PORT = process.env.PORT || 5000;
  return app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}
if (require.main === module) startServer().catch((error) => { console.error(error.message); process.exit(1); });
module.exports = app;
