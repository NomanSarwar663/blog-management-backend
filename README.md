# Blog Management Backend

Express + MongoDB backend for the MERN Blog Management System assessment.

## Features

- JWT authentication with refresh tokens
- Author/admin role-based authorization
- Post CRUD with draft/published status
- Public published-post listing with search and pagination
- Comments on posts
- Post statistics aggregation for admins
- Joi validation and centralized error handling

## Setup

1. Install dependencies:

```bash
npm install
```

2. Fill in the environment variables in `.env`:

```env
PORT=5000
MONGO_URI=your-mongodb-connection-string
JWT_SECRET=your-access-token-secret
JWT_REFRESH_SECRET=your-refresh-token-secret
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000
```

3. Start the development server:

```bash
npm run dev
```

## API Endpoints

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`

### Posts

- `GET /api/posts`
- `GET /api/posts/my`
- `GET /api/posts/:id`
- `POST /api/posts`
- `PUT /api/posts/:id`
- `DELETE /api/posts/:id`
- `PATCH /api/posts/:id/status`

### Comments

- `GET /api/posts/:id/comments`
- `POST /api/posts/:id/comments`

### Stats

- `GET /api/stats/posts`

### Health

- `GET /api/health`
