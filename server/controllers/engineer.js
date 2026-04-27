const db = require('../db');
const bcrypt = require('bcryptjs');

// 获取工程师列表
async function getEngineerList(req, res) {
  try {
    const { name, phone, status, page = 1, limit = 10 } = req.query;
    let sql = `SELECT e.*, er.name as role_name, er.code as role_code
               FROM engineer e
               LEFT JOIN engineer_role er ON e.role_id = er.id
               WHERE 1=1`;
    const params = [];

    if (name) {
      sql += ' AND e.name LIKE ?';
      params.push(`%${name}%`);
    }
    if (phone) {
      sql += ' AND e.phone LIKE ?';
      params.push(`%${phone}%`);
    }
    if (status !== undefined) {
      sql += ' AND e.status = ?';
      params.push(parseInt(status));
    }

    // 先获取总数
    const countSql = sql.replace('SELECT e.*, u.role', 'SELECT COUNT(*) as total');
    const countResult = await db.query(countSql, params);
    const total = countResult[0]?.total || 0;

    // 再获取数据（LIMIT/OFFSET 不支持参数化，直接拼接）
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 10;
    const offset = (pageNum - 1) * limitNum;

    sql += ` ORDER BY e.created_at DESC LIMIT ${limitNum} OFFSET ${offset}`;

    const engineers = await db.query(sql, params);

    res.json({
      code: 200,
      data: {
        list: engineers,
        total,
        page: pageNum,
        limit: limitNum
      }
    });
  } catch (err) {
    console.error('获取工程师列表失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 获取工程师详情
async function getEngineerDetail(req, res) {
  try {
    const { id } = req.params;
    const sql = 'SELECT * FROM engineer WHERE id = ?';
    const engineers = await db.query(sql, [id]);

    if (!engineers || engineers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '工程师不存在'
      });
    }

    res.json({
      code: 200,
      data: engineers[0]
    });
  } catch (err) {
    console.error('获取工程师详情失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 创建工程师
async function createEngineer(req, res) {
  try {
    const { name, username, password, phone, wechat_openid, status, skill_tags, role_id } = req.body;

    if (!name || !phone) {
      return res.status(400).json({
        code: 400,
        message: '姓名和手机号为必填项'
      });
    }

    // 检查手机号是否已存在
    const existEngineers = await db.query('SELECT id FROM engineer WHERE phone = ?', [phone]);
    if (existEngineers && existEngineers.length > 0) {
      return res.status(400).json({
        code: 400,
        message: '手机号已存在'
      });
    }

    // 检查用户名是否已存在（如果提供了用户名）
    if (username) {
      const existUsers = await db.query('SELECT id FROM engineer WHERE username = ?', [username]);
      if (existUsers && existUsers.length > 0) {
        return res.status(400).json({
          code: 400,
          message: '用户名已存在'
        });
      }
    }

    // 加密密码（如果提供了密码）
    let hashedPassword = null;
    if (password) {
      if (password.length < 6) {
        return res.status(400).json({
          code: 400,
          message: '密码长度至少 6 位'
        });
      }
      hashedPassword = await bcrypt.hash(password, 10);
    }

    const sql = `INSERT INTO engineer (name, username, password, phone, wechat_openid, status, skill_tags, role_id)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
    const result = await db.query(sql, [
      name,
      username || null,
      hashedPassword,
      phone,
      wechat_openid || null,
      status !== undefined ? status : 1,
      skill_tags || '',
      role_id || null
    ]);

    res.json({
      code: 200,
      message: '创建成功',
      data: {
        id: result.insertId
      }
    });
  } catch (err) {
    console.error('创建工程师失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 更新工程师
async function updateEngineer(req, res) {
  try {
    const { id } = req.params;
    const { name, username, password, phone, wechat_openid, status, skill_tags, role_id } = req.body;

    // 检查工程师是否存在
    const existEngineers = await db.query('SELECT id FROM engineer WHERE id = ?', [id]);
    if (!existEngineers || existEngineers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '工程师不存在'
      });
    }

    // 检查用户名是否已存在（如果提供了用户名且不是当前工程师的）
    if (username) {
      const existUsers = await db.query('SELECT id FROM engineer WHERE username = ? AND id != ?', [username, id]);
      if (existUsers && existUsers.length > 0) {
        return res.status(400).json({
          code: 400,
          message: '用户名已存在'
        });
      }
    }

    // 构建更新 SQL（动态处理 password）
    let sql = `UPDATE engineer SET name = ?, username = ?, phone = ?, wechat_openid = ?, status = ?, skill_tags = ?, role_id = ? WHERE id = ?`;
    const params = [name, username || null, phone, wechat_openid || null, status || 1, skill_tags || '', role_id || null, id];

    // 如果提供了新密码，更新密码
    if (password && password.length > 0) {
      if (password.length < 6) {
        return res.status(400).json({
          code: 400,
          message: '密码长度至少 6 位'
        });
      }
      const hashedPassword = await bcrypt.hash(password, 10);
      sql = `UPDATE engineer SET name = ?, username = ?, password = ?, phone = ?, wechat_openid = ?, status = ?, skill_tags = ?, role_id = ? WHERE id = ?`;
      params.splice(2, 0, hashedPassword); // 在 username 之后插入 password
    }

    await db.query(sql, params);

    res.json({
      code: 200,
      message: '更新成功'
    });
  } catch (err) {
    console.error('更新工程师失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 删除工程师
async function deleteEngineer(req, res) {
  try {
    const { id } = req.params;

    // 检查工程师是否存在
    const existEngineers = await db.query('SELECT id FROM engineer WHERE id = ?', [id]);
    if (!existEngineers || existEngineers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '工程师不存在'
      });
    }

    const sql = 'DELETE FROM engineer WHERE id = ?';
    await db.query(sql, [id]);

    res.json({
      code: 200,
      message: '删除成功'
    });
  } catch (err) {
    console.error('删除工程师失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 获取工程师角色列表（用于工程师新建/编辑时选择）
async function getEngineerRoles(req, res) {
  try {
    const sql = `SELECT id, name, code, description, level FROM engineer_role WHERE status = 1`;
    const roles = await db.query(sql);

    res.json({
      code: 200,
      data: roles
    });
  } catch (err) {
    console.error('获取角色列表失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 创建工程师角色
async function createEngineerRole(req, res) {
  try {
    const { name, code, description, level } = req.body;

    if (!name || !code) {
      return res.status(400).json({
        code: 400,
        message: '角色名称和编码为必填项'
      });
    }

    // 检查编码是否已存在
    const existRoles = await db.query('SELECT id FROM engineer_role WHERE code = ?', [code]);
    if (existRoles && existRoles.length > 0) {
      return res.status(400).json({
        code: 400,
        message: '角色编码已存在'
      });
    }

    const sql = `INSERT INTO engineer_role (name, code, description, level, status)
                 VALUES (?, ?, ?, ?, 1)`;
    const result = await db.query(sql, [name, code, description || '', level || 1]);

    res.json({
      code: 200,
      message: '创建成功',
      data: { id: result.insertId }
    });
  } catch (err) {
    console.error('创建角色失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 更新工程师角色
async function updateEngineerRole(req, res) {
  try {
    const { id } = req.params;
    const { name, description, level, status } = req.body;

    // 检查角色是否存在
    const existRoles = await db.query('SELECT id FROM engineer_role WHERE id = ?', [id]);
    if (!existRoles || existRoles.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '角色不存在'
      });
    }

    const sql = `UPDATE engineer_role SET name = ?, description = ?, level = ?, status = ? WHERE id = ?`;
    await db.query(sql, [name, description || '', level || 1, status !== undefined ? status : 1, id]);

    res.json({
      code: 200,
      message: '更新成功'
    });
  } catch (err) {
    console.error('更新角色失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 删除工程师角色
async function deleteEngineerRole(req, res) {
  try {
    const { id } = req.params;

    // 检查角色是否存在
    const existRoles = await db.query('SELECT id FROM engineer_role WHERE id = ?', [id]);
    if (!existRoles || existRoles.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '角色不存在'
      });
    }

    // 检查是否有工程师使用该角色
    const engineers = await db.query('SELECT id FROM engineer WHERE role_id = ?', [id]);
    if (engineers && engineers.length > 0) {
      return res.status(400).json({
        code: 400,
        message: '该角色下有工程师，无法删除'
      });
    }

    const sql = 'DELETE FROM engineer_role WHERE id = ?';
    await db.query(sql, [id]);

    res.json({
      code: 200,
      message: '删除成功'
    });
  } catch (err) {
    console.error('删除角色失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

module.exports = {
  getEngineerList,
  getEngineerDetail,
  createEngineer,
  updateEngineer,
  deleteEngineer,
  getEngineerRoles,
  createEngineerRole,
  updateEngineerRole,
  deleteEngineerRole
};
