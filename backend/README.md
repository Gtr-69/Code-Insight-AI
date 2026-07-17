# Code Insight AI - Backend

Complete backend for Code Insight AI - AI Code Review Assistant

## Installation

```bash
cd backend
npm install
```

## Environment Variables

Create a `.env` file in the backend directory with the following variables:

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/code-insight?retryWrites=true&w=majority
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRE=30d
AI_API_KEY=your_ai_api_key_here
```

## MongoDB Setup

1. Create a MongoDB Atlas account at https://www.mongodb.com/cloud/atlas
2. Create a new cluster
3. Create a database user
4. Get your connection string and replace `<username>` and `<password>` in the `.env` file
5. Make sure your IP address is whitelisted in MongoDB Atlas

## Running the Backend

### Development Mode (with nodemon)
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get current user profile (protected)

### Reviews (CRUD)
- `POST /api/reviews` - Create a review (protected)
- `GET /api/reviews` - Get all user reviews (protected)
- `GET /api/reviews/:id` - Get single review (protected)
- `PUT /api/reviews/:id` - Update review (protected)
- `DELETE /api/reviews/:id` - Delete review (protected)

### AI Review
- `POST /api/review-code` - Get AI code review and save to history (protected)

### Dashboard
- `GET /api/dashboard` - Get dashboard statistics (protected)

### Admin
- `GET /api/admin/users` - Get all users (admin only)
- `GET /api/admin/reviews` - Get all reviews (admin only)
- `DELETE /api/admin/user/:id` - Delete user (admin only)
- `DELETE /api/admin/review/:id` - Delete review (admin only)

## Frontend Integration

Connect these APIs in your React frontend:

### Authentication
- For Login/Signup pages, use `/api/auth/register` and `/api/auth/login`
- Store the returned JWT token in localStorage or cookies
- Include the token in all protected requests as `Authorization: Bearer <token>`

### Code Review
- For the main code review feature, use `POST /api/review-code`

### Dashboard
- For dashboard stats, use `GET /api/dashboard`

### Review History
- Use the `/api/reviews` endpoints to manage user review history

## Security Features

- JWT Authentication
- Password Hashing with bcryptjs
- CORS Enabled
- Input Validation with express-validator
- Centralized Error Handling

## Tech Stack

- Node.js
- Express.js
- MongoDB with Mongoose
- JWT
- bcryptjs
- express-validator
