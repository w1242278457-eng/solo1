const express = require('express');
const { getDb, saveDatabase } = require('../database/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/statistics', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const db = getDb();
  
  try {
    const orderCountResult = db.exec(
      'SELECT COUNT(*) as count FROM orders WHERE user_id = ? AND status != ?',
      [userId, 'cancelled']
    );
    const orderCount = orderCountResult[0].values[0][0];

    const totalAmountResult = db.exec(
      'SELECT SUM(total_amount) as total FROM orders WHERE user_id = ? AND status != ?',
      [userId, 'cancelled']
    );
    const totalAmount = totalAmountResult[0].values[0][0] || 0;

    const pendingOrderResult = db.exec(
      'SELECT COUNT(*) as count FROM orders WHERE user_id = ? AND status = ?',
      [userId, 'pending']
    );
    const pendingOrderCount = pendingOrderResult[0].values[0][0];

    res.json({
      orderCount,
      totalAmount,
      pendingOrderCount
    });
  } catch (error) {
    console.error('获取用户统计信息失败:', error);
    res.status(500).json({ message: '获取统计信息失败' });
  }
});

router.get('/recent-orders', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const db = getDb();
  
  try {
    const result = db.exec(`
      SELECT o.*
      FROM orders o
      WHERE o.user_id = ?
      ORDER BY o.created_at DESC
      LIMIT 5
    `, [userId]);
    
    const orders = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      result[0].values.forEach(values => {
        const order = {};
        columns.forEach((col, i) => {
          order[col] = values[i];
        });
        
        const itemsResult = db.exec('SELECT * FROM order_items WHERE order_id = ? LIMIT 2', [order.id]);
        if (itemsResult.length > 0 && itemsResult[0].values.length > 0) {
          const itemsColumns = itemsResult[0].columns;
          order.items = [];
          itemsResult[0].values.forEach(itemValues => {
            const item = {};
            itemsColumns.forEach((col, i) => {
              item[col] = itemValues[i];
            });
            order.items.push(item);
          });
        }
        
        orders.push(order);
      });
    }
    
    res.json(orders);
  } catch (error) {
    console.error('获取最近订单失败:', error);
    res.status(500).json({ message: '获取最近订单失败' });
  }
});

module.exports = router;
