const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware to verify JWT token
const auth = async (req, res, next) => {
  try {
    let token;

    // Check if token exists in header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get user from token
      const user = await User.findById(decoded.id).select('-password');

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Token is not valid. User not found.'
        });
      }

      if (!user.isActive) {
        return res.status(401).json({
          success: false,
          message: 'Account is deactivated. Please contact administrator.'
        });
      }

      req.user = user;
      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Token is not valid.'
      });
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error in authentication'
    });
  }
};

// Middleware to check specific roles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Not authenticated.'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(' or ')}. Your role: ${req.user.role}`
      });
    }

    next();
  };
};

// Middleware to check if user is admin
const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin access required.'
    });
  }
  next();
};

// Middleware to check if user is teacher or admin
const teacherOrAdmin = (req, res, next) => {
  if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Teacher or Admin access required.'
    });
  }
  next();
};

// Middleware to check if user can access student data (admin, teacher, parent of student)
const canAccessStudent = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user.role === 'admin') {
      return next();
    }

    if (req.user.role === 'teacher') {
      // Check if teacher teaches this student
      const Student = require('../models/Student');
      const student = await Student.findById(id).populate('class');
      if (student && student.class) {
        // Check if teacher is assigned to this class
        const Class = require('../models/Class');
        const classData = await Class.findById(student.class._id);
        if (classData && classData.classTeacher && classData.classTeacher.toString() === req.user._id.toString()) {
          return next();
        }
      }
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only access students in your assigned class.'
      });
    }

    if (req.user.role === 'parent') {
      // Check if this is the parent's child
      const Student = require('../models/Student');
      const student = await Student.findById(id);
      if (student && student.parentId && student.parentId.toString() === req.user._id.toString()) {
        return next();
      }
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only access your own children.'
      });
    }

    if (req.user.role === 'student') {
      // Students can only access their own data
      if (req.user._id.toString() === id) {
        return next();
      }
      return res.status(403).json({
        success: false,
        message: 'Access denied. Students can only access their own data.'
      });
    }

    return res.status(403).json({
      success: false,
      message: 'Access denied.'
    });
  } catch (error) {
    console.error('canAccessStudent middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error in authorization check'
    });
  }
};

module.exports = {
  auth,
  authorize,
  adminOnly,
  teacherOrAdmin,
  canAccessStudent
};