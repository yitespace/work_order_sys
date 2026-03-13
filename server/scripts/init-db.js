const mysql = require('mysql2/promise');
require('dotenv').config();

async function initDatabase() {
  console.log('正在连接数据库...');

  // 先连接 MySQL 服务器（不指定数据库）
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root'
  });

  console.log('✅ 数据库连接成功');

  try {
    // 创建数据库
    console.log('创建数据库...');
    await connection.query('CREATE DATABASE IF NOT EXISTS work_order_sys DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
    console.log('✅ 数据库创建成功');

    // 切换到数据库
    await connection.query('USE work_order_sys');

    // 读取并执行初始化脚本
    const fs = require('fs');
    const path = require('path');
    const sqlPath = path.join(__dirname, '..', 'db', 'init.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    // 分割 SQL 语句并逐个执行
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--') && !s.startsWith('CREATE DATABASE') && !s.startsWith('USE'));

    console.log('开始创建表结构...');
    for (const stmt of statements) {
      if (stmt.trim()) {
        await connection.query(stmt);
      }
    }
    console.log('✅ 表结构创建成功');

    console.log('\n🎉 数据库初始化完成!');
    console.log('\n默认管理员账号:');
    console.log('  用户名：admin');
    console.log('  密码：admin123');

  } catch (err) {
    console.error('❌ 初始化失败:', err.message);
    throw err;
  } finally {
    await connection.end();
  }
}

initDatabase().catch(console.error);
