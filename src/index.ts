import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { body, validationResult } from 'express-validator';
import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// PostgreSQL setup
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('❌ Missing DATABASE_URL environment variable');
  console.error('Please set DATABASE_URL in your .env file');
  process.exit(1);
}

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Types
interface WaitlistEntry {
  id?: number;
  email: string;
  created_at?: string;
  ip_address?: string;
  user_agent?: string;
}

interface ErrorResponse {
  success: false;
  message: string;
  errors?: any[];
}

interface SuccessResponse {
  success: true;
  message: string;
  id?: number;
}

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: 'Too many signup attempts, please try again later.'
});

app.use('/api/signup', limiter);

// Validation middleware
const validateEmail = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address')
];

// Routes
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'OK', message: 'Moonstarmail backend is running' });
});

app.post('/api/signup', validateEmail, async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const response: ErrorResponse = {
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    };
    return res.status(400).json(response);
  }

  const { email }: { email: string } = req.body;
  const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
  const userAgent = req.get('User-Agent') || 'unknown';

  const client = await pool.connect();
  
  try {
    const result = await client.query(
      'INSERT INTO waitlist (email, ip_address, user_agent) VALUES ($1, $2, $3) RETURNING id',
      [email, ipAddress, userAgent]
    );

    const response: SuccessResponse = {
      success: true,
      message: 'Successfully added to waitlist!',
      id: result.rows[0].id
    };
    res.status(201).json(response);

  } catch (err: any) {
    console.error('Database error:', err);
    
    // Check for unique constraint violation
    if (err.code === '23505') {
      const response: ErrorResponse = {
        success: false,
        message: 'This email is already on our waitlist!'
      };
      return res.status(409).json(response);
    }
    
    const response: ErrorResponse = {
      success: false,
      message: 'Something went wrong. Please try again.'
    };
    res.status(500).json(response);
    
  } finally {
    client.release();
  }
});

// Get waitlist stats (admin only - you might want to add auth)
app.get('/api/stats', async (req: Request, res: Response) => {
  const client = await pool.connect();
  
  try {
    const result = await client.query('SELECT COUNT(*) as total FROM waitlist');
    res.json({ total: parseInt(result.rows[0].total) });
    
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({ error: 'Database error' });
    
  } finally {
    client.release();
  }
});

// Error handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error(err.stack);
  const response: ErrorResponse = {
    success: false,
    message: 'Something went wrong!'
  };
  res.status(500).json(response);
});

// Test database connection
pool.connect()
  .then(client => {
    console.log('✅ PostgreSQL connected successfully');
    client.release();
  })
  .catch(err => {
    console.error('❌ PostgreSQL connection failed:', err);
    process.exit(1);
  });

// Start server
app.listen(PORT, () => {
  console.log(`🌙 Moonstarmail backend running on port ${PORT}`);
  console.log(`🚀 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🚂 Railway PostgreSQL connected`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🌙 Shutting down Moonstarmail backend...');
  await pool.end();
  process.exit(0);
});