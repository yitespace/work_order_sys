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

// 工程师微信登录（小程序端）
async function engineerLogin(req, res) {
  const { phone, code, encryptedData, iv } = req.body;

  try {
    let phoneNumber = phone;

    // 如果传入了 code，说明是微信授权登录，需要获取手机号
    if (code) {
      // 开发环境：模拟获取手机号
      if (process.env.NODE_ENV === 'development' || !process.env.WECHAT_APP_SECRET) {
        console.log('开发环境：使用模拟手机号');
        phoneNumber = '13800138000';
      } else {
        // 生产环境：调用微信接口获取手机号
        // 1. 先用 code 换取 openid 和 session_key
        const wxUrl = `https://api.weixin.qq.com/sns/jscode2session?appid=${process.env.WECHAT_APPID}&secret=${process.env.WECHAT_APP_SECRET}&js_code=${code}&grant_type=authorization_code`;
        const wxResponse = await require('https').get(wxUrl).promise();
        const wxData = JSON.parse(wxResponse);

        if (wxData.errcode) {
          return res.status(400).json({
            code: 400,
            message: '微信登录失败：' + wxData.errmsg
          });
        }

        const { openid, session_key } = wxData;

        // 2. 解密 encryptedData 获取手机号
        const crypto = require('crypto');
        function aesDecrypt(data, key, iv) {
          const decodedData = Buffer.from(data, 'base64');
          const decodedKey = Buffer.from(key, 'base64');
          const decodedIv = Buffer.from(iv, 'base64');

          const decipher = crypto.createDecipheriv('aes-128-cbc', decodedKey, decodedIv);
          decipher.setAutoPadding(true);

          let decoded = decipher.update(decodedData, 'binary', 'utf8');
          decoded += decipher.final('utf8');

          return JSON.parse(decoded);
        }

        try {
          const decrypted = aesDecrypt(encryptedData, session_key, iv);
          phoneNumber = decrypted.phoneNumber;
        } catch (decryptErr) {
          console.error('解密失败:', decryptErr);
          return res.status(400).json({
            code: 400,
            message: '手机号解密失败'
          });
        }
      }
    }

    if (!phoneNumber) {
      return res.status(400).json({
        code: 400,
        message: '手机号不能为空'
      });
    }

    // 根据手机号查找或创建工程师
    let engineers = await db.query('SELECT * FROM engineer WHERE phone = ? AND status = 1', [phoneNumber]);

    if (!engineers || engineers.length === 0) {
      // 自动创建工程师账号
      const insertSql = 'INSERT INTO engineer (name, phone, wechat_openid, status, role_id) VALUES (?, ?, ?, 1, 1)';
      const name = phoneNumber.substring(7, 11); // 默认用手机号后 4 位作为名字
      const result = await db.query(insertSql, [name, phoneNumber, null]);

      engineers = await db.query('SELECT e.*, er.name as role_name FROM engineer e LEFT JOIN engineer_role er ON e.role_id = er.id WHERE e.id = ?', [result.insertId]);
    }

    const engineer = engineers[0];

    // 生成 token
    const token = jwt.sign(
      {
        id: engineer.id,
        phone: engineer.phone,
        type: 'engineer'
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      code: 200,
      message: '登录成功',
      data: {
        token,
        id: engineer.id,
        name: engineer.name,
        phone: engineer.phone,
        role_id: engineer.role_id,
        role_name: engineer.role_name,
        status: engineer.status
      }
    });
  } catch (err) {
    console.error('工程师登录失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 发送验证码（模拟）
async function sendCode(req, res) {
  const { phone } = req.body;

  if (!phone || phone.length !== 11) {
    return res.status(400).json({
      code: 400,
      message: '请输入正确的手机号'
    });
  }

  // 开发环境：固定验证码 123456
  // 生产环境需要对接短信平台
  res.json({
    code: 200,
    message: '验证码已发送',
    data: {
      code: '123456' // 开发环境固定验证码
    }
  });
}

module.exports = {
  login,
  getCurrentUser,
  getUserList,
  getUserDetail,
  createUser,
  updateUser,
  updateUserPassword,
  deleteUser,
  engineerLogin,
  sendCode
};
