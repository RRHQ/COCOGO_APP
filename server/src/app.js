require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const session = require('express-session');
const websocketHelper = require('./utils/websocket.helper');

const paketRoutes = require('./routes/paket.routes');
const barcodeRoutes = require('./routes/barcode.routes');
const paymentRoutes = require('./routes/payment.routes');
const adminRoutes = require('./routes/admin.routes');

const { attachAdminData } = require('./middlewares/auth.middleware');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Make io accessible to routes
app.set('io', io);

// Set io instance untuk websocket helper
websocketHelper.setIO(io);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

// Session middleware
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key',
  resave: false,
  saveUninitialized: true,
  cookie: {
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production'
  }
}));

// Attach admin data to locals
app.use(attachAdminData);

// Routes
app.use('/api', paketRoutes);
app.use('/api', barcodeRoutes);
app.use('/api', paymentRoutes);
app.use('/admin', adminRoutes);

// Default redirect
app.get('/', (req, res) => {
  res.redirect('/admin/dashboard');
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('404');
});

// WebSocket connection handler
io.on('connection', (socket) => {
  console.log('Admin client connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('Admin client disconnected:', socket.id);
  });

  socket.on('subscribe-dashboard', () => {
    socket.join('dashboard');
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = { app, io };
