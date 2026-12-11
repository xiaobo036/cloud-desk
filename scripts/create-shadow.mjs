import "dotenv/config";
import mysql from "mysql2/promise";

const url = new URL(process.env.DATABASE_URL);
const conn = await mysql.createConnection({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
});
await conn.query(
  "CREATE DATABASE IF NOT EXISTS cloud_desk_shadow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci",
);
console.log("shadow database ready");
await conn.end();
