const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'work-order-sys-secret-key-2026';

// 登录
async function login(req, res) {
  const { username, password } = req.body;

  console.log('=== 登录请求 ===');
  console.log('用户名:', username);
  console.log('密码:', password);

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

    console.log('查询结果:', users ? users.length : 0);
    if (users && users.length > 0) {
      console.log('用户密码哈希:', users[0].password);
    }

    if (!users || users.length === 0) {
      console.log('用户不存在或已禁用');
      return res.status(401).json({
        code: 401,
        message: '用户名或密码错误'
      });
    }

    const user = users[0];

    // 验证密码
    const isValid = await bcrypt.compare(password, user.password);
    console.log('密码验证结果:', isValid);

    if (!isValid) {
      console.log('密码验证失败');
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
      { expiresIn: '8h' }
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

// 小程序统一登录（自动识别管理员/工程师）
async function miniProgramLogin(req, res) {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({
      code: 400,
      message: '用户名和密码不能为空'
    });
  }

  try {
    // 先查询 sys_user（管理员）
    const adminQuery = 'SELECT * FROM sys_user WHERE username = ? AND status = 1';
    const admins = await db.query(adminQuery, [username]);

    if (admins && admins.length > 0) {
      const admin = admins[0];
      const isValid = await bcrypt.compare(password, admin.password);
      if (isValid) {
        // 管理员登录成功
        const token = jwt.sign(
          {
            id: admin.id,
            username: admin.username,
            role: admin.role,
            type: 'admin'
          },
          JWT_SECRET,
          { expiresIn: '8h' }
        );

        return res.json({
          code: 200,
          message: '登录成功',
          data: {
            token,
            type: 'admin',
            id: admin.id,
            username: admin.username,
            realName: admin.real_name,
            role: admin.role,
            avatar: admin.avatar,
            phone: admin.phone,
            email: admin.email
          }
        });
      }
    }

    // 没找到管理员，查询 engineer（工程师）
    const engineerQuery = 'SELECT * FROM engineer WHERE username = ? AND status = 1';
    const engineers = await db.query(engineerQuery, [username]);

    if (engineers && engineers.length > 0) {
      const engineer = engineers[0];
      if (!engineer.password) {
        return res.status(401).json({
          code: 401,
          message: '该账号未设置密码，请联系管理员'
        });
      }
      const isValid = await bcrypt.compare(password, engineer.password);
      if (isValid) {
        // 工程师登录成功
        const token = jwt.sign(
          {
            id: engineer.id,
            name: engineer.name,
            type: 'engineer'
          },
          JWT_SECRET,
          { expiresIn: '8h' }
        );

        return res.json({
          code: 200,
          message: '登录成功',
          data: {
            token,
            type: 'engineer',
            id: engineer.id,
            name: engineer.name,
            phone: engineer.phone,
            role_id: engineer.role_id,
            role_name: engineer.role_name,
            avatar: engineer.avatar,
            skill_tags: engineer.skill_tags,
            status: engineer.status
          }
        });
      }
    }

    // 都没找到或者密码不对
    return res.status(401).json({
      code: 401,
      message: '用户名或密码错误'
    });
  } catch (err) {
    console.error('小程序登录失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 工程师微信登录（兼容保留旧接口）
async function engineerLogin(req, res) {
  const { phone, code, encryptedData, iv, username, password } = req.body;

  // 用户名密码登录
  if (username && password) {
    try {
      // 根据用户名查找工程师
      let engineers = await db.query('SELECT * FROM engineer WHERE username = ? AND status = 1', [username]);

      if (!engineers || engineers.length === 0) {
        return res.status(401).json({
          code: 401,
          message: '用户名或密码错误'
        });
      }

      const engineer = engineers[0];

      // 验证密码
      if (!engineer.password) {
        return res.status(401).json({
          code: 401,
          message: '该账号未设置密码，请联系管理员'
        });
      }

      const isValid = await bcrypt.compare(password, engineer.password);
      if (!isValid) {
        return res.status(401).json({
          code: 401,
          message: '用户名或密码错误'
        });
      }

      // 生成 token
      const token = jwt.sign(
        {
          id: engineer.id,
          phone: engineer.phone,
          type: 'engineer'
        },
        JWT_SECRET,
        { expiresIn: '8h' }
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
      console.error('工程师用户名密码登录失败:', err);
      res.status(500).json({
        code: 500,
        message: '服务器错误'
      });
    }
    return;
  }

  // 微信授权登录（保留原有逻辑）
  try {
    // 如果传入了 code，说明是微信授权登录，需要获取手机号
    if (code) {
      // 开发环境：模拟获取手机号
      if (process.env.NODE_ENV === 'development' || !process.env.WECHAT_APP_SECRET) {
        console.log('开发环境：使用模拟手机号');
        phoneNumber = '13800138000';
      } else {
        // 生产环境：调用微信接口获取手机号
        // 1. 先用 code 换取 openid 和 session_key
        const axios = require('axios');
        const wxUrl = `https://api.weixin.qq.com/sns/jscode2session?appid=${process.env.WECHAT_APPID}&secret=${process.env.WECHAT_APP_SECRET}&js_code=${code}&grant_type=authorization_code`;

        let wxResponse;
        try {
          wxResponse = await axios.get(wxUrl, { timeout: 10000 });
        } catch (httpErr) {
          console.error('微信接口请求失败:', httpErr);
          return res.status(400).json({
            code: 400,
            message: '微信接口请求失败：' + httpErr.message
          });
        }

        const wxData = wxResponse.data;

        if (wxData.errcode) {
          return res.status(400).json({
            code: 400,
            message: '微信登录失败：' + wxData.errmsg
          });
        }

        const { openid, session_key } = wxData;
        wxOpenid = openid;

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
          console.log('解密手机号成功:', phoneNumber);
        } catch (decryptErr) {
          console.error('解密失败:', decryptErr);
          return res.status(400).json({
            code: 400,
            message: '手机号解密失败，请确保使用最新的微信基础库'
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
      const name = phoneNumber.substring(3, 7); // 默认用手机号中间 4 位作为名字
      const result = await db.query(insertSql, [name, phoneNumber, wxOpenid]);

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
      { expiresIn: '8h' }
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
  miniProgramLogin,
  engineerLogin,
  sendCode
};
