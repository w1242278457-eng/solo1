const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, '..', 'data', 'campus_ordering.db');

let dbInstance = null;

async function initDatabase() {
  const SQL = await initSqlJs();
  
  const dataDir = path.join(__dirname, '..', 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    dbInstance = new SQL.Database(fileBuffer);
    console.log('数据库已加载');
  } else {
    dbInstance = new SQL.Database();
    console.log('创建新数据库');
  }

  createTables();
  seedData();
  saveDatabase();
  
  return dbInstance;
}

function createTables() {
  dbInstance.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      phone TEXT,
      role TEXT DEFAULT 'student',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  dbInstance.run(`
    CREATE TABLE IF NOT EXISTS canteens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      location TEXT,
      description TEXT,
      image TEXT,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  dbInstance.run(`
    CREATE TABLE IF NOT EXISTS windows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      canteen_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      FOREIGN KEY (canteen_id) REFERENCES canteens(id)
    )
  `);

  dbInstance.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0
    )
  `);

  dbInstance.run(`
    CREATE TABLE IF NOT EXISTS dishes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      original_price REAL,
      image TEXT,
      category_id INTEGER,
      canteen_id INTEGER NOT NULL,
      window_id INTEGER,
      is_recommended INTEGER DEFAULT 0,
      is_hot INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      stock INTEGER DEFAULT 999,
      sales_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id),
      FOREIGN KEY (canteen_id) REFERENCES canteens(id),
      FOREIGN KEY (window_id) REFERENCES windows(id)
    )
  `);

  dbInstance.run(`
    CREATE TABLE IF NOT EXISTS cart (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      dish_id INTEGER NOT NULL,
      quantity INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (dish_id) REFERENCES dishes(id)
    )
  `);

  dbInstance.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_no TEXT UNIQUE NOT NULL,
      user_id INTEGER NOT NULL,
      total_amount REAL NOT NULL,
      status TEXT DEFAULT 'pending',
      remark TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  dbInstance.run(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      dish_id INTEGER NOT NULL,
      dish_name TEXT NOT NULL,
      price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      subtotal REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (dish_id) REFERENCES dishes(id)
    )
  `);
}

function seedData() {
  const usersResult = dbInstance.exec('SELECT COUNT(*) as count FROM users');
  if (usersResult[0].values[0][0] === 0) {
    const hashedPassword = bcrypt.hashSync('123456', 10);
    
    dbInstance.run(
      'INSERT INTO users (username, password, name, phone, role) VALUES (?, ?, ?, ?, ?)',
      ['student1', hashedPassword, '张三', '13800138001', 'student']
    );
    dbInstance.run(
      'INSERT INTO users (username, password, name, phone, role) VALUES (?, ?, ?, ?, ?)',
      ['teacher1', hashedPassword, '李老师', '13800138002', 'teacher']
    );
  }

  const categoriesResult = dbInstance.exec('SELECT COUNT(*) as count FROM categories');
  if (categoriesResult[0].values[0][0] === 0) {
    dbInstance.run('INSERT INTO categories (name, sort_order) VALUES (?, ?)', ['主食', 1]);
    dbInstance.run('INSERT INTO categories (name, sort_order) VALUES (?, ?)', ['炒菜', 2]);
    dbInstance.run('INSERT INTO categories (name, sort_order) VALUES (?, ?)', ['汤品', 3]);
    dbInstance.run('INSERT INTO categories (name, sort_order) VALUES (?, ?)', ['饮料', 4]);
    dbInstance.run('INSERT INTO categories (name, sort_order) VALUES (?, ?)', ['套餐', 5]);
  }

  const canteenImages = {
    canteen1: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImcxIiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojNjY3ZWVhO3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6Izc2NGJhMjtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0idXJsKCNnMSkiIC8+PGNpcmNsZSBjeD0iMjAwIiBjeT0iMTMwIiByPSI4MCIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjEpIiAvPjx0ZXh0IHg9IjIwMCIgeT0iMTQwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI2MCIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiPuS4quSAkeWwj+Wtjiw8L3RleHQ+PHJlY3QgeD0iNTAiIHk9IjIyMCIgd2lkdGg9IjMwMCIgaGVpZ2h0PSI1MCIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjIpIiByeD0iMjUiIC8+PHRleHQgeD0iMjAwIiB5PSIyNTEiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+55m+5aeG5aSH+ivnjrDnlJ9njovmn5k8L3RleHQ+PC9zdmc+',
    canteen2: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImcyIiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojZmE3MDlhO3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6I2ZlZTE0MDtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0idXJsKCNnMikiIC8+PGNpcmNsZSBjeD0iMjAwIiBjeT0iMTMwIiByPSI4MCIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjEpIiAvPjx0ZXh0IHg9IjIwMCIgeT0iMTQwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI2MCIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiPuS4quSAkeWwj+WtqjwvdGV4dD48cmVjdCB4PSI1MCIgeT0iMjIwIiB3aWR0aD0iMzAwIiBoZWlnaHQ9IjUwIiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMikiIHJ4PSIyNSIgLz48dGV4dCB4PSIyMDAiIHk9IjI1MSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTgiIGZpbGw9IndoaXRlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj7nib/nmoTlsI/ljZbvvIzljJfmuLjnjovlj5c8L3RleHQ+PC9zdmc+',
    canteen3: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImczIiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojMTFhOWY0O3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6IzI2YjdlNDtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0idXJsKCNnMykiIC8+PGNpcmNsZSBjeD0iMjAwIiBjeT0iMTMwIiByPSI4MCIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjEpIiAvPjx0ZXh0IHg9IjIwMCIgeT0iMTQwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI1NCIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiPuaVs+W4i+aen+Wtjiw8L3RleHQ+PHJlY3QgeD0iNTAiIHk9IjIyMCIgd2lkdGg9IjMwMCIgaGVpZ2h0PSI1MCIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjIpIiByeD0iMjUiIC8+PHRleHQgeD0iMjAwIiB5PSIyNTEiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+5a6J6Zyo6L+R6YCf77yM546v5aKD5Lya6ZuFPC90ZXh0Pjwvc3ZnPg=='
  };

  const canteensResult = dbInstance.exec('SELECT COUNT(*) as count FROM canteens');
  if (canteensResult[0].values[0][0] === 0) {
    dbInstance.run(
      'INSERT INTO canteens (name, location, description, image, status) VALUES (?, ?, ?, ?, ?)',
      ['第一食堂', '教学楼东侧', '品种丰富，价格实惠', canteenImages.canteen1, 1]
    );
    dbInstance.run(
      'INSERT INTO canteens (name, location, description, image, status) VALUES (?, ?, ?, ?, ?)',
      ['第二食堂', '宿舍区南侧', '特色小吃，口味独特', canteenImages.canteen2, 1]
    );
    dbInstance.run(
      'INSERT INTO canteens (name, location, description, image, status) VALUES (?, ?, ?, ?, ?)',
      ['教师食堂', '行政楼西侧', '安静舒适，环境优雅', canteenImages.canteen3, 1]
    );

    const windowsResult = dbInstance.exec('SELECT COUNT(*) as count FROM windows');
    if (windowsResult[0].values[0][0] === 0) {
      dbInstance.run('INSERT INTO windows (canteen_id, name, description, sort_order) VALUES (?, ?, ?, ?)', [1, '中式快餐窗口', '各类中式快餐', 1]);
      dbInstance.run('INSERT INTO windows (canteen_id, name, description, sort_order) VALUES (?, ?, ?, ?)', [1, '面食窗口', '各类面条、包子', 2]);
      dbInstance.run('INSERT INTO windows (canteen_id, name, description, sort_order) VALUES (?, ?, ?, ?)', [2, '特色小吃窗口', '各地特色小吃', 1]);
      dbInstance.run('INSERT INTO windows (canteen_id, name, description, sort_order) VALUES (?, ?, ?, ?)', [2, '饮品甜点窗口', '奶茶、甜点', 2]);
    }

    const dishImages = {
      '红烧排骨': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImcxIiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojOGI0NTEwO3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6I2Q0NTcwMDtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2ZmZjVlNSIgLz48Y2lyY2xlIGN4PSIyMDAiIGN5PSIxMzAiIHI9IjgwIiBmaWxsPSJ1cmwoI2cxKSIgb3BhY2l0eT0iMC44IiAvPjx0ZXh0IHg9IjIwMCIgeT0iMTM1IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI0NCIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI3MDAiPue7hOeGj+ajrOihljwvdGV4dD48cmVjdCB4PSI4MCIgeT0iMjE1IiB3aWR0aD0iMjQwIiBoZWlnaHQ9IjU4IiBmaWxsPSIjOGI0NTEwIiByeD0iMjkiIC8+PHRleHQgeD0iMjAwIiB5PSIyNTEiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+57K+6YCJ5o6S5qKK77yM546w5LqR5Lu95biA8L3RleHQ+PHJlY3QgeD0iMzAwIiB5PSIyMCIgd2lkdGg9IjgwIiBoZWlnaHQ9IjM2IiBmaWxsPSIjZDQ1NzAwIiByeD0iMTgiIC8+PHRleHQgeD0iMzQwIiB5PSI0NCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTgiIGZpbGw9IndoaXRlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIj7ljJfmnI/jgIHkuKrvvIjljJc8L3RleHQ+PC9zdmc+',
      '番茄炒蛋': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImcyIiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojZmZjMDAwO3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6I2ZmNjYwMDtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2ZmZmZjYyIgLz48Y2lyY2xlIGN4PSIyMDAiIGN5PSIxMzAiIHI9IjgwIiBmaWxsPSJ1cmwoI2cyKSIgb3BhY2l0eT0iMC43IiAvPjx0ZXh0IHg9IjIwMCIgeT0iMTM1IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI0NCIgZmlsbD0iI2MzMzAwMCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjcwMCI+55S755i/5omL6JuLPC90ZXh0PjxyZWN0IHg9IjgwIiB5PSIyMTUiIHdpZHRoPSIyNDAiIGhlaWdodD0iNTgiIGZpbGw9IiNmZmY2ZDAiIHJ4PSIyOSIgLz48dGV4dCB4PSIyMDAiIHk9IjI1MSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTgiIGZpbGw9IiM4YjQ1MTAiIHRleHQtYW5jaG9yPSJtaWRkbGUiPuerh+W4gueyse+9k+S4quWFrO+8jOWNs+Wwj+aYtjwvdGV4dD48cmVjdCB4PSIzMjAiIHk9IjIwIiB3aWR0aD0iNjAiIGhlaWdodD0iMzYiIGZpbGw9IiNjMzMwMDAiIHJ4PSIxOCIgLz48dGV4dCB4PSIzNTAiIHk9IjQ0IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOCIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiPu+8jA4PC90ZXh0Pjwvc3ZnPg==',
      '宫保鸡丁': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImczIiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojZTU3MzA1O3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6I2NjMDAwMDtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2ZmZjNlNSIgLz48Y2lyY2xlIGN4PSIyMDAiIGN5PSIxMzAiIHI9IjgwIiBmaWxsPSJ1cmwoI2czKSIgb3BhY2l0eT0iMC44IiAvPjx0ZXh0IHg9IjIwMCIgeT0iMTI4IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI0NCIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI3MDAiPua7v+S8n+WAueS4ryjwvdGV4dD48dGV4dCB4PSIyMDAiIHk9IjE1OCIgbWFza2VyLXNwYWNpbmc9IjAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjI4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCIg5bGV5Zu+8mue+juWKoDwvdGV4dD48cmVjdCB4PSI4MCIgeT0iMjE1IiB3aWR0aD0iMjQwIiBoZWlnaHQ9IjU4IiBmaWxsPSIjZTU3MzA1IiByeD0iMjkiIC8+PHRleHQgeD0iMjAwIiB5PSIyNTEiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+57uI5YWs5bee6IuC6aOO77yM6bqB6L6j6ZuG6aaZPC90ZXh0PjxyZWN0IHg9IjI5MCIgeT0iMjAiIHdpZHRoPSI5MCIgaGVpZ2h0PSIzNiIgZmlsbD0iI2NjMDAwMCIgcng9IjE4IiAvPjx0ZXh0IHg9IjMzNSIgeT0iNDQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCI+5paw5LuT44CBMTI8L3RleHQ+PC9zdmc+',
      '蛋炒饭': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9Imc0IiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojZmVlYmM3O3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6I2ZiYzhiMDtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2ZmZmZjYyIgLz48Y2lyY2xlIGN4PSIyMDAiIGN5PSIxMzAiIHI9IjgwIiBmaWxsPSJ1cmwoI2c0KSIgb3BhY2l0eT0iMC45IiAvPjx0ZXh0IHg9IjIwMCIgeT0iMTI4IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI0NCIgZmlsbD0iIzhkNjU0NyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjcwMCI+6JuL5aOV6aWtPC90ZXh0Pjx0ZXh0IHg9IjIwMCIgeT0iMTU4IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIyOCIgZmlsbD0iIzhkNjU0NyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCI+5rOV5qKm5YiG5Y2O5byAPGwvdGV4dD48cmVjdCB4PSI4MCIgeT0iMjE1IiB3aWR0aD0iMjQwIiBoZWlnaHQ9IjU4IiBmaWxsPSIjZmVlYmM3IiByeD0iMjkiIC8+PHRleHQgeD0iMjAwIiB5PSIyNTEiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmaWxsPSIjOGQ2NTQ3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj7nirfniYjliJPlhajvvIzkuL3mnIvmnIvnmoTljJc8L3RleHQ+PHJlY3QgeD0iMzIwIiB5PSIyMCIgd2lkdGg9IjYwIiBoZWlnaHQ9IjM2IiBmaWxsPSIjOGQ2NTQ3IiByeD0iMTgiIC8+PHRleHQgeD0iMzUwIiB5PSI0NCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTgiIGZpbGw9IndoaXRlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIj7vvIwMTA8L3RleHQ+PC9zdmc+',
      '兰州拉面': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9Imc1IiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojZTZmNGZmO3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6I2I2ZDNmYjtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2ZmZmZjYyIgLz48Y2lyY2xlIGN4PSIyMDAiIGN5PSIxMzAiIHI9IjgwIiBmaWxsPSJ1cmwoI2c1KSIgb3BhY2l0eT0iMC44IiAvPjx0ZXh0IHg9IjIwMCIgeT0iMTI4IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI0NCIgZmlsbD0iIzFhNTI5NyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjcwMCI+5YWw5bee5ouJ5ouLPC90ZXh0Pjx0ZXh0IHg9IjIwMCIgeT0iMTU4IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIyOCIgZmlsbD0iIzFhNTI5NyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCI+5omL5oql5ouJ5ouL5LiA5o2iPC90ZXh0PjxyZWN0IHg9IjgwIiB5PSIyMTUiIHdpZHRoPSIyNDAiIGhlaWdodD0iNTgiIGZpbGw9IiMxYTUyOTciIHJ4PSIyOSIgLz48dGV4dCB4PSIyMDAiIHk9IjI1MSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTgiIGZpbGw9IndoaXRlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj7mi5Pmi5fmiLvms5DvvIzmsLPljaDpnZHluIQ8L3RleHQ+PHJlY3QgeD0iMjkwIiB5PSIyMCIgd2lkdGg9IjkwIiBoZWlnaHQ9IjM2IiBmaWxsPSIjMWE1Mjk3IiByeD0iMTgiIC8+PHRleHQgeD0iMzM1IiB5PSI0NCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTgiIGZpbGw9IndoaXRlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIj7mlrDmnI/jgIHkuKrvvIjljJc8L3RleHQ+PC9zdmc+',
      '小笼包': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9Imc2IiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojZmZmY2Y1O3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6I2ZkZTViZTtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2ZmZmZjYyIgLz48Y2lyY2xlIGN4PSIyMDAiIGN5PSIxMzAiIHI9IjgwIiBmaWxsPSJ1cmwoI2cyKSIgb3BhY2l0eT0iMC45IiAvPjx0ZXh0IHg9IjIwMCIgeT0iMTI4IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI0NCIgZmlsbD0iIzhkNjU0NyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjcwMCI+5bCP562Z5YyFPC90ZXh0Pjx0ZXh0IHg9IjIwMCIgeT0iMTU4IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIyOCIgZmlsbD0iIzhkNjU0NyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCI+55qu54mH5aSn5oiR6byADGwvdGV4dD48cmVjdCB4PSI4MCIgeT0iMjE1IiB3aWR0aD0iMjQwIiBoZWlnaHQ9IjU4IiBmaWxsPSIjOGQ2NTQ3IiByeD0iMjkiIC8+PHRleHQgeD0iMjAwIiB5PSIyNTEiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+55qu54mH5aSn6ZuG77yM5rOh5aSp6buE576OPC90ZXh0PjxyZWN0IHg9IjMyMCIgeT0iMjAiIHdpZHRoPSI2MCIgaGVpZ2h0PSIzNiIgZmlsbD0iIzhkNjU0NyIiByeD0iMTgiIC8+PHRleHQgeD0iMzUwIiB5PSI0NCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTgiIGZpbGw9IndoaXRlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIj7vvIw4PC90ZXh0Pjwvc3ZnPg==',
      '麻辣烫': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9Imc3IiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojZTU3MzA1O3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6I2NjMDAwMDtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2ZmZjNlNSIgLz48Y2lyY2xlIGN4PSIyMDAiIGN5PSIxMzAiIHI9IjgwIiBmaWxsPSJ1cmwoI2czKSIgb3BhY2l0eT0iMC44IiAvPjx0ZXh0IHg9IjIwMCIgeT0iMTI4IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI0NCIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI3MDAiPua7v+e8lue0uTwvdGV4dD48dGV4dCB4PSIyMDAiIHk9IjE1OCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMjgiIGZpbGw9IndoaXRlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIj7mnInlvKDmnIvmnIvngavmsIU8L3RleHQ+PHJlY3QgeD0iODAiIHk9IjIxNSIgd2lkdGg9IjI0MCIgaGVpZ2h0PSI1OCIgZmlsbD0iI2NjMDAwMCIgcng9IjI5IiAvPjx0ZXh0IHg9IjIwMCIgeT0iMjUxIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOCIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiPuaJg+aJjeWwj+Wtpu+8jOa4u+eUq+e7h+eUqDwvdGV4dD48cmVjdCB4PSIzMjAiIHk9IjIwIiB3aWR0aD0iNjAiIGhlaWdodD0iMzYiIGZpbGw9IiNjYzAwMDAiIHJ4PSIxOCIgLz48dGV4dCB4PSIzNTAiIHk9IjQ0IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOCIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiPu+8jDE1PC90ZXh0Pjwvc3ZnPg==',
      '手抓饼': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9Imc4IiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojZmVlYmM3O3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6I2ViOWUzMDtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2ZmZmZjYyIgLz48Y2lyY2xlIGN4PSIyMDAiIGN5PSIxMzAiIHI9IjgwIiBmaWxsPSJ1cmwoI2c4KSIgb3BhY2l0eT0iMC45IiAvPjx0ZXh0IHg9IjIwMCIgeT0iMTI4IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI0NCIgZmlsbD0iIzhkNjU0NyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjcwMCI+5omL5o6l5bmwPC90ZXh0Pjx0ZXh0IHg9IjIwMCIgeT0iMTU4IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIyOCIgZmlsbD0iIzhkNjU0NyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCI+5aSW6aOO6YeM6L2g5Y2xPGo8L3RleHQ+PHJlY3QgeD0iODAiIHk9IjIxNSIgd2lkdGg9IjI0MCIgaGVpZ2h0PSI1OCIgZmlsbD0iI2ViOWUzMCIgcng9IjI5IiAvPjx0ZXh0IHg9IjIwMCIgeT0iMjUxIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOCIgZmlsbD0iIzhkNjU0NyIgdGV4dC1hbmNob3I9Im1pZGRsZSI+5aSW5qCR6YeM5Luv77yM6aaZ5rCR5YiG5rOVPC90ZXh0PjxyZWN0IHg9IjI5MCIgeT0iMjAiIHdpZHRoPSI5MCIgaGVpZ2h0PSIzNiIgZmlsbD0iI2ViOWUzMCIgcng9IjE4IiAvPjx0ZXh0IHg9IjMzNSIgeT0iNDQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmaWxsPSIjOGQ2NTQ3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIj7mlrDmnI/jgIHkuKrvvIjljJc8L3RleHQ+PC9zdmc+',
      '珍珠奶茶': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9Imc5IiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojOTQwMGQ0O3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6I2ZmMzQ5NTtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2ZmZjVmNSIgLz48Y2lyY2xlIGN4PSIyMDAiIGN5PSIxMzAiIHI9IjgwIiBmaWxsPSJ1cmwoI2cpKSIgb3BhY2l0eT0iMC44IiAvPjx0ZXh0IHg9IjIwMCIgeT0iMTI4IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI0NCIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI3MDAiPuecqOeKpeaJhjwvdGV4dD48dGV4dCB4PSIyMDAiIHk9IjE1OCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMjgiIGZpbGw9IndoaXRlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIj7luLjlhazlj7Dlj4vpnITlhZg8L3RleHQ+PHJlY3QgeD0iODAiIHk9IjIxNSIgd2lkdGg9IjI0MCIgaGVpZ2h0PSI1OCIgZmlsbD0iIzk0MDBkNCIgcng9IjI5IiAvPjx0ZXh0IHg9IjIwMCIgeT0iMjUxIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOCIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiPumjnOWAteaYt+Wtpu+8jFFlv+eUn+W4nua4vDwvdGV4dD48cmVjdCB4PSIyOTAiIHk9IjIwIiB3aWR0aD0iOTAiIGhlaWdodD0iMzYiIGZpbGw9IiM5NDAwZDQiIHJ4PSIxOCIgLz48dGV4dCB4PSIzMzUiIHk9IjQ0IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOCIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiPuWcs+aAj+OAgeS4qu+8iOWMlzwvdGV4dD48L3N2Zz4=',
      '紫菜蛋汤': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImcxMCIgeDE9IjAlIiB5MT0iMCUiIHgyPSIxMDAlIiB5Mj0iMTAwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3R5bGU9InN0b3AtY29sb3I6I2U2ZjdmYjtzdG9wLW9wYWNpdHk6MSIgLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM5YmQ1ZmY7c3RvcC1vcGFjaXR5OjEiIC8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjQwMCIgaGVpZ2h0PSIzMDAiIGZpbGw9IiNmNWY5ZmYiIC8+PGNpcmNsZSBjeD0iMjAwIiBjeT0iMTMwIiByPSI4MCIgZmlsbD0idXJsKCNnMTApIiBvcGFjaXR5PSIwLjgiIC8+PHRleHQgeD0iMjAwIiB5PSIxMjgiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjQ0IiBmaWxsPSIjMTk2NjQiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI3MDAiPuerh+i3j+aYt+axljwvdGV4dD48dGV4dCB4PSIyMDAiIHk9IjE1OCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMjgiIGZpbGw9IiMxOTY2NCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCI+5riF5rSx5paH5LqL5LiA5Zu9PC90ZXh0PjxyZWN0IHg9IjgwIiB5PSIyMTUiIHdpZHRoPSIyNDAiIGhlaWdodD0iNTgiIGZpbGw9IiMxOTY2NCIgcng9IjI5IiAvPjx0ZXh0IHg9IjIwMCIgeT0iMjUxIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOCIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiPuaYt+Wtpu+8jOa4u+WQj+S9n+Wcs+aAjDwvdGV4dD48cmVjdCB4PSIzMjAiIHk9IjIwIiB3aWR0aD0iNjAiIGhlaWdodD0iMzYiIGZpbGw9IiMxOTY2NCIgcng9IjE4IiAvPjx0ZXh0IHg9IjM1MCIgeT0iNDQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCI+77yMNDwvdGV4dD48L3N2Zz4=',
      '红烧肉套餐': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImcxMSIgeDE9IjAlIiB5MT0iMCUiIHgyPSIxMDAlIiB5Mj0iMTAwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3R5bGU9InN0b3AtY29sb3I6IzhmMDAwMDtzdG9wLW9wYWNpdHk6MSIgLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiNkYjVkNTA7c3RvcC1vcGFjaXR5OjEiIC8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjQwMCIgaGVpZ2h0PSIzMDAiIGZpbGw9IiNmZmU5ZTUiIC8+PGNpcmNsZSBjeD0iMjAwIiBjeT0iMTMwIiByPSI4MCIgZmlsbD0idXJsKCNnMTEpIiBvcGFjaXR5PSIwLjgiIC8+PHRleHQgeD0iMjAwIiB5PSIxMjAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjQ0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjcwMCI+57uI54mp5oiR5aWXPC90ZXh0Pjx0ZXh0IHg9IjIwMCIgeT0iMTU4IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIyOCIgZmlsbD0iI2ZmZmZjYyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCI+5LiA5aWX5a2XmiJDlj7DbxLzwvdGV4dD48cmVjdCB4PSI4MCIgeT0iMjE1IiB3aWR0aD0iMjQwIiBoZWlnaHQ9IjU4IiBmaWxsPSIjOGYwMDAwIiByeD0iMjkiIC8+PHRleHQgeD0iMjAwIiB5PSIyNTEiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+57uI54mp5oiRK+eUq+ijhCsn54S96IuCPC90ZXh0PjxyZWN0IHg9IjI5MCIgeT0iMjAiIHdpZHRoPSI5MCIgaGVpZ2h0PSIzNiIgZmlsbD0iIzhmMDAwMCIgcng9IjE4IiAvPjx0ZXh0IHg9IjMzNSIgeT0iNDQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCI+5paw5LuT44CBMjI8L3RleHQ+PC9zdmc+',
      '鱼香肉丝': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImcxMiIgeDE9IjAlIiB5MT0iMCUiIHgyPSIxMDAlIiB5Mj0iMTAwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3R5bGU9InN0b3AtY29sb3I6I2ZmNjYwMDtzdG9wLW9wYWNpdHk6MSIgLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiNlNjAxMjQ7c3RvcC1vcGFjaXR5OjEiIC8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjQwMCIgaGVpZ2h0PSIzMDAiIGZpbGw9IiNmZmY1ZTUiIC8+PGNpcmNsZSBjeD0iMjAwIiBjeT0iMTMwIiByPSI4MCIgZmlsbD0idXJsKCNnMTIpIiBvcGFjaXR5PSIwLjgiIC8+PHRleHQgeD0iMjAwIiB5PSIxMjAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjQ0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjcwMCI+6bG26aaZ5LiK5LidPC90ZXh0Pjx0ZXh0IHg9IjIwMCIgeT0iMTU4IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIyOCIgZmlsbD0iI2ZmZmZjYyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCI+5LiA5qyh5b6u5ouJ5LiN6a6APGwvdGV4dD48cmVjdCB4PSI4MCIgeT0iMjE1IiB3aWR0aD0iMjQwIiBoZWlnaHQ9IjU4IiBmaWxsPSIjZmY2NjAwIiByeD0iMjkiIC8+PHRleHQgeD0iMjAwIiB5PSIyNTEiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+6ZuG55SP5b6u5ouL77yM5LiL6aWt56We5pWZPC90ZXh0PjxyZWN0IHg9IjI5MCIgeT0iMjAiIHdpZHRoPSI5MCIgaGVpZ2h0PSIzNiIgZmlsbD0iI2ZmNjYwMCIgcng9IjE4IiAvPjx0ZXh0IHg9IjMzNSIgeT0iNDQiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCI+5paw5LuT44CBMTQ8L3RleHQ+PC9zdmc+'
    };

    const dishesResult = dbInstance.exec('SELECT COUNT(*) as count FROM dishes');
    if (dishesResult[0].values[0][0] === 0) {
      const dishes = [
        { name: '红烧排骨', description: '精选排骨，肉质鲜嫩', price: 18, original_price: 22, image: dishImages['红烧排骨'], category_id: 2, canteen_id: 1, window_id: 1, is_recommended: 1, is_hot: 1 },
        { name: '番茄炒蛋', description: '家常美味，酸甜可口', price: 8, original_price: null, image: dishImages['番茄炒蛋'], category_id: 2, canteen_id: 1, window_id: 1, is_recommended: 1, is_hot: 0 },
        { name: '宫保鸡丁', description: '经典川菜，麻辣鲜香', price: 12, original_price: 15, image: dishImages['宫保鸡丁'], category_id: 2, canteen_id: 1, window_id: 1, is_recommended: 0, is_hot: 1 },
        { name: '蛋炒饭', description: '粒粒分明，蛋香浓郁', price: 10, original_price: null, image: dishImages['蛋炒饭'], category_id: 1, canteen_id: 1, window_id: 1, is_recommended: 1, is_hot: 0 },
        { name: '兰州拉面', description: '手工拉制，汤鲜面劲', price: 12, original_price: 15, image: dishImages['兰州拉面'], category_id: 1, canteen_id: 1, window_id: 2, is_recommended: 1, is_hot: 1 },
        { name: '小笼包', description: '皮薄馅大，汤汁鲜美', price: 8, original_price: null, image: dishImages['小笼包'], category_id: 1, canteen_id: 1, window_id: 2, is_recommended: 0, is_hot: 1 },
        { name: '麻辣烫', description: '食材丰富，麻辣过瘾', price: 15, original_price: null, image: dishImages['麻辣烫'], category_id: 5, canteen_id: 2, window_id: 1, is_recommended: 1, is_hot: 1 },
        { name: '手抓饼', description: '外酥里嫩，香气四溢', price: 6, original_price: 8, image: dishImages['手抓饼'], category_id: 1, canteen_id: 2, window_id: 1, is_recommended: 0, is_hot: 1 },
        { name: '珍珠奶茶', description: '香浓奶茶，Q弹珍珠', price: 8, original_price: 10, image: dishImages['珍珠奶茶'], category_id: 4, canteen_id: 2, window_id: 2, is_recommended: 1, is_hot: 0 },
        { name: '紫菜蛋汤', description: '清淡鲜香，营养丰富', price: 4, original_price: null, image: dishImages['紫菜蛋汤'], category_id: 3, canteen_id: 1, window_id: 1, is_recommended: 0, is_hot: 0 },
        { name: '红烧肉套餐', description: '红烧肉+米饭+素菜', price: 22, original_price: 26, image: dishImages['红烧肉套餐'], category_id: 5, canteen_id: 1, window_id: 1, is_recommended: 1, is_hot: 1 },
        { name: '鱼香肉丝', description: '酸甜微辣，下饭神器', price: 14, original_price: 16, image: dishImages['鱼香肉丝'], category_id: 2, canteen_id: 1, window_id: 1, is_recommended: 0, is_hot: 1 },
      ];

      dishes.forEach(dish => {
        dbInstance.run(
          `INSERT INTO dishes (name, description, price, original_price, image, category_id, canteen_id, window_id, is_recommended, is_hot, status, stock, sales_count) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 999, 0)`,
          [dish.name, dish.description, dish.price, dish.original_price, dish.image, dish.category_id, dish.canteen_id, dish.window_id, dish.is_recommended, dish.is_hot]
        );
      });
    }
  }
}

function saveDatabase() {
  const data = dbInstance.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function getDb() {
  return dbInstance;
}

module.exports = {
  initDatabase,
  getDb,
  saveDatabase
};
