const express = require('express');
const { getDb } = require('../database/db');

const router = express.Router();

router.get('/categories', (req, res) => {
  const db = getDb();
  
  try {
    const result = db.exec('SELECT * FROM categories ORDER BY sort_order');
    
    const categories = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      result[0].values.forEach(values => {
        const category = {};
        columns.forEach((col, i) => {
          category[col] = values[i];
        });
        categories.push(category);
      });
    }
    
    res.json(categories);
  } catch (error) {
    console.error('获取分类列表失败:', error);
    res.status(500).json({ message: '获取分类列表失败' });
  }
});

router.get('/recommended', (req, res) => {
  const db = getDb();
  
  try {
    const result = db.exec(`
      SELECT d.*, 
             c.name as category_name,
             can.name as canteen_name,
             w.name as window_name
      FROM dishes d
      LEFT JOIN categories c ON d.category_id = c.id
      LEFT JOIN canteens can ON d.canteen_id = can.id
      LEFT JOIN windows w ON d.window_id = w.id
      WHERE d.status = 1 AND d.is_recommended = 1
      ORDER BY d.sales_count DESC
    `);
    
    const dishes = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      result[0].values.forEach(values => {
        const dish = {};
        columns.forEach((col, i) => {
          dish[col] = values[i];
        });
        dishes.push(dish);
      });
    }
    
    res.json(dishes);
  } catch (error) {
    console.error('获取推荐菜品失败:', error);
    res.status(500).json({ message: '获取推荐菜品失败' });
  }
});

router.get('/hot', (req, res) => {
  const db = getDb();
  
  try {
    const result = db.exec(`
      SELECT d.*, 
             c.name as category_name,
             can.name as canteen_name,
             w.name as window_name
      FROM dishes d
      LEFT JOIN categories c ON d.category_id = c.id
      LEFT JOIN canteens can ON d.canteen_id = can.id
      LEFT JOIN windows w ON d.window_id = w.id
      WHERE d.status = 1 AND d.is_hot = 1
      ORDER BY d.sales_count DESC
    `);
    
    const dishes = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      result[0].values.forEach(values => {
        const dish = {};
        columns.forEach((col, i) => {
          dish[col] = values[i];
        });
        dishes.push(dish);
      });
    }
    
    res.json(dishes);
  } catch (error) {
    console.error('获取热门菜品失败:', error);
    res.status(500).json({ message: '获取热门菜品失败' });
  }
});

router.get('/combo', (req, res) => {
  const db = getDb();
  
  try {
    const result = db.exec(`
      SELECT d.*, 
             c.name as category_name,
             can.name as canteen_name,
             w.name as window_name
      FROM dishes d
      LEFT JOIN categories c ON d.category_id = c.id
      LEFT JOIN canteens can ON d.canteen_id = can.id
      LEFT JOIN windows w ON d.window_id = w.id
      WHERE d.status = 1 AND c.name = '套餐'
      ORDER BY d.sales_count DESC
    `);
    
    const dishes = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      result[0].values.forEach(values => {
        const dish = {};
        columns.forEach((col, i) => {
          dish[col] = values[i];
        });
        dishes.push(dish);
      });
    }
    
    res.json(dishes);
  } catch (error) {
    console.error('获取套餐列表失败:', error);
    res.status(500).json({ message: '获取套餐列表失败' });
  }
});

router.get('/', (req, res) => {
  const { category_id, canteen_id, window_id, keyword, page = 1, pageSize = 10 } = req.query;
  const db = getDb();
  
  try {
    let sql = `
      SELECT d.*, 
             c.name as category_name,
             can.name as canteen_name,
             w.name as window_name
      FROM dishes d
      LEFT JOIN categories c ON d.category_id = c.id
      LEFT JOIN canteens can ON d.canteen_id = can.id
      LEFT JOIN windows w ON d.window_id = w.id
      WHERE d.status = 1
    `;
    const params = [];
    
    if (category_id) {
      sql += ' AND d.category_id = ?';
      params.push(category_id);
    }
    if (canteen_id) {
      sql += ' AND d.canteen_id = ?';
      params.push(canteen_id);
    }
    if (window_id) {
      sql += ' AND d.window_id = ?';
      params.push(window_id);
    }
    if (keyword) {
      sql += ' AND (d.name LIKE ? OR d.description LIKE ?)';
      params.push(`%${keyword}%`);
      params.push(`%${keyword}%`);
    }
    
    sql += ' ORDER BY d.sales_count DESC';
    
    const countSql = sql.replace('SELECT d.*, c.name as category_name, can.name as canteen_name, w.name as window_name', 'SELECT COUNT(*) as total');
    const countResult = db.exec(countSql, params);
    const total = countResult[0].values[0][0];
    
    const offset = (page - 1) * pageSize;
    sql += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(pageSize), offset);
    
    const result = db.exec(sql, params);
    
    const dishes = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      result[0].values.forEach(values => {
        const dish = {};
        columns.forEach((col, i) => {
          dish[col] = values[i];
        });
        dishes.push(dish);
      });
    }
    
    res.json({
      list: dishes,
      total,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      totalPages: Math.ceil(total / pageSize)
    });
  } catch (error) {
    console.error('获取菜品列表失败:', error);
    res.status(500).json({ message: '获取菜品列表失败' });
  }
});

router.get('/:id', (req, res) => {
  const { id } = req.params;
  const db = getDb();
  
  try {
    const result = db.exec(`
      SELECT d.*, 
             c.name as category_name,
             can.name as canteen_name,
             w.name as window_name
      FROM dishes d
      LEFT JOIN categories c ON d.category_id = c.id
      LEFT JOIN canteens can ON d.canteen_id = can.id
      LEFT JOIN windows w ON d.window_id = w.id
      WHERE d.id = ? AND d.status = 1
    `, [id]);
    
    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({ message: '菜品不存在' });
    }

    const columns = result[0].columns;
    const values = result[0].values[0];
    const dish = {};
    columns.forEach((col, i) => {
      dish[col] = values[i];
    });
    
    res.json(dish);
  } catch (error) {
    console.error('获取菜品详情失败:', error);
    res.status(500).json({ message: '获取菜品详情失败' });
  }
});

module.exports = router;
