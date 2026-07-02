const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

/**
 * Check if admin is authenticated
 */
const isAdminAuthenticated = (req, res, next) => {
  if (!req.session || !req.session.adminId) {
    return res.redirect('/admin/login');
  }
  next();
};

/**
 * Check if admin is NOT authenticated (for login page)
 */
const isAdminNotAuthenticated = (req, res, next) => {
  if (req.session && req.session.adminId) {
    return res.redirect('/admin/dashboard');
  }
  next();
};

/**
 * Attach admin data to request
 */
const attachAdminData = async (req, res, next) => {
  try {
    if (req.session && req.session.adminId) {
      const admin = await prisma.adminUser.findUnique({
        where: { id: req.session.adminId }
      });
      res.locals.admin = admin;
    }
  } catch (error) {
    console.error('Error attaching admin data:', error);
  }
  next();
};

module.exports = {
  isAdminAuthenticated,
  isAdminNotAuthenticated,
  attachAdminData
};
