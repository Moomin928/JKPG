const express = require("express");
const cookieParser = require("cookie-parser");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

const app = express();
const PORT = 3000;
const SECRET = "mySecretCookieToken";
const sessions = {};

// Database connection
const db = new Client({
  host: "db",
  port: 5432,
  user: "postgres",
  password: "12345",
  database: "postgres"
});

// Middleware
app.use(express.json());
app.use(cookieParser(SECRET));
app.use(express.static(path.join(__dirname, "..", "Public")));

// Login check middleware
function checkLogin(req, res, next) {
  const token = req.signedCookies.authToken;

  if (token && sessions[token]) {
    next();
  } else {
    res.status(401).json({ message: "Unauthorized" });
  }
}

// Routes
app.get("/stores", async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM stores ORDER BY name ASC");
    res.json(result.rows);
  } catch (err) {
    console.error("Error loading stores:", err.stack);
    res.status(500).json({ message: "DB Error" });
  }
});

app.post("/api/login", (req, res) => {
  const { username, password } = req.body;

  if (username === "admin" && password === "admin") {
    const token = crypto.randomBytes(64).toString("hex");

    sessions[token] = { username: "admin" };

    res.cookie("authToken", token, {
      signed: true,
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000
    });

    res.json({ success: true, user: "admin" });
  } else {
    res.status(401).json({
      success: false,
      message: "Invalid credentials"
    });
  }
});

app.post("/api/logout", (req, res) => {
  const token = req.signedCookies.authToken;

  if (token && sessions[token]) {
    delete sessions[token];
  }

  res.clearCookie("authToken");
  res.json({ success: true });
});

app.get("/api/auth-status", (req, res) => {
  const token = req.signedCookies.authToken;

  if (token && sessions[token]) {
    res.json({
      loggedIn: true,
      user: sessions[token].username
    });
  } else {
    res.json({
      loggedIn: false
    });
  }
});

app.post("/stores", checkLogin, async (req, res) => {
  const { name, url, district } = req.body;

  if (!name || name.trim() === "") {
    return res.status(400).json({ message: "Name is required" });
  }

  try {
    const result = await db.query(
      "INSERT INTO stores (name, url, district) VALUES ($1, $2, $3) RETURNING *",
      [name, url || null, district || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("Error adding store:", err.stack);
    res.status(500).json({ message: "Add failed" });
  }
});

app.put("/stores/:id", checkLogin, async (req, res) => {
  const { id } = req.params;
  const { name, url, district } = req.body;

  if (!name || name.trim() === "") {
    return res.status(400).json({ message: "Name is required" });
  }

  try {
    const result = await db.query(
      "UPDATE stores SET name = $1, url = $2, district = $3 WHERE id = $4 RETURNING *",
      [name, url || null, district || null, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Store not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Error updating store:", err.stack);
    res.status(500).json({ message: "Update failed" });
  }
});

app.delete("/stores/:id", checkLogin, async (req, res) => {
  const { id } = req.params;

  try {
    const result = await db.query(
      "DELETE FROM stores WHERE id = $1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Store not found" });
    }

    res.json({ success: true });
  } catch (err) {
    console.error("Error deleting store:", err.stack);
    res.status(500).json({ message: "Delete failed" });
  }
});

// Startup
app.listen(PORT, async () => {
  console.log("Server started at: http://localhost:3000");

  try {
    await db.connect();
    console.log("Connected to PostgreSQL database");

    await db.query(`
      CREATE TABLE IF NOT EXISTS stores (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        url TEXT,
        district TEXT
      );
    `);

    const check = await db.query("SELECT COUNT(*) FROM stores");

    if (check.rows[0].count == 0) {
      const seedPath = path.join(__dirname, "..", "Public", "stores.json");

      if (fs.existsSync(seedPath)) {
        const data = JSON.parse(fs.readFileSync(seedPath, "utf8"));

        for (let s of data) {
          await db.query(
            "INSERT INTO stores (name, url, district) VALUES ($1, $2, $3)",
            [s.name, s.url || null, s.district || null]
          );
        }

        console.log("Initial data seeded");
      }
    }
  } catch (err) {
    console.error("Startup error:", err.stack);
  }
});