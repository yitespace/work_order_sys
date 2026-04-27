const db = require('../db');

// 生成工单编号
function generateOrderNo() {
  const date = new Date();
  const prefix = 'WO' + date.getFullYear() +
    String(date.getMonth() + 1).padStart(2, '0') +
    String(date.getDate()).padStart(2, '0');
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${random}`;
}

// 获取工单列表
async function getOrderList(req, res) {
  try {
    const { title, customerName, status, priority, engineer_id, page = 1, limit = 10 } = req.query;
    let sql = `SELECT w.*, e.name as engineer_name, er.name as role_name, c.name as customer_name
               FROM work_order w
               LEFT JOIN engineer e ON w.engineer_id = e.id
               LEFT JOIN engineer_role er ON e.role_id = er.id
               LEFT JOIN customer c ON w.customer_id = c.id
               WHERE 1=1`;
    const params = [];

    if (title) {
      sql += ' AND w.title LIKE ?';
      params.push(`%${title}%`);
    }
    if (customerName) {
      sql += ' AND c.name LIKE ?';
      params.push(`%${customerName}%`);
    }
    if (status) {
      sql += ' AND w.status = ?';
      params.push(status);
    }
    if (priority) {
      sql += ' AND w.priority = ?';
      params.push(priority);
    }
    if (engineer_id) {
      sql += ' AND w.engineer_id = ?';
      params.push(parseInt(engineer_id));
    }

    // 获取总数
    const countSql = sql.replace(/SELECT .* FROM/, 'SELECT COUNT(*) as total FROM');
    const countResult = await db.query(countSql, params);
    const total = countResult[0]?.total || 0;

    // 获取数据
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 10;
    const offset = (pageNum - 1) * limitNum;

    sql += ` ORDER BY w.created_at DESC LIMIT ${limitNum} OFFSET ${offset}`;
    const orders = await db.query(sql, params);

    // 解析 attachments JSON
    const orderList = orders.map(o => ({
      ...o,
      attachments: typeof o.attachments === 'string' ? JSON.parse(o.attachments) : o.attachments
    }));

    res.json({
      code: 200,
      data: {
        list: orderList,
        total,
        page: pageNum,
        limit: limitNum
      }
    });
  } catch (err) {
    console.error('获取工单列表失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 获取工单详情
async function getOrderDetail(req, res) {
  try {
    const { id } = req.params;
    const sql = `SELECT w.*, e.name as engineer_name, e.phone as engineer_phone
                 FROM work_order w
                 LEFT JOIN engineer e ON w.engineer_id = e.id
                 WHERE w.id = ?`;
    const orders = await db.query(sql, [id]);

    if (!orders || orders.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '工单不存在'
      });
    }

    const order = orders[0];

    // 获取处理记录
    const records = await db.query(
      'SELECT * FROM order_record WHERE order_id = ? ORDER BY created_at DESC',
      [id]
    );

    // 解析 JSON
    order.attachments = typeof order.attachments === 'string' ? JSON.parse(order.attachments) : order.attachments;
    const recordList = records.map(r => ({
      ...r,
      attachments: typeof r.attachments === 'string' ? JSON.parse(r.attachments) : r.attachments
    }));

    res.json({
      code: 200,
      data: {
        ...order,
        records: recordList
      }
    });
  } catch (err) {
    console.error('获取工单详情失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 创建工单
async function createOrder(req, res) {
  try {
    const { title, description, priority, category, location, contact_name, contact_phone, deadline, attachments, engineer_id } = req.body;

    if (!title) {
      return res.status(400).json({
        code: 400,
        message: '工单标题为必填项'
      });
    }

    const orderNo = generateOrderNo();
    const attachmentsJson = attachments ? JSON.stringify(attachments) : null;

    // 转换 deadline 格式：ISO 8601 -> MySQL datetime
    let deadlineValue = null;
    if (deadline) {
      // 处理 ISO 8601 格式：2026-03-19T16:00:00.000Z
      const deadlineDate = new Date(deadline);
      if (!isNaN(deadlineDate.getTime())) {
        // 转换为 MySQL 格式：YYYY-MM-DD HH:MM:SS
        deadlineValue = deadlineDate.toISOString().slice(0, 19).replace('T', ' ');
      }
    }

    // 如果指定了工程师，直接分配
    let status = 'pending';
    let assignContent = '工单已创建';

    if (engineer_id) {
      // 检查工程师是否存在
      const existEngineers = await db.query('SELECT id, name FROM engineer WHERE id = ? AND status = 1', [engineer_id]);
      if (!existEngineers || existEngineers.length === 0) {
        return res.status(400).json({
          code: 400,
          message: '选择的工程师不存在或已禁用'
        });
      }
      status = 'assigned';
      assignContent = `工单已分配给工程师：${existEngineers[0].name}`;
    }

    const sql = `INSERT INTO work_order (order_no, title, description, priority, category, location, contact_name, contact_phone, deadline, attachments, engineer_id, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const result = await db.query(sql, [
      orderNo, title, description || '', priority || 'medium', category || '',
      location || '', contact_name || '', contact_phone || '', deadlineValue, attachmentsJson, engineer_id || null, status
    ]);

    // 添加工单创建记录
    await db.query(
      'INSERT INTO order_record (order_id, action, content) VALUES (?, ?, ?)',
      [result.insertId, 'create', assignContent]
    );

    res.json({
      code: 200,
      message: '创建成功',
      data: { id: result.insertId, order_no: orderNo }
    });
  } catch (err) {
    console.error('创建工单失败:', err);
    console.error('错误详情:', err.message, err.stack);
    res.status(500).json({
      code: 500,
      message: '服务器错误：' + err.message
    });
  }
}

