--1) Total paid by each client
SELECT c.customer_id, c.first_name, c.last_name, SUM(ip.applied_amount) AS total_paid
FROM customers c
LEFT JOIN invoices i ON i.customer_id = c.customer_id
LEFT JOIN invoice_payments ip ON ip.invoice_id = i.invoice_id
GROUP BY c.customer_id, c.first_name, c.last_name
ORDER BY total_paid DESC;

-- 2) Outstanding invoices with the customer and the related transaction (if any)
-- "Pending" = total_import > sum(applied_amount)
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
ORDER BY pending_amount DESC;

-- 3) Transactions by platform with customer and invoice
SELECT 
  pp.platform_name,
  t.transaction_id, t.transaction_ref, t.transaction_date, t.amount,
  i.invoice_id, c.first_name, c.last_name
FROM transactions t
JOIN payment_platforms pp ON pp.platform_id = t.platform_id
LEFT JOIN invoice_payments ip ON ip.transaction_id = t.transaction_id
LEFT JOIN invoices i ON i.invoice_id = ip.invoice_id
LEFT JOIN customers c ON c.customer_id = i.customer_id
WHERE pp.platform_name = ?  -- replace with 'Nequi' or 'Daviplata'
ORDER BY t.transaction_date DESC;