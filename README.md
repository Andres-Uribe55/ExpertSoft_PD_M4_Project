ExpertSoft PD M4 – SQL Project

**Overview
This repository implements the deliverables required for the M4 performance test:
- Normalized relational model (up to 3NF)
- SQL DDL (MySQL) for database creation
- Bulk data loading from CSV
- Express API with CRUD on **clients**
- Minimalist dashboard (frontend) for client management
- 3 advanced queries (for Postman)
- Postman collection
- README files and documentation


## Normalizacion and Relational Model
Entities (tables) and relationships (3NF-oriented):

- customers (PK customer ID, first name, last name, UNIQUE document number, UNIQUE email, phone number)
- invoices (PK invoice ID, FK customer ID -> customers, issue date, due date, currency, total amount)
- payment platforms (PK platform ID, UNIQUE platform name) -- e.g., Nequi, Daviplata
- transactions (PK transaction ID, FK platform ID -> payment platforms, UNIQUE transaction reference, transaction date, amount, currency, note)
- invoice payments (PK invoice payment ID, FK invoice ID -> invoices, FK transaction ID -> transactions, amount applied)
* One transaction can pay multiple invoices; one invoice can be paid by multiple transactions.

The ER diagram is included in `docs/erd.txt` (textual) and should be drawn in draw.io if the instructor requires a graphical editor.

## Database
- MySQL 8.x
- Run `sql/schema.sql` to create the database and tables.
- Replace `pd_firstname_lastname_clan` with the actual name of your database if necessary.

## Bulk Load
- Convert the original Excel file to CSV (already exported to `data/`).
- Option A: Use local database import tools (e.g., MySQL Workbench) to import the CSV content.
- Option B: Use the optional `/api/bulk-load/:table` API endpoint with a `multipart/form-data` file field named `file`.

## Backend (API)
- Node.js 18+, Express, MySQL2
- Copy `.env.example` to `.env` and edit the database credentials.
- `npm install`
- `npm run dev`

### Endpoints
- `GET /api/health`
- CRUD `/api/customers` (GET list, GET by id, POST, PUT, DELETE)
- Reports:
- `GET /api/reports/total-paid-by-customer`
- `GET /api/reports/pending-invoices`
- `GET /api/reports/transactions-by-platform/:platform`

## Frontend
Open `frontend/index.html` in a static server (or Live Server) and ensure API runs on `http://localhost:3001`.

## Postman
Import `postman/ExpertSoft_PD_M4.postman_collection.json`

## Developer
- Name: Maria Jose Agudelo Ocampo
- Clan: Linux
- Email: mariajoseagudeloocampo08@gmail.com
