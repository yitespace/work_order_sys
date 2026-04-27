const db = require('../db');

// 获取工单统计数据
async function getOrderStats(req, res) {
  try {
    const { start_date, end_date } = req.query;

    let dateCondition = '';
    const params = [];

    if (start_date && end_date) {
      dateCondition = 'AND created_at >= ? AND created_at <= ?';
      params.push(start_date, end_date);
    }

    // 总数统计
    const totalSql = `SELECT COUNT(*) as total FROM work_order WHERE 1=1 ${dateCondition}`;
    const totalResult = await db.query(totalSql, params);
    const total = totalResult[0]?.total || 0;

    // 按状态统计
    const statusSql = `SELECT status, COUNT(*) as count
                       FROM work_order
                       WHERE 1=1 ${dateCondition}
                       GROUP BY status`;
    const statusResult = await db.query(statusSql, params);

    // 按优先级统计
    const prioritySql = `SELECT priority, COUNT(*) as count
                         FROM work_order
                         WHERE 1=1 ${dateCondition}
                         GROUP BY priority`;
    const priorityResult = await db.query(prioritySql, params);

    // 按工程师统计
    const engineerSql = `SELECT e.name as engineer_name, COUNT(w.id) as count
                         FROM work_order w
                         LEFT JOIN engineer e ON w.engineer_id = e.id
                         WHERE w.engineer_id IS NOT NULL AND 1=1 ${dateCondition}
                         GROUP BY e.id, e.name
                         ORDER BY count DESC`;
    const engineerResult = await db.query(engineerSql, params);

    // 按时完成率
    const onTimeSql = `SELECT
                         COUNT(*) as total,
                         SUM(CASE WHEN completed_at IS NOT NULL AND completed_at <= deadline THEN 1 ELSE 0 END) as on_time
                       FROM work_order
                       WHERE status = 'completed' ${dateCondition}`;
    const onTimeResult = await db.query(onTimeSql, params);
    const onTimeRate = onTimeResult[0]?.total > 0
      ? ((onTimeResult[0].on_time / onTimeResult[0].total) * 100).toFixed(2)
      : 0;

    // 平均完成时间（小时）
    const avgTimeSql = `SELECT
                          AVG(TIMESTAMPDIFF(HOUR, created_at, completed_at)) as avg_hours
                        FROM work_order
                        WHERE status = 'completed' AND completed_at IS NOT NULL ${dateCondition}`;
    const avgTimeResult = await db.query(avgTimeSql, params);
    const avgHours = avgTimeResult[0]?.avg_hours ? parseFloat(avgTimeResult[0].avg_hours).toFixed(2) : 0;

    res.json({
      code: 200,
      data: {
        total,
        status: statusResult.reduce((acc, item) => {
          acc[item.status] = item.count;
          return acc;
        }, {}),
        priority: priorityResult.reduce((acc, item) => {
          acc[item.priority] = item.count;
          return acc;
        }, {}),
        engineer: engineerResult,
        onTimeRate: parseFloat(onTimeRate),
        avgCompletionHours: parseFloat(avgHours)
      }
    });
  } catch (err) {
    console.error('获取工单统计数据失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 获取趋势数据（按日期统计）
async function getTrendStats(req, res) {
  try {
    const { start_date, end_date, type = 'day' } = req.query;

    if (!start_date || !end_date) {
      return res.status(400).json({
        code: 400,
        message: '请提供开始和结束日期'
      });
    }

    let dateFormat;
    let groupFormat;

    if (type === 'month') {
      dateFormat = '%Y-%m';
      groupFormat = 'YYYY-MM';
    } else if (type === 'week') {
      dateFormat = '%Y-%u';
      groupFormat = 'YYYY-WW';
    } else {
      dateFormat = '%Y-%m-%d';
      groupFormat = 'YYYY-MM-DD';
    }

    // 工单创建趋势
    const createdSql = `SELECT DATE_FORMAT(created_at, ?) as date, COUNT(*) as count
                        FROM work_order
                        WHERE created_at >= ? AND created_at <= ?
                        GROUP BY DATE_FORMAT(created_at, ?)
                        ORDER BY date ASC`;
    const createdResult = await db.query(createdSql, [dateFormat, start_date, end_date, dateFormat]);

    // 工单完成趋势
    const completedSql = `SELECT DATE_FORMAT(completed_at, ?) as date, COUNT(*) as count
                          FROM work_order
                          WHERE status = 'completed' AND completed_at >= ? AND completed_at <= ?
                          GROUP BY DATE_FORMAT(completed_at, ?)
                          ORDER BY date ASC`;
    const completedResult = await db.query(completedSql, [dateFormat, start_date, end_date, dateFormat]);

    res.json({
      code: 200,
      data: {
        created: createdResult,
        completed: completedResult
      }
    });
  } catch (err) {
    console.error('获取趋势数据失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 获取工程师工作量统计
async function getEngineerWorkload(req, res) {
  try {
    const { start_date, end_date } = req.query;

    let dateCondition = '';
    const params = [];

    if (start_date && end_date) {
      dateCondition = 'AND w.created_at >= ? AND w.created_at <= ?';
      params.push(start_date, end_date);
    }

    const sql = `SELECT
                   e.id,
                   e.name as engineer_name,
                   er.name as role_name,
                   COUNT(w.id) as total_count,
                   SUM(CASE WHEN w.status = 'completed' THEN 1 ELSE 0 END) as completed_count,
                   SUM(CASE WHEN w.status = 'pending' THEN 1 ELSE 0 END) as pending_count,
                   AVG(CASE WHEN w.completed_at IS NOT NULL
                       THEN TIMESTAMPDIFF(HOUR, w.created_at, w.completed_at)
                       ELSE NULL END) as avg_hours
                 FROM engineer e
                 LEFT JOIN engineer_role er ON e.role_id = er.id
                 LEFT JOIN work_order w ON e.id = w.engineer_id
                 WHERE 1=1 ${dateCondition}
                 GROUP BY e.id, e.name, er.name
                 ORDER BY total_count DESC`;

    const result = await db.query(sql, params);

    res.json({
      code: 200,
      data: result.map(item => ({
        ...item,
        avg_hours: item.avg_hours ? parseFloat(item.avg_hours).toFixed(2) : 0
      }))
    });
  } catch (err) {
    console.error('获取工程师工作量统计失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

// 获取分类统计
async function getCategoryStats(req, res) {
  try {
    const { start_date, end_date } = req.query;

    let dateCondition = '';
    const params = [];

    if (start_date && end_date) {
      dateCondition = 'AND created_at >= ? AND created_at <= ?';
      params.push(start_date, end_date);
    }

    const sql = `SELECT category, COUNT(*) as count
                 FROM work_order
                 WHERE category IS NOT NULL AND category != '' AND 1=1 ${dateCondition}
                 GROUP BY category
                 ORDER BY count DESC`;

    const result = await db.query(sql, params);

    res.json({
      code: 200,
      data: result
    });
  } catch (err) {
    console.error('获取分类统计失败:', err);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
}

module.exports = {
  getOrderStats,
  getTrendStats,
  getEngineerWorkload,
  getCategoryStats
};
