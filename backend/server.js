const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables immediately with explicit file path
dotenv.config({ path: path.join(__dirname, '.env') });

const connectDB = require('./config/db');

// Route imports
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const productRoutes = require('./routes/productRoutes');
const adminProductRoutes = require('./routes/adminProductRoutes');
const auctionRoutes = require('./routes/auctionRoutes');
const bidRoutes = require('./routes/bidRoutes');
const adminBidRoutes = require('./routes/adminBidRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const disputeRoutes = require('./routes/disputeRoutes');
const adminDisputeRoutes = require('./routes/adminDisputeRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const adminTransactionRoutes = require('./routes/adminTransactionRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminAnalyticsRoutes = require('./routes/adminAnalyticsRoutes');
const adminAuditRoutes = require('./routes/adminAuditRoutes');
const seedAdmin = require('./utils/seedAdmin');

// Connect to Database and ensure seed Admin exists
connectDB().then(async () => {
  try {
    await seedAdmin();
  } catch (err) {
    console.error('Initial admin seeding error:', err.message);
  }
});

const app = express();

// Security Headers Middleware (Helmet)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allows uploaded images to be served statically
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  })
);

// Environment-aware CORS configuration
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. server-to-server or test scripts)
      if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
        callback(null, true);
      } else {
        callback(new Error('CORS policy: Access from this origin is not allowed'));
      }
    },
    credentials: true,
  })
);

// Request body size limits
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Audit logger for state-modifying HTTP requests
app.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    console.log(`[MUTATION ATTEMPT] ${new Date().toISOString()} | Method: ${req.method} | URL: ${req.originalUrl} | IP: ${req.ip} | UA: ${req.get('user-agent')}`);
  }
  next();
});

// Auth Rate Limiter (Protects login/registration endpoints while allowing tests)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 250, // 250 requests per window (supports test suites & normal usage)
  message: {
    success: false,
    message: 'Too many authentication attempts from this IP, please try again after 15 minutes',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Serve uploaded product images statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/admin/products', adminProductRoutes);
app.use('/api/auctions', auctionRoutes);
app.use('/api/bids', bidRoutes);
app.use('/api/admin/bids', adminBidRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/disputes', disputeRoutes);
app.use('/api/admin/disputes', adminDisputeRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/admin/transactions', adminTransactionRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin/analytics', adminAnalyticsRoutes);
app.use('/api/admin/audit-logs', adminAuditRoutes);

// Health Check Route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'AuctionTrust Platform Backend is running',
  });
});

// Root fallback route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to AuctionTrust Platform API. Check /api/health for service status.',
  });
});

// 404 Handler for unknown routes
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

// Global Error Handler Middleware
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

// Handle uncaught exceptions and unhandled rejections gracefully
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

const { checkAndResolveExpiredAuctions } = require('./utils/auctionStatus');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  // Run initial check and start background interval every 10s for real-time auction resolution
  checkAndResolveExpiredAuctions();
  setInterval(checkAndResolveExpiredAuctions, 10000);
});
