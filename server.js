import express from "express";
import cors from "cors";
import pkg from "pg";
const { Pool } = pkg;

const cfg = {
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT || 5432),
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  ssl: process.env.PGSSLMODE == "require" ? { rejectUnauthorized: false } : false,
};

const app = express();
app.use(express.json());
app.use(cors());

const pool = new Pool(cfg);

async function run(q, params = []) {
  const client = await pool.connect();
  try {
    const res = await client.query(q, params);
    return res.rows;
  } finally {
    client.release();
  }
}

app.get("/health", async (req, res) => {
  try {
    await run("SELECT 1");
    res.json({ ok: true });
  } catch (e) {
    console.error("healthcheck failed:", e.message);
    res.status(500).json({ ok: false });
  }
});

app.get("/books", async (req, res) => {
  try {
    const rows = await run("SELECT id, title, author, genre, price FROM books ORDER BY id");
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "db_error" });
  }
});

app.get("/books/:id", async (req, res) => {
  try {
    const rows = await run("SELECT id, title, author, genre, price FROM books WHERE id = $1", [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: "not_found" });
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "db_error" });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Bookstore API listening on :${port}`));
