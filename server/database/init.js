const { initDatabase } = require('./db');

async function initDb() {
  try {
    await initDatabase();
    console.log('数据库初始化完成');
  } catch (error) {
    console.error('数据库初始化失败:', error);
  }
}

module.exports = initDb;
