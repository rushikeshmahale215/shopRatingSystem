
## Implemented
- Shared login with JWT authentication and role-based routing (ADMIN, USER, OWNER).
- Public normal-user signup; password update; bcrypt password hashing.
- Admin dashboard counts users, stores and ratings; create users/admins/owners and stores; searchable user/store listings; user detail API.
- Normal users can search stores, see average and own rating, submit a 1–5 rating, and update an existing rating.
- Store owners can see average rating and customer rating list for stores assigned to them.
- Name, address, email, password and rating validation in relevant endpoints/forms.

## Requirements
- Node.js 18+
- MySQL 8+

## 1. Database
Create a MySQL database:
```sql
CREATE DATABASE store_rating_db;
```

## 2. Backend
```bash
cd backend
npm install
cp .env.example .env
```
Edit `.env` with your MySQL username/password and a strong JWT_SECRET, then:
```bash
npm run dev
```
API runs at `http://localhost:5000`. Sequelize creates tables on startup.

## 3. Create the first administrator
For security, public signup always creates a USER. Create an administrator directly once using a one-time Node command from the `backend` folder:
```bash
node --input-type=module -e "import dotenv from 'dotenv'; import bcrypt from 'bcryptjs'; import {sequelize,User} from './src/models/index.js'; dotenv.config(); await sequelize.authenticate(); await sequelize.sync(); await User.create({name:'System Administrator Account',email:'admin@example.com',address:'Pune',password:await bcrypt.hash('Admin@1234',12),role:'ADMIN'}); console.log('Admin created'); await sequelize.close();"
```
Change the sample email/password immediately after first login; do not use sample credentials in production. The name must be 20–60 characters and password must be 8–16 characters with uppercase and special character.

## 4. Frontend
In another terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the Vite URL (normally `http://localhost:5173`). Optional: create `frontend/.env` with `VITE_API_URL=http://localhost:5000/api`.

## Important setup notes
- Admin-created stores can be assigned to a store owner using the owner's numeric user ID. Create the owner user first, then use that ID in Add store.
- Admin-created store name/email/address are required. Store-owner account is separate from store record and must be assigned.
- The backend currently uses Sequelize `sync()` for local development. For production, use migrations, HTTPS, rate limiting, stronger operational logging, and secret management.
- Add pagination for large datasets before production deployment.

## API overview
- `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/auth/password`
- `GET /api/admin/stats`, `GET/POST /api/admin/users`, `GET /api/admin/users/:id`, `GET/POST /api/admin/stores`
- `GET /api/stores`, `POST /api/stores/:id/rating`, `GET /api/stores/owner/summary`

All protected endpoints require `Authorization: Bearer <token>`.

# shopRatingSystem

