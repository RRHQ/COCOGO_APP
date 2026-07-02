/**
 * WebSocket Helper
 * Utility functions untuk emit event ke admin dashboard
 */

let ioInstance = null;

/**
 * Set Socket.IO instance
 */
const setIO = (io) => {
  ioInstance = io;
};

/**
 * Get Socket.IO instance
 */
const getIO = () => {
  return ioInstance;
};

/**
 * Emit event ke dashboard admin
 */
const emitToDashboard = (event, data) => {
  if (ioInstance) {
    ioInstance.to('dashboard').emit(event, data);
    console.log(`WebSocket event emitted: ${event}`, data);
  }
};

/**
 * Emit new transaction event
 */
const emitNewTransaction = (transaction) => {
  emitToDashboard('new-transaction', {
    type: 'new',
    data: transaction
  });
};

/**
 * Emit transaction update event
 */
const emitTransactionUpdate = (transaction) => {
  emitToDashboard('transaction-updated', {
    type: 'update',
    data: transaction
  });
};

/**
 * Emit payment status update
 */
const emitPaymentStatusUpdate = (purchaseId, status, data) => {
  emitToDashboard('payment-status-updated', {
    purchaseId,
    status,
    data
  });
};

/**
 * Emit dashboard stats update
 */
const emitDashboardStatsUpdate = (stats) => {
  emitToDashboard('dashboard-stats-updated', {
    type: 'stats',
    data: stats
  });
  emitDashboardStatsUpdate
};

/**
 * Refresh and emit dashboard stats to all connected admin clients
 */
const refreshDashboardStats = async () => {
  try {
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();

    const totalPurchases = await prisma.purchase.count();
    const totalRevenue = await prisma.purchase.aggregate({
      where: { paymentStatus: 'paid' },
      _sum: { price: true }
    });
    const successfulTransactions = await prisma.purchase.count({
      where: { transactionStatus: 'completed' }
    });
    const failedTransactions = await prisma.purchase.count({
      where: { transactionStatus: 'failed' }
    });

    const stats = {
      totalPurchases,
      totalRevenue: totalRevenue._sum.price || 0,
      successfulTransactions,
      failedTransactions
    };

    emitDashboardStatsUpdate(stats);
    
    await prisma.$disconnect();
  } catch (error) {
    console.error('Error refreshing dashboard stats:', error);
  }
};

// Export the new function
module.exports = {
  setIO,
  getIO,
  emitToDashboard,
  emitNewTransaction,
  emitTransactionUpdate,
  emitPaymentStatusUpdate,
  emitDashboardStatsUpdate,
  refreshDashboardStats
};
