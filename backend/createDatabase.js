require("dotenv").config();
const mysql = require("mysql2/promise");
const { dbConfig } = require("./connector");

const sampleOrders = [
  ["Aarav Sharma", "Spice Garden", "Paneer Butter Masala", 2, 640.0, "Delivered"],
  ["Diya Patel", "Pizza Corner", "Margherita Pizza", 1, 399.0, "Delivered"],
  ["Rohan Mehta", "Biryani House", "Chicken Biryani", 3, 897.0, "Preparing"],
  ["Ananya Iyer", "Dosa Delight", "Masala Dosa", 2, 280.0, "Delivered"],
  ["Kabir Singh", "Burger Barn", "Cheese Burger", 4, 760.0, "Out for delivery"],
  ["Meera Nair", "Spice Garden", "Dal Makhani", 1, 260.0, "Delivered"],
  ["Vihaan Desai", "Wok Express", "Veg Hakka Noodles", 2, 360.0, "Cancelled"],
  ["Ishita Rao", "Pizza Corner", "Farmhouse Pizza", 1, 549.0, "Delivered"],
  ["Arjun Kapoor", "Biryani House", "Veg Biryani", 2, 520.0, "Delivered"],
  ["Sara Khan", "Sweet Tooth", "Gulab Jamun (6 pcs)", 1, 180.0, "Delivered"],
  ["Advait Joshi", "Burger Barn", "Aloo Tikki Burger", 3, 417.0, "Preparing"],
  ["Navya Reddy", "Dosa Delight", "Rava Idli", 2, 200.0, "Delivered"],
  ["Yash Verma", "Wok Express", "Schezwan Fried Rice", 1, 210.0, "Delivered"],
  ["Tara Bose", "Spice Garden", "Butter Naan (4 pcs)", 1, 160.0, "Out for delivery"],
  ["Reyansh Gupta", "Pizza Corner", "Pepperoni Pizza", 2, 898.0, "Delivered"],
  ["Kiara Menon", "Sweet Tooth", "Chocolate Brownie", 2, 240.0, "Delivered"],
  ["Dev Malhotra", "Biryani House", "Mutton Biryani", 1, 429.0, "Preparing"],
  ["Pooja Kulkarni", "Dosa Delight", "Mysore Masala Dosa", 1, 160.0, "Delivered"],
  ["Samar Chopra", "Burger Barn", "Peri Peri Fries", 3, 357.0, "Delivered"],
  ["Riya Ghosh", "Wok Express", "Manchurian Gravy", 2, 340.0, "Cancelled"],
  ["Neil Fernandes", "Spice Garden", "Chicken Tikka", 1, 320.0, "Delivered"],
  ["Aisha Siddiqui", "Pizza Corner", "Paneer Tikka Pizza", 1, 479.0, "Out for delivery"],
  ["Om Pandey", "Sweet Tooth", "Rasmalai (4 pcs)", 1, 220.0, "Delivered"],
  ["Myra Bhatt", "Biryani House", "Hyderabadi Dum Biryani", 2, 740.0, "Delivered"],
  ["Rahul Dixit", "Burger Barn", "Veggie Wrap", 2, 298.0, "Preparing"],
];

async function main() {
  const { database, ...serverConfig } = dbConfig;

  // 1) Connect to the server (without selecting a DB) and create the database.
  //    On some hosted providers the database already exists and CREATE is not allowed -> ignore that error.
  const server = await mysql.createConnection(serverConfig);
  try {
    await server.query(`CREATE DATABASE IF NOT EXISTS \`${database}\``);
  } catch (err) {
    console.warn(`Could not create database (continuing, it may already exist): ${err.message}`);
  }
  await server.end();

  // 2) Connect to the database, (re)create the table and insert sample data.
  const db = await mysql.createConnection({ ...serverConfig, database });
  await db.query("DROP TABLE IF EXISTS orders");
  await db.query(`
    CREATE TABLE orders (
      id INT AUTO_INCREMENT PRIMARY KEY,
      customer_name VARCHAR(100) NOT NULL,
      restaurant_name VARCHAR(100) NOT NULL,
      item VARCHAR(150) NOT NULL,
      quantity INT NOT NULL,
      price DECIMAL(10,2) NOT NULL,
      status VARCHAR(30) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await db.query(
    "INSERT INTO orders (customer_name, restaurant_name, item, quantity, price, status) VALUES ?",
    [sampleOrders]
  );
  const [[{ total }]] = await db.query("SELECT COUNT(*) AS total FROM orders");
  console.log(`Database "${database}" is ready. Table "orders" now has ${total} rows.`);
  await db.end();
}

main().catch((err) => {
  console.error("Setup failed:", err.message);
  process.exit(1);
});
