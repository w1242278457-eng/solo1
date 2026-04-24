const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb, saveDatabase } = require('../database/db');
const { generateToken, authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.post('/register', (req, res) => {
  const { username, password, name, phone, role } = req.body;
  
  if (!username || !password || !name) {
    return res.status(400).json({ message: '请填写必要信息' });
  }

  const db = getDb();
  
  try {
    const existingUser = db.exec('SELECT * FROM users WHERE username = ?', [username]);
    if (existingUser.length > 0 && existingUser[0].values.length > 0) {
      return res.status(400).json({ message: '用户名已存在' });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);
    
    db.run(
      'INSERT INTO users (username, password, name, phone, role) VALUES (?, ?, ?, ?, ?)',
      [username, hashedPassword, name, phone || '', role || 'student']
    );
    
    saveDatabase();
    
    res.status(201).json({ message: '注册成功' });
  } catch (error) {
    console.error('注册失败:', error);
    res.status(500).json({ message: '注册失败' });
  }
});

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ message: '请输入用户名和密码' });
  }

  const db = getDb();
  
  try {
    const result = db.exec('SELECT * FROM users WHERE username = ?', [username]);
    
    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }

    const columns = result[0].columns;
    const values = result[0].values[0];
    const user = {};
    columns.forEach((col, i) => {
      user[col] = values[i];
    });

    if (!bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }

    const token = generateToken(user);
    
    res.json({
      message: '登录成功',
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (error) {
    console.error('登录失败:', error);
    res.status(500).json({ message: '登录失败' });
  }
});

router.get('/profile', authenticateToken, (req, res) => {
  const db = getDb();
  
  try {
    const result = db.exec('SELECT id, username, name, phone, role, created_at FROM users WHERE id = ?', [req.user.id]);
    
    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({ message: '用户不存在' });
    }

    const columns = result[0].columns;
    const values = result[0].values[0];
    const user = {};
    columns.forEach((col, i) => {
      user[col] = values[i];
    });

    res.json(user);
  } catch (error) {
    console.error('获取用户信息失败:', error);
    res.status(500).json({ message: '获取用户信息失败' });
  }
});

router.put('/profile', authenticateToken, (req, res) => {
  const { name, phone } = req.body;
  const db = getDb();
  
  try {
    db.run(
      'UPDATE users SET name = ?, phone = ? WHERE id = ?',
      [name, phone, req.user.id]
    );
    saveDatabase();
    
    res.json({ message: '更新成功' });
  } catch (error) {
    console.error('更新用户信息失败:', error);
    res.status(500).json({ message: '更新失败' });
  }
});

router.put('/password', authenticateToken, (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const db = getDb();
  
  try {
    const result = db.exec('SELECT password FROM users WHERE id = ?', [req.user.id]);
    
    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({ message: '用户不存在' });
    }

    const currentPassword = result[0].values[0][0];
    
    if (!bcrypt.compareSync(oldPassword, currentPassword)) {
      return res.status(400).json({ message: '原密码错误' });
    }

    const hashedPassword = bcrypt.hashSync(newPassword, 10);
    db.run('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, req.user.id]);
    saveDatabase();
    
    res.json({ message: '密码修改成功' });
  } catch (error) {
    console.error('修改密码失败:', error);
    res.status(500).json({ message: '修改密码失败' });
  }
});

module.exports = router;
