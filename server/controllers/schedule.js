const db = require('../db');

// 获取排班列表
async function getScheduleList(req, res) {
  try {
    const { engineer_id, start_date, end_date, page = 1, limit = 20 } = req.query;
    let sql = `SELECT s.*, e.name as engineer_name, e.phone as engineer_phone
               FROM schedule s
               LEFT JOIN engineer e ON s.engineer_id = e.id
               WHERE 1=1`;
    const params = [];

    if (engineer_id) {
      sql += ' AND s.engineer_id = ?';
      params.push(parseInt(engineer_id));
    }
    if (start_date) {
      sql += ' AND s.shift_date >= ?';
      params.push(start_date);
    }
    if (end_date) {
      sql += ' AND s.shift_date <= ?';
      params.push(end_date);
    }

    // 获取总数
    const countSql = sql.replace('SELECT s.*, e.name as engineer_name, e.phone as engineer_phone', 'SELECT COUNT(*) as total');
    const countResult = await db.query(countSql, params);
    const total = countResult[0]?.total || 0;

    // 获取数据
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 20;
    const offset = (pageNum - 1) * limitNum;

    sql += ` ORDER BY s.shift_date ASC, e.name ASC LIMIT ${limitNum} OFFSET ${offset}`;
    const schedules = await db.query(sql, params);

    res.json({
      code: 200,
      data: {
        list: schedules,
        total,
        page: pageNum,
        limit: limitNum
      }
    });
  } catch (err) {
    console.error('获取排班列表失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 获取排班详情
async function getScheduleDetail(req, res) {
  try {
    const { id } = req.params;
    const sql = `SELECT s.*, e.name as engineer_name, e.phone as engineer_phone
                 FROM schedule s
                 LEFT JOIN engineer e ON s.engineer_id = e.id
                 WHERE s.id = ?`;
    const schedules = await db.query(sql, [id]);

    if (!schedules || schedules.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '排班记录不存在'
      });
    }

    res.json({
      code: 200,
      data: schedules[0]
    });
  } catch (err) {
    console.error('获取排班详情失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 创建排班
async function createSchedule(req, res) {
  try {
    const { engineer_id, shift_date, shift_type, is_working = 1 } = req.body;

    if (!engineer_id) {
      return res.status(400).json({
        code: 400,
        message: '请选择工程师'
      });
    }

    if (!shift_date) {
      return res.status(400).json({
        code: 400,
        message: '请选择排班日期'
      });
    }

    // 检查该工程师该日期是否已有排班
    const existSchedules = await db.query(
      'SELECT id FROM schedule WHERE engineer_id = ? AND shift_date = ?',
      [engineer_id, shift_date]
    );

    if (existSchedules && existSchedules.length > 0) {
      return res.status(400).json({
        code: 400,
        message: '该工程师该日期已有排班记录'
      });
    }

    const sql = `INSERT INTO schedule (engineer_id, shift_date, shift_type, is_working)
                 VALUES (?, ?, ?, ?)`;
    const result = await db.query(sql, [engineer_id, shift_date, shift_type || 'full', is_working]);

    res.json({
      code: 200,
      message: '创建成功',
      data: { id: result.insertId }
    });
  } catch (err) {
    console.error('创建排班失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 批量创建排班
async function batchCreateSchedule(req, res) {
  try {
    const { engineer_id, schedules: scheduleList } = req.body;

    if (!engineer_id) {
      return res.status(400).json({
        code: 400,
        message: '请选择工程师'
      });
    }

    if (!scheduleList || !Array.isArray(scheduleList) || scheduleList.length === 0) {
      return res.status(400).json({
        code: 400,
        message: '排班日期列表不能为空'
      });
    }

    const successList = [];
    const failList = [];

    for (const item of scheduleList) {
      const { shift_date, shift_type, is_working = 1 } = item;

      // 检查是否已有排班
      const existSchedules = await db.query(
        'SELECT id FROM schedule WHERE engineer_id = ? AND shift_date = ?',
        [engineer_id, shift_date]
      );

      if (existSchedules && existSchedules.length > 0) {
        failList.push(shift_date);
        continue;
      }

      await db.query(
        'INSERT INTO schedule (engineer_id, shift_date, shift_type, is_working) VALUES (?, ?, ?, ?)',
        [engineer_id, shift_date, shift_type || 'full', is_working]
      );
      successList.push(shift_date);
    }

    res.json({
      code: 200,
      message: `成功创建 ${successList.length} 条排班记录`,
      data: { success: successList, fail: failList }
    });
  } catch (err) {
    console.error('批量创建排班失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 更新排班
async function updateSchedule(req, res) {
  try {
    const { id } = req.params;
    const { shift_type, is_working } = req.body;

    // 检查排班是否存在
    const existSchedules = await db.query('SELECT id FROM schedule WHERE id = ?', [id]);
    if (!existSchedules || existSchedules.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '排班记录不存在'
      });
    }

    const fields = [];
    const values = [];

    if (shift_type !== undefined) {
      fields.push('shift_type = ?');
      values.push(shift_type);
    }
    if (is_working !== undefined) {
      fields.push('is_working = ?');
      values.push(is_working);
    }

    if (fields.length === 0) {
      return res.status(400).json({
        code: 400,
        message: '没有需要更新的字段'
      });
    }

    values.push(id);
    const sql = `UPDATE schedule SET ${fields.join(', ')} WHERE id = ?`;
    await db.query(sql, values);

    res.json({
      code: 200,
      message: '更新成功'
    });
  } catch (err) {
    console.error('更新排班失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 删除排班
async function deleteSchedule(req, res) {
  try {
    const { id } = req.params;

    // 检查排班是否存在
    const existSchedules = await db.query('SELECT id FROM schedule WHERE id = ?', [id]);
    if (!existSchedules || existSchedules.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '排班记录不存在'
      });
    }

    await db.query('DELETE FROM schedule WHERE id = ?', [id]);

    res.json({
      code: 200,
      message: '删除成功'
    });
  } catch (err) {
    console.error('删除排班失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 批量删除排班
async function batchDeleteSchedule(req, res) {
  try {
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        code: 400,
        message: '请选择要删除的记录'
      });
    }

    const placeholders = ids.map(() => '?').join(',');
    await db.query(`DELETE FROM schedule WHERE id IN (${placeholders})`, ids);

    res.json({
      code: 200,
      message: `成功删除 ${ids.length} 条记录`
    });
  } catch (err) {
    console.error('批量删除排班失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 获取工程师可用排班日期（用于排班选择器）
async function getAvailableDates(req, res) {
  try {
    const { engineer_id, month } = req.query;

    if (!engineer_id) {
      return res.status(400).json({
        code: 400,
        message: '请选择工程师'
      });
    }

    // 获取指定月份的所有排班记录
    let sql = `SELECT shift_date, shift_type, is_working FROM schedule
               WHERE engineer_id = ? AND DATE_FORMAT(shift_date, '%Y-%m') = ?`;

    const schedules = await db.query(sql, [engineer_id, month]);

    res.json({
      code: 200,
      data: schedules
    });
  } catch (err) {
    console.error('获取可用日期失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

module.exports = {
  getScheduleList,
  getScheduleDetail,
  createSchedule,
  batchCreateSchedule,
  updateSchedule,
  deleteSchedule,
  batchDeleteSchedule,
  getAvailableDates
};
