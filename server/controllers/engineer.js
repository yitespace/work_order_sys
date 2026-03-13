const db = require('../db');

// 获取工程师列表
async function getEngineerList(req, res) {
  try {
    const { name, phone, status, page = 1, limit = 10 } = req.query;
    let sql = `SELECT e.*, u.role
               FROM engineer e
               LEFT JOIN sys_user u ON e.user_id = u.id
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
    const { name, phone, wechat_openid, status, skill_tags, role } = req.body;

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

    // 创建 sys_user 记录
    const bcrypt = require('bcryptjs');
    const defaultPassword = await bcrypt.hash('123456', 10);
    const userResult = await db.query(
      'INSERT INTO sys_user (username, password, real_name, role, status) VALUES (?, ?, ?, ?, 1)',
      [phone, defaultPassword, name, role || 'operator']
    );

    const sql = `INSERT INTO engineer (name, phone, wechat_openid, status, skill_tags, user_id)
                 VALUES (?, ?, ?, ?, ?, ?)`;
    const result = await db.query(sql, [
      name,
      phone,
      wechat_openid || null,
      status !== undefined ? status : 1,
      skill_tags || '',
      userResult.insertId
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
    const { name, phone, wechat_openid, status, skill_tags, role } = req.body;

    // 检查工程师是否存在
    const existEngineers = await db.query('SELECT id FROM engineer WHERE id = ?', [id]);
    if (!existEngineers || existEngineers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '工程师不存在'
      });
    }

    const engineer = existEngineers[0];

    // 如果角色发生变化，更新 sys_user 表
    if (role && engineer.user_id) {
      await db.query('UPDATE sys_user SET role = ? WHERE id = ?', [role, engineer.user_id]);
    }

    const sql = `UPDATE engineer SET name = ?, phone = ?, wechat_openid = ?,
                 status = ?, skill_tags = ? WHERE id = ?`;
    await db.query(sql, [name, phone, wechat_openid || null, status || 1, skill_tags || '', id]);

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

// 获取工程师角色列表
async function getEngineerRoles(req, res) {
  try {
    const sql = `SELECT DISTINCT role as id, role as name FROM sys_user`;
    const roles = await db.query(sql);

    const roleList = roles.map(r => ({
      id: r.id,
      name: r.id === 'admin' ? '超级管理员' : '普通操作员',
      code: r.id
    }));

    res.json({
      code: 200,
      data: roleList
    });
  } catch (err) {
    console.error('获取工程师角色列表失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 分配角色给工程师
async function assignRoleToEngineer(req, res) {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!role) {
      return res.status(400).json({
        code: 400,
        message: '角色不能为空'
      });
    }

    // 检查工程师是否存在
    const existEngineers = await db.query('SELECT id FROM engineer WHERE id = ?', [id]);
    if (!existEngineers || existEngineers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '工程师不存在'
      });
    }

    // 如果已有 user_id，更新 sys_user 表的角色
    const engineer = existEngineers[0];
    if (engineer.user_id) {
      await db.query('UPDATE sys_user SET role = ? WHERE id = ?', [role, engineer.user_id]);
    } else {
      // 如果没有关联用户，创建一个新的用户
      const bcrypt = require('bcryptjs');
      const defaultPassword = await bcrypt.hash('123456', 10);
      const userResult = await db.query(
        'INSERT INTO sys_user (username, password, real_name, role, status) VALUES (?, ?, ?, ?, 1)',
        [`engineer_${id}`, defaultPassword, engineer.name, role]
      );
      await db.query('UPDATE engineer SET user_id = ? WHERE id = ?', [userResult.insertId, id]);
    }

    res.json({
      code: 200,
      message: '角色分配成功'
    });
  } catch (err) {
    console.error('分配角色失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 获取工程师权限
async function getEngineerPermissions(req, res) {
  try {
    const { id } = req.params;

    const sql = `SELECT e.*, u.role
                 FROM engineer e
                 LEFT JOIN sys_user u ON e.user_id = u.id
                 WHERE e.id = ?`;
    const engineers = await db.query(sql, [id]);

    if (!engineers || engineers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '工程师不存在'
      });
    }

    const engineer = engineers[0];
    res.json({
      code: 200,
      data: {
        id: engineer.id,
        name: engineer.name,
        role: engineer.role || 'operator',
        skill_tags: engineer.skill_tags,
        status: engineer.status
      }
    });
  } catch (err) {
    console.error('获取工程师权限失败:', err);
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
  assignRoleToEngineer,
  getEngineerPermissions
};
