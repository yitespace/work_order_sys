const db = require('../db');

// 菜单配置
const defaultMenus = [
  { id: 'dashboard', name: '工作台', icon: 'Monitor', path: '/dashboard' },
  { id: 'orders', name: '工单管理', icon: 'Document', path: '/orders' },
  { id: 'engineers', name: '工程师管理', icon: 'User', path: '/engineers' },
  { id: 'schedule', name: '排班管理', icon: 'Calendar', path: '/schedule' },
  { id: 'system', name: '系统管理', icon: 'Setting', path: '/system' },
  { id: 'stats', name: '统计分析', icon: 'DataAnalysis', path: '/stats' }
];

// 获取角色列表
async function getRoleList(req, res) {
  try {
    const sql = `SELECT * FROM sys_role WHERE status = 1 ORDER BY created_at DESC`;
    const roles = await db.query(sql);

    // 解析 JSON 菜单
    const roleList = roles.map(r => ({
      ...r,
      menus: typeof r.menus === 'string' ? JSON.parse(r.menus) : r.menus
    }));

    res.json({
      code: 200,
      data: roleList
    });
  } catch (err) {
    console.error('获取角色列表失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 获取所有菜单
async function getMenuList(req, res) {
  try {
    res.json({
      code: 200,
      data: defaultMenus
    });
  } catch (err) {
    console.error('获取菜单列表失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 获取角色详情（包含权限）
async function getRoleDetail(req, res) {
  try {
    const { id } = req.params;

    // 这里简化处理，实际需要单独的 role 表和 role_menu 关联表
    const roleInfo = {
      id: id,
      name: id === 'admin' ? '超级管理员' : '普通操作员',
      code: id,
      description: id === 'admin' ? '拥有系统全部权限' : '基础操作权限',
      menus: id === 'admin' ? defaultMenus.map(m => m.id) : ['dashboard', 'orders']
    };

    res.json({
      code: 200,
      data: roleInfo
    });
  } catch (err) {
    console.error('获取角色详情失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 保存角色权限
async function saveRoleMenus(req, res) {
  try {
    const { id, menus } = req.body;

    if (!id || !menus) {
      return res.status(400).json({
        code: 400,
        message: '参数错误'
      });
    }

    // 不允许修改 admin 角色的权限
    if (id === 'admin') {
      return res.status(400).json({
        code: 400,
        message: '超级管理员权限不可修改'
      });
    }

    // 这里简化处理，实际需要保存到 role_menu 表
    console.log(`保存角色 ${id} 的菜单权限:`, menus);

    res.json({
      code: 200,
      message: '保存成功'
    });
  } catch (err) {
    console.error('保存角色权限失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 创建角色
async function createRole(req, res) {
  try {
    const { name, code, description, menus } = req.body;

    if (!name || !code) {
      return res.status(400).json({
        code: 400,
        message: '角色名称和编码为必填项'
      });
    }

    // 检查编码是否已存在
    const existRoles = await db.query('SELECT id FROM sys_role WHERE code = ?', [code]);
    if (existRoles && existRoles.length > 0) {
      return res.status(400).json({
        code: 400,
        message: '角色编码已存在'
      });
    }

    const menusJson = JSON.stringify(menus || []);
    const sql = `INSERT INTO sys_role (name, code, description, menus, status)
                 VALUES (?, ?, ?, ?, 1)`;
    const result = await db.query(sql, [name, code, description || '', menusJson]);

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

// 更新角色
async function updateRole(req, res) {
  try {
    const { id } = req.params;
    const { name, description, menus } = req.body;

    if (id === 'admin' || id === '1') {
      return res.status(400).json({
        code: 400,
        message: '超级管理员角色不可修改'
      });
    }

    // 检查角色是否存在
    const existRoles = await db.query('SELECT id FROM sys_role WHERE id = ?', [id]);
    if (!existRoles || existRoles.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '角色不存在'
      });
    }

    const menusJson = JSON.stringify(menus || []);
    const sql = `UPDATE sys_role SET name = ?, description = ?, menus = ? WHERE id = ?`;
    await db.query(sql, [name, description || '', menusJson, id]);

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

// 删除角色
async function deleteRole(req, res) {
  try {
    const { id } = req.params;

    if (id === 'admin' || id === '1') {
      return res.status(400).json({
        code: 400,
        message: '不允许删除超级管理员角色'
      });
    }

    // 检查角色是否存在
    const existRoles = await db.query('SELECT id FROM sys_role WHERE id = ?', [id]);
    if (!existRoles || existRoles.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '角色不存在'
      });
    }

    // 检查是否有用户使用该角色
    const users = await db.query('SELECT id FROM sys_user WHERE role = (SELECT code FROM sys_role WHERE id = ?)', [id]);
    if (users && users.length > 0) {
      return res.status(400).json({
        code: 400,
        message: '该角色下有用户，无法删除'
      });
    }

    const sql = 'DELETE FROM sys_role WHERE id = ?';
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
  getRoleList,
  getMenuList,
  getRoleDetail,
  saveRoleMenus,
  createRole,
  updateRole,
  deleteRole
};
