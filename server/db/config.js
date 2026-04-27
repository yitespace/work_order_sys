module.exports = {
  host: process.env.DB_HOST || '47.252.43.31',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'work-order',
  password: process.env.DB_PASSWORD || 'BTEdid5CDDr2YTXB',
  database: process.env.DB_NAME || 'work-order',
  charset: 'utf8mb4',
  timezone: '+08:00',
  dateStrings: true,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 120000,
  idleTimeout: 300000,
  connectAttributes: {
    _charset: 'utf8mb4'
  }
};
