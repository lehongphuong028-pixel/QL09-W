import 'dotenv/config';
import sql from 'mssql';

const config = {
  server: process.env.DB_SERVER || 'localhost',
  port: Number(process.env.DB_PORT || 1433),
  database: process.env.DB_NAME || 'moc_nhien_dining',
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
  options: {
    encrypt: false,
    trustServerCertificate: true,
  },
};

let poolPromise;

export function getPool() {
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool(config)
      .connect()
      .then((pool) => {
        console.log('✅ Đã kết nối SQL Server (SSMS) thành công!');
        return pool;
      })
      .catch((err) => {
        poolPromise = null;
        console.error('❌ Lỗi kết nối SQL Server:', err.message);
        throw err;
      });
  }
  return poolPromise;
}

export { sql };