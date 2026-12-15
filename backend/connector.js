require("dotenv").config();
const mysql = require("mysql2/promise");

// All DB parameters come from environment variables so the same code works
// on localhost and on Render (use a hosted MySQL such as Aiven / TiDB Cloud / Railway).
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "zomato_orders",
};

// Hosted MySQL providers usually require SSL.
if (String(process.env.DB_SSL).toLowerCase() === "true") {
  dbConfig.ssl = { rejectUnauthorized: false };
} else {
  dbConfig.allowPublicKeyRetrieval = true;
}

const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: 10,
});

module.exports = { pool, dbConfig };
