const db = require('../db');

// 获取客户列表
async function getCustomerList(req, res) {
  try {
    const { name, status, page = 1, pageSize = 10 } = req.query;
    let sql = 'SELECT * FROM customer WHERE 1=1';
    const params = [];

    if (name) {
      sql += ' AND name LIKE ?';
      params.push(`%${name}%`);
    }
    if (status !== undefined) {
      sql += ' AND status = ?';
      params.push(parseInt(status));
    }

    sql += ' ORDER BY created_at DESC';

    // 分页
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    sql += ` LIMIT ${parseInt(pageSize)} OFFSET ${offset}`;

    const customers = await db.query(sql, params);

    // 获取总数
    let countSql = 'SELECT COUNT(*) as total FROM customer WHERE 1=1';
    const countParams = [];
    if (name) {
      countSql += ' AND name LIKE ?';
      countParams.push(`%${name}%`);
    }
    if (status !== undefined) {
      countSql += ' AND status = ?';
      countParams.push(parseInt(status));
    }
    const countResult = await db.query(countSql, countParams);
    const total = countResult[0].total;

    res.json({
      code: 200,
      data: {
        list: customers,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (err) {
    console.error('获取客户列表失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 获取所有客户（下拉框用）
async function getAllCustomers(req, res) {
  try {
    const sql = 'SELECT id, name, contact_name, contact_phone, address FROM customer WHERE status = 1 ORDER BY name';
    const customers = await db.query(sql);

    res.json({
      code: 200,
      data: customers
    });
  } catch (err) {
    console.error('获取客户列表失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 获取客户详情
async function getCustomerDetail(req, res) {
  try {
    const { id } = req.params;
    const sql = 'SELECT * FROM customer WHERE id = ?';
    const customers = await db.query(sql, [id]);

    if (!customers || customers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '客户不存在'
      });
    }

    res.json({
      code: 200,
      data: customers[0]
    });
  } catch (err) {
    console.error('获取客户详情失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 创建客户
async function createCustomer(req, res) {
  try {
    const { name, contact_name, contact_phone, address, status, remark } = req.body;

    if (!name) {
      return res.status(400).json({
        code: 400,
        message: '客户名称不能为空'
      });
    }

    const sql = `INSERT INTO customer (name, contact_name, contact_phone, address, status, remark)
                 VALUES (?, ?, ?, ?, ?, ?)`;
    const result = await db.query(sql, [
      name,
      contact_name || null,
      contact_phone || null,
      address || null,
      status !== undefined ? status : 1,
      remark || null
    ]);

    res.json({
      code: 200,
      message: '创建成功',
      data: {
        id: result.insertId
      }
    });
  } catch (err) {
    console.error('创建客户失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 更新客户
async function updateCustomer(req, res) {
  try {
    const { id } = req.params;
    const { name, contact_name, contact_phone, address, status, remark } = req.body;

    // 检查客户是否存在
    const exist = await db.query('SELECT id FROM customer WHERE id = ?', [id]);
    if (!exist || exist.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '客户不存在'
      });
    }

    const sql = `UPDATE customer SET name = ?, contact_name = ?, contact_phone = ?, address = ?, status = ?, remark = ?
                 WHERE id = ?`;
    await db.query(sql, [
      name,
      contact_name || null,
      contact_phone || null,
      address || null,
      status !== undefined ? status : 1,
      remark || null,
      id
    ]);

    res.json({
      code: 200,
      message: '更新成功'
    });
  } catch (err) {
    console.error('更新客户失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 删除客户
async function deleteCustomer(req, res) {
  try {
    const { id } = req.params;

    // 检查客户是否存在
    const exist = await db.query('SELECT id FROM customer WHERE id = ?', [id]);
    if (!exist || exist.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '客户不存在'
      });
    }

    // 检查该客户是否有关联工单
    const orders = await db.query('SELECT id FROM work_order WHERE customer_id = ? LIMIT 1', [id]);
    if (orders && orders.length > 0) {
      return res.status(400).json({
        code: 400,
        message: '该客户下有关联工单，无法删除'
      });
    }

    const sql = 'DELETE FROM customer WHERE id = ?';
    await db.query(sql, [id]);

    res.json({
      code: 200,
      message: '删除成功'
    });
  } catch (err) {
    console.error('删除客户失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

module.exports = {
  getCustomerList,
  getAllCustomers,
  getCustomerDetail,
  createCustomer,
  updateCustomer,
  deleteCustomer
};
