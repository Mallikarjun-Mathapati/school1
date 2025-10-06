const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config();

// Import routes
const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/students');
const teacherRoutes = require('./routes/teachers');
const classRoutes = require('./routes/classes');
const attendanceRoutes = require('./routes/attendance');
const assignmentRoutes = require('./routes/assignments');
const gradeRoutes = require('./routes/grades');
const notificationRoutes = require('./routes/notifications');
const announcementRoutes = require('./routes/announcements');
const timetableRoutes = require('./routes/timetable');
const feeRoutes = require('./routes/fees');
const leaveRoutes = require('./routes/leaves');
const dashboardRoutes = require('./routes/dashboard');

// Import middleware
const { errorHandler } = require('./middleware/errorHandler');
const { auth } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/schoolManagementDB', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => {
  console.log('✅ Connected to MongoDB');
})
.catch((error) => {
  console.error('❌ MongoDB connection error:', error);
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/students', auth, studentRoutes);
app.use('/api/teachers', auth, teacherRoutes);
app.use('/api/classes', auth, classRoutes);
app.use('/api/attendance', auth, attendanceRoutes);
app.use('/api/assignments', auth, assignmentRoutes);
app.use('/api/grades', auth, gradeRoutes);
app.use('/api/notifications', auth, notificationRoutes);
app.use('/api/announcements', auth, announcementRoutes);
app.use('/api/timetable', auth, timetableRoutes);
app.use('/api/fees', auth, feeRoutes);
app.use('/api/leaves', auth, leaveRoutes);
app.use('/api/dashboard', auth, dashboardRoutes);

// Health check route
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'School Management System API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Error handling middleware (must be last)
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found',
    availableEndpoints: {
      auth: '/api/auth',
      students: '/api/students',
      teachers: '/api/teachers',
      classes: '/api/classes',
      attendance: '/api/attendance',
      assignments: '/api/assignments',
      grades: '/api/grades',
      notifications: '/api/notifications',
      announcements: '/api/announcements',
      timetable: '/api/timetable',
      fees: '/api/fees',
      leaves: '/api/leaves',
      dashboard: '/api/dashboard'
    }
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📚 School Management System API`);
  console.log(`🌐 http://localhost:${PORT}/api`);
});

module.exports = app;