const express = require('express');
const { getDb, saveDatabase } = require('../database/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

function generateOrderNo() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hour = String(now.getHours()).padStart(2, '0');
  const minute = String(now.getMinutes()).padStart(2, '0');
  const second = String(now.getSeconds()).padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  
  return `${year}${month}${day}${hour}${minute}${second}${random}`;
}

router.post('/', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const { remark } = req.body;
  const db = getDb();
  
  try {
    const cartResult = db.exec(`
      SELECT cart.*, d.price, d.name as dish_name, d.stock, d.status as dish_status
      FROM cart
      LEFT JOIN dishes d ON cart.dish_id = d.id
      WHERE cart.user_id = ?
    `, [userId]);
    
    if (cartResult.length === 0 || cartResult[0].values.length === 0) {
      return res.status(400).json({ message: '购物车为空' });
    }

    const columns = cartResult[0].columns;
    const cartItems = [];
    cartResult[0].values.forEach(values => {
      const item = {};
      columns.forEach((col, i) => {
        item[col] = values[i];
      });
      cartItems.push(item);
    });

    const validItems = cartItems.filter(item => item.dish_status === 1 && item.stock >= item.quantity);
    if (validItems.length === 0) {
      return res.status(400).json({ message: '所选商品已售罄或下架' });
    }

    let totalAmount = 0;
    validItems.forEach(item => {
      totalAmount += item.price * item.quantity;
    });

    const orderNo = generateOrderNo();
    const now = new Date().toISOString();
    
    db.run(
      'INSERT INTO orders (order_no, user_id, total_amount, status, remark, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [orderNo, userId, totalAmount, 'pending', remark || '', now, now]
    );

    const orderResult = db.exec('SELECT id FROM orders WHERE order_no = ?', [orderNo]);
    const orderId = orderResult[0].values[0][0];

    validItems.forEach(item => {
      const subtotal = item.price * item.quantity;
      db.run(
        'INSERT INTO order_items (order_id, dish_id, dish_name, price, quantity, subtotal) VALUES (?, ?, ?, ?, ?, ?)',
        [orderId, item.dish_id, item.dish_name, item.price, item.quantity, subtotal]
      );

      db.run('UPDATE dishes SET sales_count = sales_count + ?, stock = stock - ? WHERE id = ?', [item.quantity, item.quantity, item.dish_id]);
    });

    db.run('DELETE FROM cart WHERE user_id = ?', [userId]);
    
    saveDatabase();
    
    res.status(201).json({ 
      message: '下单成功', 
      orderId,
      orderNo 
    });
  } catch (error) {
    console.error('下单失败:', error);
    res.status(500).json({ message: '下单失败' });
  }
});

router.get('/', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const { status, page = 1, pageSize = 10 } = req.query;
  const db = getDb();
  
  try {
    let sql = `
      SELECT o.*
      FROM orders o
      WHERE o.user_id = ?
    `;
    const params = [userId];
    
    if (status) {
      sql += ' AND o.status = ?';
      params.push(status);
    }
    
    sql += ' ORDER BY o.created_at DESC';
    
    const countSql = sql.replace('SELECT o.*', 'SELECT COUNT(*) as total');
    const countResult = db.exec(countSql, params);
    const total = countResult[0].values[0][0];
    
    const offset = (page - 1) * pageSize;
    sql += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(pageSize), offset);
    
    const result = db.exec(sql, params);
    
    const orders = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      result[0].values.forEach(values => {
        const order = {};
        columns.forEach((col, i) => {
          order[col] = values[i];
        });
        
        const itemsResult = db.exec('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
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
    
    res.json({
      list: orders,
      total,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      totalPages: Math.ceil(total / pageSize)
    });
  } catch (error) {
    console.error('获取订单列表失败:', error);
    res.status(500).json({ message: '获取订单列表失败' });
  }
});

router.get('/:id', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;
  const db = getDb();
  
  try {
    const result = db.exec(`
      SELECT o.*
      FROM orders o
      WHERE o.id = ? AND o.user_id = ?
    `, [id, userId]);
    
    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({ message: '订单不存在' });
    }

    const columns = result[0].columns;
    const values = result[0].values[0];
    const order = {};
    columns.forEach((col, i) => {
      order[col] = values[i];
    });

    const itemsResult = db.exec('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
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
    
    res.json(order);
  } catch (error) {
    console.error('获取订单详情失败:', error);
    res.status(500).json({ message: '获取订单详情失败' });
  }
});

router.put('/:id/cancel', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;
  const db = getDb();
  
  try {
    const orderResult = db.exec(
      'SELECT * FROM orders WHERE id = ? AND user_id = ? AND status = ?',
      [id, userId, 'pending']
    );
    
    if (orderResult.length === 0 || orderResult[0].values.length === 0) {
      return res.status(400).json({ message: '订单不存在或无法取消' });
    }

    const itemsResult = db.exec('SELECT * FROM order_items WHERE order_id = ?', [id]);
    if (itemsResult.length > 0 && itemsResult[0].values.length > 0) {
      const itemsColumns = itemsResult[0].columns;
      itemsResult[0].values.forEach(itemValues => {
        const item = {};
        itemsColumns.forEach((col, i) => {
          item[col] = itemValues[i];
        });
        db.run('UPDATE dishes SET stock = stock + ? WHERE id = ?', [item.quantity, item.dish_id]);
      });
    }

    const now = new Date().toISOString();
    db.run('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?', ['cancelled', now, id]);
    saveDatabase();
    
    res.json({ message: '订单已取消' });
  } catch (error) {
    console.error('取消订单失败:', error);
    res.status(500).json({ message: '取消订单失败' });
  }
});

module.exports = router;
