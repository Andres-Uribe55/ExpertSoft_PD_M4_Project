-- DDL for ExpertSoft PD M4 (MySQL 8.x)
-- Database name as specified: pd_firstname_lastname_clan (replace placeholders as needed)
CREATE DATABASE IF NOT EXISTS pd_firstname_lastname_clan
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE pd_firstname_lastname_clan;

-- Drop existing tables (in dependency order)
DROP TABLE IF EXISTS invoice_payments;
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS payment_platforms;
DROP TABLE IF EXISTS invoices;
DROP TABLE IF EXISTS customers;

-- Customers
CREATE TABLE customers (
  customer_id INT AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  document_number VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(150) UNIQUE,
  phone VARCHAR(50)
);

-- Invoices
CREATE TABLE invoices (
  invoice_id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  issue_date DATE NOT NULL,
  due_date DATE,
  currency VARCHAR(10) DEFAULT 'COP',
  total_amount DECIMAL(14,2) NOT NULL CHECK (total_amount >= 0),
  CONSTRAINT fk_invoices_customer FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

-- Payment platforms
CREATE TABLE payment_platforms (
  platform_id INT AUTO_INCREMENT PRIMARY KEY,
  platform_name VARCHAR(100) NOT NULL UNIQUE
);

-- Transactions
CREATE TABLE transactions (
  transaction_id INT AUTO_INCREMENT PRIMARY KEY,
  platform_id INT NOT NULL,
  transaction_ref VARCHAR(100) NOT NULL UNIQUE,
  transaction_date DATETIME NOT NULL,
  amount DECIMAL(14,2) NOT NULL CHECK (amount >= 0),
  currency VARCHAR(10) DEFAULT 'COP',
  note VARCHAR(255),
  CONSTRAINT fk_transactions_platform FOREIGN KEY (platform_id) REFERENCES payment_platforms(platform_id)
);

-- Invoice payments (bridge)
CREATE TABLE invoice_payments (
  invoice_payment_id INT AUTO_INCREMENT PRIMARY KEY,
  invoice_id INT NOT NULL,
  transaction_id INT NOT NULL,
  applied_amount DECIMAL(14,2) NOT NULL CHECK (applied_amount >= 0),
  CONSTRAINT fk_ip_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(invoice_id),
  CONSTRAINT fk_ip_transaction FOREIGN KEY (transaction_id) REFERENCES transactions(transaction_id),
  CONSTRAINT uq_invoice_transaction UNIQUE (invoice_id, transaction_id)
);

-- Helpful indexes
CREATE INDEX idx_invoices_customer ON invoices(customer_id);
CREATE INDEX idx_transactions_platform ON transactions(platform_id);
CREATE INDEX idx_ip_invoice ON invoice_payments(invoice_id);
CREATE INDEX idx_ip_transaction ON invoice_payments(transaction_id);