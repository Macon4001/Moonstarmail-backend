# Moonstarmail Backend

Backend API for the Moonstarmail waitlist signup functionality.

## Features

- ✅ Email validation and sanitization
- ✅ SQLite database for storing signups
- ✅ Rate limiting to prevent spam
- ✅ CORS configured for frontend
- ✅ Security headers with Helmet
- ✅ Duplicate email prevention
- ✅ IP and user agent tracking

## Setup

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. The server will run on http://localhost:3001

## API Endpoints

### POST /api/signup
Add an email to the waitlist.

**Request:**
```json
{
  "email": "user@example.com"
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Successfully added to waitlist!",
  "id": 1
}
```

**Response (Error):**
```json
{
  "success": false,
  "message": "This email is already on our waitlist!"
}
```

### GET /api/health
Health check endpoint.

### GET /api/stats
Get total number of signups (consider adding authentication for production).

## Production Deployment

1. Set NODE_ENV=production
2. Update FRONTEND_URL to your production domain
3. Consider using a more robust database (PostgreSQL)
4. Add authentication for admin endpoints
5. Set up proper logging