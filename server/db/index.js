const mysql = require('mysql2/promise');
const config = require('./config');

let pool = null;

async function getPool() {
  if (!pool) {
    pool = mysql.createPool(config);
    // 测试连接
    try {
      const connection = await pool.getConnection();
      console.log('✅ 数据库连接成功');
      connection.release();
    } catch (err) {
      console.error('❌ 数据库连接失败:', err.message);
    }
  }
  return pool;
}

async function query(sql, params) {
  const pool = await getPool();
  const [rows] = await pool.execute(sql, params);
  return rows;
}

module.exports = {
  getPool,
  query
};
