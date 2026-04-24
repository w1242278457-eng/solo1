const express = require('express');
const { getDb, saveDatabase } = require('../database/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const db = getDb();
  
  try {
    const result = db.exec(`
      SELECT cart.*, 
             d.name as dish_name,
             d.price,
             d.original_price,
             d.image,
             d.stock,
             d.status as dish_status,
             can.name as canteen_name
      FROM cart
      LEFT JOIN dishes d ON cart.dish_id = d.id
      LEFT JOIN canteens can ON d.canteen_id = can.id
      WHERE cart.user_id = ?
      ORDER BY cart.created_at DESC
    `, [userId]);
    
    const cartItems = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      result[0].values.forEach(values => {
        const item = {};
        columns.forEach((col, i) => {
          item[col] = values[i];
        });
        cartItems.push(item);
      });
    }
    
    let totalAmount = 0;
    cartItems.forEach(item => {
      if (item.dish_status === 1 && item.stock > 0) {
        totalAmount += item.price * item.quantity;
      }
    });
    
    res.json({
      items: cartItems,
      totalAmount,
      totalCount: cartItems.reduce((sum, item) => sum + item.quantity, 0)
    });
  } catch (error) {
    console.error('获取购物车失败:', error);
    res.status(500).json({ message: '获取购物车失败' });
  }
});

router.post('/', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const { dish_id, quantity = 1 } = req.body;
  
  if (!dish_id) {
    return res.status(400).json({ message: '请选择菜品' });
  }

  const db = getDb();
  
  try {
    const dishResult = db.exec('SELECT * FROM dishes WHERE id = ? AND status = 1', [dish_id]);
    if (dishResult.length === 0 || dishResult[0].values.length === 0) {
      return res.status(400).json({ message: '菜品不存在或已下架' });
    }

    const existingItem = db.exec('SELECT * FROM cart WHERE user_id = ? AND dish_id = ?', [userId, dish_id]);
    
    if (existingItem.length > 0 && existingItem[0].values.length > 0) {
      const currentQty = existingItem[0].values[0][3];
      const newQty = currentQty + quantity;
      
      db.run('UPDATE cart SET quantity = ? WHERE user_id = ? AND dish_id = ?', [newQty, userId, dish_id]);
    } else {
      db.run('INSERT INTO cart (user_id, dish_id, quantity) VALUES (?, ?, ?)', [userId, dish_id, quantity]);
    }
    
    saveDatabase();
    
    res.json({ message: '已加入购物车' });
  } catch (error) {
    console.error('加入购物车失败:', error);
    res.status(500).json({ message: '加入购物车失败' });
  }
});

router.put('/:id', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;
  const { quantity } = req.body;
  
  if (quantity == null || quantity < 1) {
    return res.status(400).json({ message: '数量必须大于0' });
  }

  const db = getDb();
  
  try {
    db.run('UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?', [quantity, id, userId]);
    saveDatabase();
    
    res.json({ message: '已更新' });
  } catch (error) {
    console.error('更新购物车失败:', error);
    res.status(500).json({ message: '更新购物车失败' });
  }
});

router.delete('/:id', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;
  const db = getDb();
  
  try {
    db.run('DELETE FROM cart WHERE id = ? AND user_id = ?', [id, userId]);
    saveDatabase();
    
    res.json({ message: '已删除' });
  } catch (error) {
    console.error('删除购物车商品失败:', error);
    res.status(500).json({ message: '删除购物车商品失败' });
  }
});

router.delete('/', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const db = getDb();
  
  try {
    db.run('DELETE FROM cart WHERE user_id = ?', [userId]);
    saveDatabase();
    
    res.json({ message: '购物车已清空' });
  } catch (error) {
    console.error('清空购物车失败:', error);
    res.status(500).json({ message: '清空购物车失败' });
  }
});

module.exports = router;
