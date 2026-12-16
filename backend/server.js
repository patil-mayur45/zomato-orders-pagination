require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { pool } = require("./connector");

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

const DEFAULT_OFFSET = 0;
const DEFAULT_LIMIT = 10;

// A valid value is a whole number written with digits only (no strings, floats, signs).
const isInteger = (v) => typeof v === "string" && /^\d+$/.test(v);

/**
 * Resolve offset & limit from the query string.
 * - limit must be a positive integer (>= 1)
 * - offset must be an integer (>= 0, so the default 0 is allowed)
 * - if EITHER is invalid, BOTH fall back to the defaults (offset 0, limit 10)
 * - if a parameter is simply missing, only that one uses its default
 */
function resolvePagination(query) {
  const { offset, limit } = query;
  let resolvedOffset = DEFAULT_OFFSET;
  let resolvedLimit = DEFAULT_LIMIT;

  if (offset !== undefined) {
    if (!isInteger(offset)) return { offset: DEFAULT_OFFSET, limit: DEFAULT_LIMIT };
    resolvedOffset = parseInt(offset, 10);
  }

  if (limit !== undefined) {
    if (!isInteger(limit) || parseInt(limit, 10) < 1) {
      return { offset: DEFAULT_OFFSET, limit: DEFAULT_LIMIT };
    }
    resolvedLimit = parseInt(limit, 10);
  }

  return { offset: resolvedOffset, limit: resolvedLimit };
}

app.get("/", (req, res) => {
  res.json({ message: "Zomato Orders API is running. Try GET /api/orders?limit=4&offset=1" });
});

// GET /api/orders?limit=4&offset=1
app.get("/api/orders", async (req, res) => {
  const { offset, limit } = resolvePagination(req.query);
  try {
    // Keep pagination deterministic so rows never move between pages as the
    // database chooses a different query plan. Newest orders appear first.
    const [rows] = await pool.query(
      "SELECT * FROM orders ORDER BY id DESC LIMIT ? OFFSET ?",
      [limit, offset]
    );
    res.status(200).json(rows); // plain array of records, structure unchanged
  } catch (err) {
    console.error("DB error:", err.message);
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}

module.exports = { app, resolvePagination };
