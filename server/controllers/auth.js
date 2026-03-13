const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'work-order-sys-secret-key-2026';

// 登录
async function login(req, res) {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({
      code: 400,
      message: '用户名和密码不能为空'
    });
  }

  try {
    // 查询用户
    const sql = 'SELECT * FROM sys_user WHERE username = ? AND status = 1';
    const users = await db.query(sql, [username]);

    if (!users || users.length === 0) {
      return res.status(401).json({
        code: 401,
        message: '用户名或密码错误'
      });
    }

    const user = users[0];

    // 验证密码
    const isValid = await bcrypt.compare(password, user.password);

    if (!isValid) {
      return res.status(401).json({
        code: 401,
        message: '用户名或密码错误'
      });
    }

    // 生成 token
    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      code: 200,
      message: '登录成功',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          realName: user.real_name,
          role: user.role,
          avatar: user.avatar
        }
      }
    });
  } catch (err) {
    console.error('登录失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 获取当前用户信息
async function getCurrentUser(req, res) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        code: 401,
        message: '未登录'
      });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET);

    const sql = 'SELECT id, username, real_name, role, avatar, phone, email FROM sys_user WHERE id = ?';
    const users = await db.query(sql, [decoded.id]);

    if (!users || users.length === 0) {
      return res.status(401).json({
        code: 401,
        message: '用户不存在'
      });
    }

    const user = users[0];
    res.json({
      code: 200,
      data: {
        id: user.id,
        username: user.username,
        realName: user.real_name,
        role: user.role,
        avatar: user.avatar,
        phone: user.phone,
        email: user.email
      }
    });
  } catch (err) {
    console.error('获取用户信息失败:', err);
    res.status(401).json({
      code: 401,
      message: '登录已过期'
    });
  }
}

// 获取用户列表（系统管理）
async function getUserList(req, res) {
  try {
    const { username, role, status } = req.query;
    let sql = 'SELECT * FROM sys_user WHERE 1=1';
    const params = [];

    if (username) {
      sql += ' AND username LIKE ?';
      params.push(`%${username}%`);
    }
    if (role) {
      sql += ' AND role = ?';
      params.push(role);
    }
    if (status !== undefined) {
      sql += ' AND status = ?';
      params.push(parseInt(status));
    }

    sql += ' ORDER BY created_at DESC';
    const users = await db.query(sql, params);

    res.json({
      code: 200,
      data: users
    });
  } catch (err) {
    console.error('获取用户列表失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 获取用户详情
async function getUserDetail(req, res) {
  try {
    const { id } = req.params;
    const sql = 'SELECT * FROM sys_user WHERE id = ?';
    const users = await db.query(sql, [id]);

    if (!users || users.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '用户不存在'
      });
    }

    const user = users[0];
    res.json({
      code: 200,
      data: {
        id: user.id,
        username: user.username,
        real_name: user.real_name,
        role: user.role,
        phone: user.phone,
        email: user.email,
        status: user.status,
        created_at: user.created_at
      }
    });
  } catch (err) {
    console.error('获取用户详情失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 创建用户
async function createUser(req, res) {
  try {
    const { username, password, real_name, role, phone, email, status } = req.body;

    // 验证必填项
    if (!username || !password || !real_name) {
      return res.status(400).json({
        code: 400,
        message: '用户名、密码和真实姓名为必填项'
      });
    }

    // 检查用户名是否已存在
    const existUsers = await db.query('SELECT id FROM sys_user WHERE username = ?', [username]);
    if (existUsers && existUsers.length > 0) {
      return res.status(400).json({
        code: 400,
        message: '用户名已存在'
      });
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10);

    const sql = `INSERT INTO sys_user (username, password, real_name, role, phone, email, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`;
    const result = await db.query(sql, [username, hashedPassword, real_name, role, phone || null, email || null, status || 1]);

    res.json({
      code: 200,
      message: '创建成功',
      data: {
        id: result.insertId
      }
    });
  } catch (err) {
    console.error('创建用户失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 更新用户
async function updateUser(req, res) {
  try {
    const { id } = req.params;
    const { real_name, role, phone, email, status } = req.body;

    // 检查用户是否存在
    const existUsers = await db.query('SELECT id FROM sys_user WHERE id = ?', [id]);
    if (!existUsers || existUsers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '用户不存在'
      });
    }

    const sql = `UPDATE sys_user SET real_name = ?, role = ?, phone = ?, email = ?, status = ?
                 WHERE id = ?`;
    await db.query(sql, [real_name, role, phone || null, email || null, status || 1, id]);

    res.json({
      code: 200,
      message: '更新成功'
    });
  } catch (err) {
    console.error('更新用户失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 更新用户密码
async function updateUserPassword(req, res) {
  try {
    const { id } = req.params;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({
        code: 400,
        message: '密码长度至少 6 位'
      });
    }

    // 检查用户是否存在
    const existUsers = await db.query('SELECT id FROM sys_user WHERE id = ?', [id]);
    if (!existUsers || existUsers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '用户不存在'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const sql = 'UPDATE sys_user SET password = ? WHERE id = ?';
    await db.query(sql, [hashedPassword, id]);

    res.json({
      code: 200,
      message: '密码修改成功'
    });
  } catch (err) {
    console.error('更新密码失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 删除用户
async function deleteUser(req, res) {
  try {
    const { id } = req.params;

    // 检查用户是否存在
    const existUsers = await db.query('SELECT id, username FROM sys_user WHERE id = ?', [id]);
    if (!existUsers || existUsers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '用户不存在'
      });
    }

    // 不允许删除 admin 账号
    if (existUsers[0].username === 'admin') {
      return res.status(400).json({
        code: 400,
        message: '不允许删除超级管理员账号'
      });
    }

    const sql = 'DELETE FROM sys_user WHERE id = ?';
    await db.query(sql, [id]);

    res.json({
      code: 200,
      message: '删除成功'
    });
  } catch (err) {
    console.error('删除用户失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

module.exports = {
  login,
  getCurrentUser,
  getUserList,
  getUserDetail,
  createUser,
  updateUser,
  updateUserPassword,
  deleteUser
};
