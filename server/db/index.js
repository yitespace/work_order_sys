const mysql = require('mysql2/promise');
const config = require('./config');

let pool = null;
let isConnecting = false;

async function getPool() {
  if (!pool) {
    if (isConnecting) {
      // 等待连接完成
      await new Promise(resolve => setTimeout(resolve, 1000));
      return getPool();
    }
    isConnecting = true;
    try {
      console.log('📡 正在创建数据库连接池...');
      pool = mysql.createPool(config);
      // 测试连接
      try {
        const connection = await pool.getConnection();
        console.log('✅ 数据库连接成功');
        connection.release();
      } catch (err) {
        console.error('❌ 数据库连接失败:', err.message);
        pool = null;
        throw err;
      }
    } finally {
      isConnecting = false;
    }
  }
  return pool;
}

async function query(sql, params, retry = true) {
  try {
    const currentPool = await getPool();
    console.log('🔍 执行 SQL:', sql.substring(0, 50) + '...');
    const [rows] = await currentPool.execute(sql, params);
    return rows;
  } catch (err) {
    console.error('❌ SQL 执行失败:', err.message);
    // 如果是连接错误，尝试重连一次
    if (retry && (err.code === 'ECONNRESET' || err.code === 'ECONNREFUSED' || err.code === 'PROTOCOL_CONNECTION_LOST' || err.code === 'ETIMEDOUT')) {
      console.log('⚠️ 连接异常，尝试重新连接...');
      if (pool) {
        try {
          await pool.end();
        } catch (e) {}
        pool = null;
      }
      // 等待一小段时间再重试
      await new Promise(resolve => setTimeout(resolve, 1000));
      return query(sql, params, false);
    }
    throw err;
  }
}

module.exports = {
  getPool,
  query
};
