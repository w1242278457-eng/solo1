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

  const canteensResult = dbInstance.exec('SELECT COUNT(*) as count FROM canteens');
  if (canteensResult[0].values[0][0] === 0) {
    dbInstance.run(
      'INSERT INTO canteens (name, location, description, image, status) VALUES (?, ?, ?, ?, ?)',
      ['第一食堂', '教学楼东侧', '品种丰富，价格实惠', '/uploads/canteen1.jpg', 1]
    );
    dbInstance.run(
      'INSERT INTO canteens (name, location, description, image, status) VALUES (?, ?, ?, ?, ?)',
      ['第二食堂', '宿舍区南侧', '特色小吃，口味独特', '/uploads/canteen2.jpg', 1]
    );
    dbInstance.run(
      'INSERT INTO canteens (name, location, description, image, status) VALUES (?, ?, ?, ?, ?)',
      ['教师食堂', '行政楼西侧', '安静舒适，环境优雅', '/uploads/canteen3.jpg', 1]
    );

    const windowsResult = dbInstance.exec('SELECT COUNT(*) as count FROM windows');
    if (windowsResult[0].values[0][0] === 0) {
      dbInstance.run('INSERT INTO windows (canteen_id, name, description, sort_order) VALUES (?, ?, ?, ?)', [1, '中式快餐窗口', '各类中式快餐', 1]);
      dbInstance.run('INSERT INTO windows (canteen_id, name, description, sort_order) VALUES (?, ?, ?, ?)', [1, '面食窗口', '各类面条、包子', 2]);
      dbInstance.run('INSERT INTO windows (canteen_id, name, description, sort_order) VALUES (?, ?, ?, ?)', [2, '特色小吃窗口', '各地特色小吃', 1]);
      dbInstance.run('INSERT INTO windows (canteen_id, name, description, sort_order) VALUES (?, ?, ?, ?)', [2, '饮品甜点窗口', '奶茶、甜点', 2]);
    }

    const dishesResult = dbInstance.exec('SELECT COUNT(*) as count FROM dishes');
    if (dishesResult[0].values[0][0] === 0) {
      const dishes = [
        { name: '红烧排骨', description: '精选排骨，肉质鲜嫩', price: 18, original_price: 22, image: '/uploads/dish1.jpg', category_id: 2, canteen_id: 1, window_id: 1, is_recommended: 1, is_hot: 1 },
        { name: '番茄炒蛋', description: '家常美味，酸甜可口', price: 8, original_price: null, image: '/uploads/dish2.jpg', category_id: 2, canteen_id: 1, window_id: 1, is_recommended: 1, is_hot: 0 },
        { name: '宫保鸡丁', description: '经典川菜，麻辣鲜香', price: 12, original_price: 15, image: '/uploads/dish3.jpg', category_id: 2, canteen_id: 1, window_id: 1, is_recommended: 0, is_hot: 1 },
        { name: '蛋炒饭', description: '粒粒分明，蛋香浓郁', price: 10, original_price: null, image: '/uploads/dish4.jpg', category_id: 1, canteen_id: 1, window_id: 1, is_recommended: 1, is_hot: 0 },
        { name: '兰州拉面', description: '手工拉制，汤鲜面劲', price: 12, original_price: 15, image: '/uploads/dish5.jpg', category_id: 1, canteen_id: 1, window_id: 2, is_recommended: 1, is_hot: 1 },
        { name: '小笼包', description: '皮薄馅大，汤汁鲜美', price: 8, original_price: null, image: '/uploads/dish6.jpg', category_id: 1, canteen_id: 1, window_id: 2, is_recommended: 0, is_hot: 1 },
        { name: '麻辣烫', description: '食材丰富，麻辣过瘾', price: 15, original_price: null, image: '/uploads/dish7.jpg', category_id: 5, canteen_id: 2, window_id: 1, is_recommended: 1, is_hot: 1 },
        { name: '手抓饼', description: '外酥里嫩，香气四溢', price: 6, original_price: 8, image: '/uploads/dish8.jpg', category_id: 1, canteen_id: 2, window_id: 1, is_recommended: 0, is_hot: 1 },
        { name: '珍珠奶茶', description: '香浓奶茶，Q弹珍珠', price: 8, original_price: 10, image: '/uploads/dish9.jpg', category_id: 4, canteen_id: 2, window_id: 2, is_recommended: 1, is_hot: 0 },
        { name: '紫菜蛋汤', description: '清淡鲜香，营养丰富', price: 4, original_price: null, image: '/uploads/dish10.jpg', category_id: 3, canteen_id: 1, window_id: 1, is_recommended: 0, is_hot: 0 },
        { name: '红烧肉套餐', description: '红烧肉+米饭+素菜', price: 22, original_price: 26, image: '/uploads/dish11.jpg', category_id: 5, canteen_id: 1, window_id: 1, is_recommended: 1, is_hot: 1 },
        { name: '鱼香肉丝', description: '酸甜微辣，下饭神器', price: 14, original_price: 16, image: '/uploads/dish12.jpg', category_id: 2, canteen_id: 1, window_id: 1, is_recommended: 0, is_hot: 1 },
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
