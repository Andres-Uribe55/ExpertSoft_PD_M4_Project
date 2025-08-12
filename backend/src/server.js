import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import multer from 'multer';
import fs from 'fs';
import { parse } from 'csv-parse';

const app = express();
app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT || 3306),
  waitForConnections: true,
  connectionLimit: 10,
});

// Health
app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 AS ok');
    res.json({ status: 'ok', db: rows[0].ok });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// customers CRUD
app.get('/api/customers', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM customers ORDER BY customer_id DESC');
  res.json(rows);
});

app.get('/api/customers/:id', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM customers WHERE customer_id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Not found' });
  res.json(rows[0]);
});

app.post('/api/customers', async (req, res) => {
  const { first_name, last_name, document_number, email, phone } = req.body;
  if (!first_name || !last_name || !document_number) {
    return res.status(400).json({ error: 'first_name, last_name, document_number are required' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO customers(first_name,last_name,document_number,email,phone) VALUES (?,?,?,?,?)',
      [first_name, last_name, document_number, email || null, phone || null]
    );
    const [rows] = await pool.query('SELECT * FROM customers WHERE customer_id=?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.put('/api/customers/:id', async (req, res) => {
  const { first_name, last_name, document_number, email, phone } = req.body;
  if (!first_name || !last_name || !document_number) {
    return res.status(400).json({ error: 'first_name, last_name, document_number are required' });
  }
  try {
    await pool.query(
      'UPDATE customers SET first_name=?, last_name=?, document_number=?, email=?, phone=? WHERE customer_id=?',
      [first_name, last_name, document_number, email || null, phone || null, req.params.id]
    );
    const [rows] = await pool.query('SELECT * FROM customers WHERE customer_id=?', [req.params.id]);
    res.json(rows[0]);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.delete('/api/customers/:id', async (req, res) => {
  await pool.query('DELETE FROM customers WHERE customer_id=?', [req.params.id]);
  res.json({ ok: true });
});

//Advanced queries (for Postman)
app.get('/api/reports/total-paid-by-customer', async (req, res) => {
  const [rows] = await pool.query(`
    SELECT c.customer_id, c.first_name, c.last_name, SUM(ip.applied_amount) AS total_paid
    FROM customers c
    LEFT JOIN invoices i ON i.customer_id = c.customer_id
    LEFT JOIN invoice_payments ip ON ip.invoice_id = i.invoice_id
    GROUP BY c.customer_id, c.first_name, c.last_name
    ORDER BY total_paid DESC
  `);
  res.json(rows);
});

app.get('/api/reports/pending-invoices', async (req, res) => {
  const [rows] = await pool.query(`
    SELECT 
      i.invoice_id,
      c.first_name, c.last_name,
      i.total_amount,
      COALESCE(SUM(ip.applied_amount), 0) AS total_applied,
      (i.total_amount - COALESCE(SUM(ip.applied_amount), 0)) AS pending_amount
    FROM invoices i
    JOIN customers c ON c.customer_id = i.customer_id
    LEFT JOIN invoice_payments ip ON ip.invoice_id = i.invoice_id
    GROUP BY i.invoice_id, c.first_name, c.last_name, i.total_amount
    HAVING pending_amount > 0
    ORDER BY pending_amount DESC
  `);
  res.json(rows);
});

app.get('/api/reports/transactions-by-platform/:platform', async (req, res) => {
  const platform = req.params.platform;
  const [rows] = await pool.query(`
    SELECT 
      pp.platform_name,
      t.transaction_id, t.transaction_ref, t.transaction_date, t.amount,
      i.invoice_id, c.first_name, c.last_name
    FROM transactions t
    JOIN payment_platforms pp ON pp.platform_id = t.platform_id
    LEFT JOIN invoice_payments ip ON ip.transaction_id = t.transaction_id
    LEFT JOIN invoices i ON i.invoice_id = ip.invoice_id
    LEFT JOIN customers c ON c.customer_id = i.customer_id
    WHERE pp.platform_name = ?
    ORDER BY t.transaction_date DESC
  `, [platform]);
  res.json(rows);
});

//  Optional: local CSV bulk load for a given table (expects CSV fields aligned with table columns except PK
const upload = multer({ dest: 'uploads/' });
app.post('/api/bulk-load/:table', upload.single('file'), async (req, res) => {
  const table = req.params.table;
  const filePath = req.file?.path;
  if (!filePath) return res.status(400).json({ error: 'CSV file is required' });

// Very basic safeguard
  const allowed = new Set(['customers', 'invoices', 'payment_platforms', 'transactions', 'invoice_payments']);
  if (!allowed.has(table)) return res.status(400).json({ error: 'Table not allowed' });

  const rows = [];
  fs.createReadStream(filePath)
    .pipe(parse({ columns: true, skip_empty_lines: true, trim: true }))
    .on('data', record => rows.push(record))
    .on('end', async () => {
      const keys = Object.keys(rows[0] || {});
      if (!keys.length) return res.json({ inserted: 0 });

      const placeholders = `(${keys.map(_=>'?').join(',')})`;
      const sql = `INSERT INTO ${table} (${keys.join(',')}) VALUES ${rows.map(_=>placeholders).join(',')}`;
      const values = rows.flatMap(r => keys.map(k => r[k] === '' ? null : r[k]));
      try {
        const [result] = await pool.query(sql, values);
        res.json({ inserted: result.affectedRows });
      } catch (e) {
        res.status(400).json({ error: e.message });
      } finally {
        fs.unlinkSync(filePath);
      }
    })
    .on('error', (err) => {
      res.status(400).json({ error: err.message });
    });
});

const PORT = Number(process.env.PORT || 3001);
app.listen(PORT, '0.0.0.0', () => console.log(`API running on http://localhost:${PORT}`));