// 更新工单
async function updateOrder(req, res) {
  try {
    const { id } = req.params;
    const { title, description, priority, category, location, contact_name, contact_phone, deadline } = req.body;

    // 检查工单是否存在
    const existOrders = await db.query('SELECT id FROM work_order WHERE id = ?', [id]);
    if (!existOrders || existOrders.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '工单不存在'
      });
    }

    // 转换 deadline 格式：ISO 8601 -> MySQL datetime
    let deadlineValue = null;
    if (deadline) {
      const deadlineDate = new Date(deadline);
      if (!isNaN(deadlineDate.getTime())) {
        deadlineValue = deadlineDate.toISOString().slice(0, 19).replace('T', ' ');
      }
    }

    const sql = `UPDATE work_order SET title = ?, description = ?, priority = ?, category = ?,
                 location = ?, contact_name = ?, contact_phone = ?, deadline = ? WHERE id = ?`;
    await db.query(sql, [title, description, priority, category, location, contact_name, contact_phone, deadlineValue, id]);

    res.json({
      code: 200,
      message: '更新成功'
    });
  } catch (err) {
    console.error('更新工单失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 删除工单
async function deleteOrder(req, res) {
  try {
    const { id } = req.params;

    // 检查工单是否存在
    const existOrders = await db.query('SELECT id FROM work_order WHERE id = ?', [id]);
    if (!existOrders || existOrders.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '工单不存在'
      });
    }

    // 先删除处理记录
    await db.query('DELETE FROM order_record WHERE order_id = ?', [id]);

    const sql = 'DELETE FROM work_order WHERE id = ?';
    await db.query(sql, [id]);

    res.json({
      code: 200,
      message: '删除成功'
    });
  } catch (err) {
    console.error('删除工单失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 分配工单给工程师
async function assignOrder(req, res) {
  try {
    const { id } = req.params;
    const { engineer_id } = req.body;

    if (!engineer_id) {
      return res.status(400).json({
        code: 400,
        message: '请选择工程师'
      });
    }

    // 检查工单是否存在
    const existOrders = await db.query('SELECT id, status FROM work_order WHERE id = ?', [id]);
    if (!existOrders || existOrders.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '工单不存在'
      });
    }

    // 检查工程师是否存在
    const existEngineers = await db.query('SELECT id, name FROM engineer WHERE id = ? AND status = 1', [engineer_id]);
    if (!existEngineers || existEngineers.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '工程师不存在或已禁用'
      });
    }

    // 更新工单
    await db.query('UPDATE work_order SET engineer_id = ?, status = ? WHERE id = ?', [engineer_id, 'pending', id]);

    // 添加处理记录
    await db.query(
      'INSERT INTO order_record (order_id, action, content) VALUES (?, ?, ?)',
      [id, 'assign', `工单已分配给工程师：${existEngineers[0].name}`]
    );

    res.json({
      code: 200,
      message: '分配成功'
    });
  } catch (err) {
    console.error('分配工单失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 更新工单状态
async function updateOrderStatus(req, res) {
  try {
    const { id } = req.params;
    const { status, content } = req.body;

    if (!status) {
      return res.status(400).json({
        code: 400,
        message: '请选择状态'
      });
    }

    // 检查工单是否存在
    const existOrders = await db.query('SELECT id FROM work_order WHERE id = ?', [id]);
    if (!existOrders || existOrders.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '工单不存在'
      });
    }

    // 更新工单状态
    const updateData = { status };
    if (status === 'completed') {
      updateData.completed_at = new Date();
    }

    const fields = Object.keys(updateData).map(k => `${k} = ?`).join(', ');
    const values = [...Object.values(updateData), id];

    await db.query(`UPDATE work_order SET ${fields} WHERE id = ?`, values);

    // 添加处理记录
    if (content) {
      await db.query(
        'INSERT INTO order_record (order_id, action, content) VALUES (?, ?, ?)',
        [id, 'status_change', `工单状态变更为：${status}. ${content}`]
      );
    }

    res.json({
      code: 200,
      message: '更新成功'
    });
  } catch (err) {
    console.error('更新工单状态失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 添加工单处理记录
async function addOrderRecord(req, res) {
  try {
    const { id } = req.params;
    const { action, content, attachments } = req.body;

    if (!content) {
      return res.status(400).json({
        code: 400,
        message: '处理内容为必填项'
      });
    }

    // 检查工单是否存在
    const existOrders = await db.query('SELECT id FROM work_order WHERE id = ?', [id]);
    if (!existOrders || existOrders.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '工单不存在'
      });
    }

    const attachmentsJson = attachments ? JSON.stringify(attachments) : null;

    await db.query(
      'INSERT INTO order_record (order_id, action, content, attachments) VALUES (?, ?, ?, ?)',
      [id, action || 'comment', content, attachmentsJson]
    );

    res.json({
      code: 200,
      message: '添加成功'
    });
  } catch (err) {
    console.error('添加处理记录失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 获取可用的工程师列表
async function getAvailableEngineers(req, res) {
  try {
    const sql = `SELECT e.*, er.name as role_name, er.level as role_level
                 FROM engineer e
                 LEFT JOIN engineer_role er ON e.role_id = er.id
                 WHERE e.status = 1
                 ORDER BY e.created_at DESC`;
    const engineers = await db.query(sql);

    res.json({
      code: 200,
      data: engineers
    });
  } catch (err) {
    console.error('获取工程师列表失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 获取工程师的工单列表（小程序端）
async function getEngineerOrders(req, res) {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const engineerId = req.params.id;

    let sql = `SELECT w.*, er.name as role_name
               FROM work_order w
               LEFT JOIN engineer_role er ON w.engineer_id = er.id
               WHERE w.engineer_id = ?`;
    const params = [engineerId];

    if (status) {
      sql += ' AND w.status = ?';
      params.push(status);
    }

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 10;
    const offset = (pageNum - 1) * limitNum;

    sql += ` ORDER BY w.created_at DESC LIMIT ${limitNum} OFFSET ${offset}`;
    const orders = await db.query(sql, params);

    // 获取总数
    const countSql = 'SELECT COUNT(*) as total FROM work_order WHERE engineer_id = ?' + (status ? ' AND status = ?' : '');
    const countResult = await db.query(countSql, status ? [engineerId, status] : [engineerId]);
    const total = countResult[0]?.total || 0;

    res.json({
      code: 200,
      data: {
        list: orders,
        total,
        page: pageNum,
        limit: limitNum
      }
    });
  } catch (err) {
    console.error('获取工程师工单列表失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 工程师接单
async function acceptOrder(req, res) {
  try {
    const { id } = req.params;
    const engineerId = req.body.engineer_id || req.query.engineer_id;

    if (!engineerId) {
      return res.status(400).json({
        code: 400,
        message: '工程师 ID 不能为空'
      });
    }

    // 检查工单是否存在
    const existOrders = await db.query('SELECT id, status FROM work_order WHERE id = ?', [id]);
    if (!existOrders || existOrders.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '工单不存在'
      });
    }

    // 检查工单状态 - 待接单状态才允许接单
    if (existOrders[0].status !== 'pending') {
      return res.status(400).json({
        code: 400,
        message: '工单状态不允许接单'
      });
    }

    // 更新工单状态
    await db.query('UPDATE work_order SET engineer_id = ?, status = ? WHERE id = ?', [engineerId, 'processing', id]);

    // 添加处理记录
    await db.query(
      'INSERT INTO order_record (order_id, action, content) VALUES (?, ?, ?)',
      [id, 'accept', '工程师已接单']
    );

    res.json({
      code: 200,
      message: '接单成功'
    });
  } catch (err) {
    console.error('接单失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 工程师拒绝接单
async function rejectOrder(req, res) {
  try {
    const { id } = req.params;
    const { reason, engineer_id } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({
        code: 400,
        message: '拒绝原因不能为空'
      });
    }

    // 检查工单是否存在
    const existOrders = await db.query('SELECT id, status FROM work_order WHERE id = ?', [id]);
    if (!existOrders || existOrders.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '工单不存在'
      });
    }

    // 检查工单状态 - 待接单状态才允许拒绝
    if (existOrders[0].status !== 'pending') {
      return res.status(400).json({
        code: 400,
        message: '工单状态不允许拒绝'
      });
    }

    // 更新工单状态为已拒绝
    await db.query('UPDATE work_order SET status = ?, reject_reason = ? WHERE id = ?', ['rejected', reason.trim(), id]);

    // 添加处理记录
    await db.query(
      'INSERT INTO order_record (order_id, action, content) VALUES (?, ?, ?)',
      [id, 'reject', `工程师拒绝接单，原因：${reason.trim()}`]
    );

    res.json({
      code: 200,
      message: '拒绝成功'
    });
  } catch (err) {
    console.error('拒绝接单失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 工程师添加处理记录
async function engineerAddRecord(req, res) {
  try {
    const { id } = req.params;
    const { action, content } = req.body;

    if (!content) {
      return res.status(400).json({
        code: 400,
        message: '处理内容不能为空'
      });
    }

    // 检查工单是否存在
    const existOrders = await db.query('SELECT id FROM work_order WHERE id = ?', [id]);
    if (!existOrders || existOrders.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '工单不存在'
      });
    }

    await db.query(
      'INSERT INTO order_record (order_id, user_type, action, content) VALUES (?, ?, ?, ?)',
      [id, 'engineer', action || 'process', content]
    );

    res.json({
      code: 200,
      message: '提交成功'
    });
  } catch (err) {
    console.error('添加处理记录失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

module.exports = {
  getOrderList,
  getOrderDetail,
  createOrder,
  updateOrder,
  deleteOrder,
  assignOrder,
  updateOrderStatus,
  addOrderRecord,
  getAvailableEngineers,
  getEngineerOrders,
  acceptOrder,
  rejectOrder,
  engineerAddRecord
};
