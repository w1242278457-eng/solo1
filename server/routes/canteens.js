const express = require('express');
const { getDb } = require('../database/db');

const router = express.Router();

router.get('/', (req, res) => {
  const db = getDb();
  
  try {
    const result = db.exec('SELECT * FROM canteens WHERE status = 1 ORDER BY id');
    
    const canteens = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      result[0].values.forEach(values => {
        const canteen = {};
        columns.forEach((col, i) => {
          canteen[col] = values[i];
        });
        canteens.push(canteen);
      });
    }
    
    res.json(canteens);
  } catch (error) {
    console.error('获取食堂列表失败:', error);
    res.status(500).json({ message: '获取食堂列表失败' });
  }
});

router.get('/:id', (req, res) => {
  const { id } = req.params;
  const db = getDb();
  
  try {
    const result = db.exec('SELECT * FROM canteens WHERE id = ? AND status = 1', [id]);
    
    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({ message: '食堂不存在' });
    }

    const columns = result[0].columns;
    const values = result[0].values[0];
    const canteen = {};
    columns.forEach((col, i) => {
      canteen[col] = values[i];
    });
    
    res.json(canteen);
  } catch (error) {
    console.error('获取食堂详情失败:', error);
    res.status(500).json({ message: '获取食堂详情失败' });
  }
});

router.get('/:id/windows', (req, res) => {
  const { id } = req.params;
  const db = getDb();
  
  try {
    const result = db.exec('SELECT * FROM windows WHERE canteen_id = ? ORDER BY sort_order', [id]);
    
    const windows = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      result[0].values.forEach(values => {
        const window = {};
        columns.forEach((col, i) => {
          window[col] = values[i];
        });
        windows.push(window);
      });
    }
    
    res.json(windows);
  } catch (error) {
    console.error('获取食堂窗口失败:', error);
    res.status(500).json({ message: '获取食堂窗口失败' });
  }
});

module.exports = router;
