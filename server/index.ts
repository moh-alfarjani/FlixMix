import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { query } from './db';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
    console.error("FATAL ERROR: JWT_SECRET is not defined in environment variables.");
    process.exit(1);
}

// LOGIC SHIELD: Directory Initialization
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
console.log(`[System] Initializing uploads directory: ${UPLOADS_DIR}`);

if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(UPLOADS_DIR));

// LOGIC SHIELD: Multer Storage Configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, UPLOADS_DIR);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB Limit
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|webp|gif/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        if (extname && mimetype) {
            return cb(null, true);
        }
        cb(new Error('Only images are allowed (jpeg, jpg, png, webp, gif)'));
    }
});

// LOGIC SHIELD: Request Logger for Forensic Visibility
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// Health Check Shield
app.get('/api/health', async (req, res) => {
    try {
        await query('SELECT 1');
        res.json({ status: 'v2-hardened', database: 'connected', time: new Date().toISOString() });
    } catch (err) {
        res.status(500).json({ status: 'error', database: 'disconnected', error: String(err) });
    }
});

// --- Types ---

interface UserPayload {
    id: number;
    role: string;
    email?: string;
}

// Extend Express Request
declare global {
    namespace Express {
        interface Request {
            user?: UserPayload;
        }
    }
}

// Initialize Database Tables
const initDb = async () => {
    try {
        // Users Table - HARDENED with all necessary columns
        await query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                username VARCHAR(50) UNIQUE,
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                display_name VARCHAR(255),
                avatar_url TEXT,
                role VARCHAR(20) DEFAULT 'user',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // Migration Shield: Ensure columns exist in case table was created by older logic
        await query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='display_name') THEN
                    ALTER TABLE users ADD COLUMN display_name VARCHAR(255);
                END IF;
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='avatar_url') THEN
                    ALTER TABLE users ADD COLUMN avatar_url TEXT;
                END IF;
            END $$;
        `);

        // Content Table
        await query(`
            CREATE TABLE IF NOT EXISTS content (
                id SERIAL PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                year INTEGER,
                rating DECIMAL(3,1),
                description TEXT,
                poster_url TEXT,
                backdrop_url TEXT,
                genres TEXT[],
                cast_members TEXT[],
                director VARCHAR(255),
                type VARCHAR(20) NOT NULL,
                category VARCHAR(50),
                seasons INTEGER,
                trailer_url TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // User Lists Table (My List)
        await query(`
            CREATE TABLE IF NOT EXISTS user_lists (
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                content_id INTEGER REFERENCES content(id) ON DELETE CASCADE,
                PRIMARY KEY (user_id, content_id)
            );
        `);

        // Watch Progress Table
        await query(`
            CREATE TABLE IF NOT EXISTS watch_progress (
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                content_id INTEGER REFERENCES content(id) ON DELETE CASCADE,
                last_position DECIMAL DEFAULT 0,
                duration DECIMAL DEFAULT 0,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (user_id, content_id)
            );
        `);

        // Comments Table
        await query(`
            CREATE TABLE IF NOT EXISTS comments (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                content_id INTEGER REFERENCES content(id) ON DELETE CASCADE,
                episode_number INTEGER, -- NULL for movies
                text TEXT NOT NULL,
                likes INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // Hero Settings Table
        await query(`
            CREATE TABLE IF NOT EXISTS hero_items (
                id SERIAL PRIMARY KEY,
                content_id INTEGER REFERENCES content(id) ON DELETE CASCADE,
                custom_backdrop_url TEXT,
                display_order INTEGER DEFAULT 0,
                expires_at TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // App Settings Table (e.g., auto_rotate_hero)
        await query(`
            CREATE TABLE IF NOT EXISTS app_settings (
                key VARCHAR(50) PRIMARY KEY,
                value TEXT,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // Default setting for hero auto rotation
        await query(`
            INSERT INTO app_settings (key, value)
            VALUES ('hero_auto_rotate', 'true')
            ON CONFLICT (key) DO NOTHING;
        `);

        // --- MASTER ADMIN ACCOUNT (Creation Shield) ---
        const adminCheck = await query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
        if (adminCheck.rows.length === 0) {
            console.log("No admin found. Creating default master account...");
            const adminPass = await bcrypt.hash('admin123', 10);
            await query(
                "INSERT INTO users (email, password_hash, username, role, display_name) VALUES ($1, $2, $3, $4, $5)",
                ['admin@flixmix.com', adminPass, 'admin', 'admin', 'Master Admin']
            );
            console.log("Master Admin created: admin@flixmix.com / admin123");
        }

        console.log("Database tables initialized successfully");
    } catch (err) {
        console.error("Error initializing database:", err);
    }
};

initDb();

// --- Middleware ---

const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: 'Access denied' });

    jwt.verify(token, JWT_SECRET as string, (err: any, user: any) => {
        if (err) return res.status(403).json({ error: 'Invalid token' });
        req.user = user;
        next();
    });
};

const isAdmin = (req: any, res: any, next: any) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ error: 'Admin access required' });
    }
};

// --- Auth Routes ---

app.post('/api/register', async (req, res) => {
    const { email, password, username } = req.body;

    // Logic Shield: Strict Backend Validation
    if (!email || !password || !username) return res.status(400).json({ error: 'Missing required fields' });

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return res.status(400).json({ error: 'Invalid email format' });

    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
    if (username.trim().length < 3) return res.status(400).json({ error: 'Username must be at least 3 characters' });

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await query(
            'INSERT INTO users (email, password_hash, username) VALUES ($1, $2, $3) RETURNING id, email, username, display_name, avatar_url, role',
            [email.toLowerCase().trim(), hashedPassword, username.trim()]
        );
        const user = result.rows[0];
        const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({ user, token });
    } catch (err: any) {
        if (err.code === '23505') {
            const detail = err.detail || '';
            if (detail.includes('email')) return res.status(400).json({ error: 'Email already exists' });
            if (detail.includes('username')) return res.status(400).json({ error: 'Username already taken' });
            return res.status(400).json({ error: 'User already exists' });
        }
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const result = await query('SELECT * FROM users WHERE email = $1', [email]);
        const user = result.rows[0];

        if (!user || !(await bcrypt.compare(password, user.password_hash))) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
        res.json({
            user: {
                id: user.id,
                email: user.email,
                username: user.username,
                display_name: user.display_name,
                avatar_url: user.avatar_url,
                role: user.role
            },
            token
        });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// --- Content Routes ---

app.get('/api/user', authenticateToken, async (req, res) => {
    try {
        const result = await query(
            'SELECT id, email, username, display_name, avatar_url, role FROM users WHERE id = $1',
            [req.user?.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
        res.json({ user: result.rows[0] });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.put('/api/user', authenticateToken, async (req, res) => {
    const { display_name, avatar_url, email, username, password, currentPassword } = req.body;
    const userId = req.user?.id;

    try {
        // SECURITY SHIELD: Verify current password for sensitive changes
        const userCheck = await query('SELECT password_hash FROM users WHERE id = $1', [userId]);
        if (userCheck.rows.length === 0) return res.status(404).json({ error: 'User not found' });

        const isAuth = await bcrypt.compare(currentPassword || '', userCheck.rows[0].password_hash);
        if (!isAuth) return res.status(403).json({ error: 'Incorrect current password. Verification failed.' });

        let updateFields: string[] = [];
        let values: any[] = [];
        let counter = 1;

        if (display_name !== undefined) {
            updateFields.push(`display_name = $${counter++}`);
            values.push(display_name.trim());
        }
        if (avatar_url !== undefined) {
            updateFields.push(`avatar_url = $${counter++}`);
            values.push(avatar_url);
        }
        if (email !== undefined) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) return res.status(400).json({ error: 'Invalid email format' });
            updateFields.push(`email = $${counter++}`);
            values.push(email.toLowerCase().trim());
        }
        if (username !== undefined) {
            if (username.trim().length < 3) return res.status(400).json({ error: 'Username must be at least 3 characters' });
            updateFields.push(`username = $${counter++}`);
            values.push(username.trim());
        }
        if (password) {
            if (password.length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters' });
            const hashedPassword = await bcrypt.hash(password, 10);
            updateFields.push(`password_hash = $${counter++}`);
            values.push(hashedPassword);
        }

        if (updateFields.length === 0) return res.status(400).json({ error: 'No fields provided for update' });

        values.push(userId);
        const result = await query(
            `UPDATE users SET ${updateFields.join(', ')} WHERE id = $${counter} RETURNING id, email, username, display_name, avatar_url, role`,
            values
        );

        res.json({ user: result.rows[0] });
    } catch (err: any) {
        if (err.code === '23505') return res.status(400).json({ error: 'Email or username already exists' });
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/content', async (req, res) => {
    try {
        const result = await query('SELECT * FROM content ORDER BY created_at DESC');
        res.json(result.rows.map(row => ({
            ...row,
            posterUrl: row.poster_url,
            backdropUrl: row.backdrop_url,
            trailerUrl: row.trailer_url,
            genres: row.genres || [],
            cast: row.cast_members || []
        })));
    } catch (err) {
        console.error("Content fetch error:", err);
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/content', authenticateToken, isAdmin, async (req, res) => {
    const item = req.body;
    if (!item.title || !item.type) {
        return res.status(400).json({ error: 'Title and Type are required' });
    }

    // Logic Shield: Backend numerical validation
    const rating = parseFloat(item.rating);
    const year = parseInt(item.year);

    if (isNaN(rating) || isNaN(year)) {
        return res.status(400).json({ error: 'Rating and Year must be valid numbers' });
    }

    try {
        const result = await query(
            `INSERT INTO content (title, year, rating, description, poster_url, backdrop_url, genres, cast_members, director, type, category, seasons, trailer_url)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING *`,
            [item.title, year, rating, item.description, item.posterUrl, item.backdropUrl, item.genres, item.cast, item.director, item.type, item.category, item.seasons, item.trailerUrl]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.put('/api/content/:id', authenticateToken, isAdmin, async (req, res) => {
    const { id } = req.params;
    const item = req.body;

    // Logic Shield: Backend numerical validation
    const rating = parseFloat(item.rating);
    const year = parseInt(item.year);

    if (isNaN(rating) || isNaN(year)) {
        return res.status(400).json({ error: 'Rating and Year must be valid numbers' });
    }

    try {
        await query(
            `UPDATE content SET title=$1, year=$2, rating=$3, description=$4, poster_url=$5, backdrop_url=$6, genres=$7, cast_members=$8, director=$9, type=$10, category=$11, seasons=$12, trailer_url=$13
             WHERE id=$14`,
            [item.title, year, rating, item.description, item.posterUrl, item.backdropUrl, item.genres, item.cast, item.director, item.type, item.category, item.seasons, item.trailerUrl, id]
        );
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.delete('/api/content/:id', authenticateToken, isAdmin, async (req, res) => {
    const { id } = req.params;
    try {
        await query('DELETE FROM content WHERE id = $1', [id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// --- Image Upload Route ---
console.log("[System] Registering Image Upload routes: POST /api/upload, DELETE /api/upload/:filename");
app.post('/api/upload', authenticateToken, isAdmin, upload.single('image'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ url: fileUrl });
});

app.delete('/api/upload/:filename', authenticateToken, isAdmin, (req, res) => {
    const { filename } = req.params;
    const filePath = path.join(UPLOADS_DIR, filename);

    // Security Shield: Prevent directory traversal
    if (!filePath.startsWith(UPLOADS_DIR)) {
        return res.status(403).json({ error: 'Illegal file path' });
    }

    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        res.json({ success: true });
    } else {
        res.status(404).json({ error: 'File not found' });
    }
});

// --- User List (My List) Routes ---

app.get('/api/mylist', authenticateToken, async (req: any, res) => {
    const userId = req.user.id;
    if (isNaN(parseInt(userId))) return res.status(400).json({ error: 'Invalid user ID' });
    try {
        const result = await query(
            `SELECT c.* FROM content c
             JOIN user_lists ul ON c.id = ul.content_id
             WHERE ul.user_id = $1`,
            [userId]
        );
        res.json(result.rows.map(row => ({
            ...row,
            posterUrl: row.poster_url,
            backdropUrl: row.backdrop_url,
            trailerUrl: row.trailer_url,
            genres: row.genres || [],
            cast: row.cast_members || []
        })));
    } catch (err) {
        console.error("My List fetch error:", err);
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/mylist', authenticateToken, async (req: any, res) => {
    const userId = req.user.id;
    const { contentId } = req.body;
    const contentIdParsed = parseInt(contentId);
    if (isNaN(contentIdParsed)) return res.status(400).json({ error: 'Invalid content ID' });
    try {
        await query('INSERT INTO user_lists (user_id, content_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [userId, contentIdParsed]);
        res.status(200).json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.delete('/api/mylist', authenticateToken, async (req: any, res) => {
    const userId = req.user.id;
    const { contentId } = req.body;
    const contentIdParsed = parseInt(contentId);
    if (isNaN(contentIdParsed)) return res.status(400).json({ error: 'Invalid content ID' });
    try {
        await query('DELETE FROM user_lists WHERE user_id = $1 AND content_id = $2', [userId, contentIdParsed]);
        res.status(200).json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// --- Watch Progress Routes ---

app.get('/api/progress/:contentId', authenticateToken, async (req: any, res) => {
    const { contentId } = req.params;
    const userId = req.user.id;
    const parsedId = parseInt(contentId);
    if (isNaN(parsedId)) return res.status(400).json({ error: 'Invalid ID' });

    try {
        const result = await query(
            'SELECT last_position, duration FROM watch_progress WHERE user_id = $1 AND content_id = $2',
            [userId, parsedId]
        );
        res.json(result.rows[0] || { last_position: 0, duration: 0 });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/progress', authenticateToken, async (req: any, res) => {
    const { contentId, lastPosition, duration } = req.body;
    const userId = req.user.id;

    // Logic Shield: Strict Forensic Parsing & Validation
    const parsedContentId = parseInt(contentId);
    const parsedLastPos = parseFloat(lastPosition);
    const parsedDuration = parseFloat(duration);

    if (isNaN(parsedContentId) || isNaN(parsedLastPos) || isNaN(parsedDuration) || parsedDuration <= 0) {
        console.warn(`[API] Invalid progress attempt: ID=${contentId}, pos=${lastPosition}, dur=${duration}`);
        return res.status(400).json({ error: 'Invalid progress data: Duration must be > 0' });
    }

    try {
        // Content Existence Guard with Forensic Logging
        const contentCheck = await query('SELECT id FROM content WHERE id = $1', [parsedContentId]);
        if (contentCheck.rows.length === 0) {
            console.error(`
            [!!!] BACKEND SYNC WARNING [!!!]
            Watch Progress attempted for Content ID: ${parsedContentId}
            STATUS: NOT FOUND IN DATABASE
            ADVICE: Your frontend is likely using static fallbacks (e.g. ID 65) that don't exist in your DB.
            ACTION: Run 'npm run seed' in the server directory to sync content.
            `);
            return res.status(404).json({ error: 'Content not found in database. Please run seed script.' });
        }

        // Data Integrity Shield: Use LEAST to ensure pos <= duration and GREATEST to ensure pos >= 0
        const safePos = Math.max(0, Math.min(parsedLastPos, parsedDuration));

        await query(
            `INSERT INTO watch_progress (user_id, content_id, last_position, duration, updated_at)
             VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
             ON CONFLICT (user_id, content_id) DO UPDATE SET
             last_position = EXCLUDED.last_position, 
             duration = EXCLUDED.duration, 
             updated_at = CURRENT_TIMESTAMP`,
            [userId, parsedContentId, safePos, parsedDuration]
        );
        res.json({ success: true });
    } catch (err) {
        console.error("Database error saving progress:", err);
        res.status(500).json({ error: 'Database synchronization failed' });
    }
});

app.get('/api/continue-watching', authenticateToken, async (req: any, res) => {
    const userId = req.user.id;
    try {
        // Logic Shield: wp.duration > 0 prevents division by zero crash
        const result = await query(
            `SELECT c.*, wp.last_position, wp.duration FROM content c
             JOIN watch_progress wp ON c.id = wp.content_id
             WHERE wp.user_id = $1 
             AND wp.duration > 0
             AND wp.last_position > 5 
             AND (wp.last_position / wp.duration) < 0.95
             ORDER BY wp.updated_at DESC`,
            [userId]
        );
        res.json(result.rows.map(row => ({
            ...row,
            posterUrl: row.poster_url,
            backdropUrl: row.backdrop_url,
            trailerUrl: row.trailer_url,
            genres: row.genres || [],
            cast: row.cast_members || []
        })));
    } catch (err) {
        console.error("Continue watching fetch error:", err);
        res.status(500).json({ error: 'Server error' });
    }
});

// --- Comment Routes ---

app.get('/api/comments/:contentId', async (req, res) => {
    const { contentId } = req.params;
    const { episode } = req.query;
    const parsedId = parseInt(contentId);

    // Existence Guard with Forensic Logging
    try {
        const contentCheck = await query('SELECT id FROM content WHERE id = $1', [parsedId]);
        if (contentCheck.rows.length === 0) {
            console.warn(`[404] Comments Fetch: Content ID ${parsedId} not found in DB.`);
            return res.status(404).json({ error: 'Content not found' });
        }
    } catch (e) {
        return res.status(500).json({ error: 'Database check failed' });
    }

    try {
        let sql = `
            SELECT c.*, u.username, u.avatar_url as avatar 
            FROM comments c
            JOIN users u ON c.user_id = u.id
            WHERE c.content_id = $1
        `;
        const params: any[] = [parsedId];

        if (episode) {
            const parsedEpisode = parseInt(episode as string);
            if (!isNaN(parsedEpisode)) {
                sql += ` AND c.episode_number = $2`;
                params.push(parsedEpisode);
            } else {
                sql += ` AND c.episode_number IS NULL`;
            }
        } else {
            sql += ` AND c.episode_number IS NULL`;
        }

        sql += ` ORDER BY c.created_at DESC`;

        const result = await query(sql, params);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch comments' });
    }
});

app.post('/api/comments', authenticateToken, async (req: any, res) => {
    const { contentId, text, episodeNumber } = req.body;
    const userId = req.user.id;
    const parsedId = parseInt(contentId);

    if (!text || text.trim().length === 0) {
        return res.status(400).json({ error: 'Comment text is required' });
    }

    try {
        console.log(`[POST /comments] Received request: contentId=${contentId} (parsed: ${parsedId}), userId=${userId}`);

        // Existence Guard
        const contentCheck = await query('SELECT id, title FROM content WHERE id = $1', [parsedId]);
        if (contentCheck.rows.length === 0) {
            console.error(`[!!!] SYNC ERROR: Content ID ${parsedId} NOT FOUND in database.`);
            return res.status(404).json({ error: 'Cannot post comment: Content not found in database.' });
        }
        console.log(`[POST /comments] Content found: ${contentCheck.rows[0].title}. Proceeding with insertion.`);

        const result = await query(
            `INSERT INTO comments (user_id, content_id, episode_number, text)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [userId, parsedId, episodeNumber || null, text]
        );

        // Fetch user info for the response
        const userResult = await query('SELECT username, avatar_url as avatar FROM users WHERE id = $1', [userId]);
        const comment = { ...result.rows[0], ...userResult.rows[0] };

        res.status(201).json(comment);
    } catch (err) {
        res.status(500).json({ error: 'Failed to post comment' });
    }
});

// --- Hero Management Routes ---

app.get('/api/hero', async (req, res) => {
    try {
        const heroResult = await query(`
            SELECT c.id, hi.custom_backdrop_url, hi.display_order, hi.expires_at,
                   c.title, c.year, c.rating, c.description, c.poster_url as "posterUrl", 
                   c.backdrop_url as "defaultBackdropUrl", c.type, c.genres, c.cast_members as cast,
                   c.director, c.seasons, c.trailer_url as "trailerUrl"
            FROM hero_items hi
            JOIN content c ON hi.content_id = c.id
            WHERE hi.expires_at IS NULL OR hi.expires_at > CURRENT_TIMESTAMP
            ORDER BY hi.display_order ASC
        `);

        const settingsResult = await query('SELECT value FROM app_settings WHERE key = $1', ['hero_auto_rotate']);
        const autoRotate = settingsResult.rows[0]?.value === 'true';

        res.json({
            items: heroResult.rows.map(row => ({
                ...row,
                backdropUrl: row.custom_backdrop_url || row.defaultBackdropUrl || row.posterUrl
            })),
            autoRotate
        });
    } catch (err) {
        console.error("Hero fetch error:", err);
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/hero', authenticateToken, isAdmin, async (req, res) => {
    const { contentId, customBackdropUrl, displayOrder, expiresAt } = req.body;
    if (!contentId) return res.status(400).json({ error: 'contentId is required' });

    try {
        const result = await query(
            `INSERT INTO hero_items (content_id, custom_backdrop_url, display_order, expires_at)
             VALUES ($1, $2, $3, $4) RETURNING *`,
            [contentId, customBackdropUrl, displayOrder || 0, expiresAt || null]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.put('/api/hero/rotate', authenticateToken, isAdmin, async (req, res) => {
    const { autoRotate } = req.body;
    try {
        await query(
            `INSERT INTO app_settings (key, value) VALUES ('hero_auto_rotate', $1)
             ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = CURRENT_TIMESTAMP`,
            [String(autoRotate)]
        );
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.delete('/api/hero/:id', authenticateToken, isAdmin, async (req, res) => {
    const { id } = req.params;
    try {
        await query('DELETE FROM hero_items WHERE id = $1', [id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Logic Shield: Bulk Hero Update (replaces all hero items)
app.put('/api/hero/bulk', authenticateToken, isAdmin, async (req, res) => {
    const { items } = req.body; // Array of { contentId, customBackdropUrl, displayOrder, expiresAt }
    if (!Array.isArray(items)) return res.status(400).json({ error: 'Items must be an array' });
    if (items.length > 5) return res.status(400).json({ error: 'Maximum 5 hero items allowed' });

    try {
        await query('BEGIN');
        await query('DELETE FROM hero_items');
        for (const item of items) {
            // Logic Shield: Ensure content exists
            const contentCheck = await query('SELECT id FROM content WHERE id = $1', [item.contentId]);
            if (contentCheck.rows.length === 0) continue;

            await query(
                `INSERT INTO hero_items (content_id, custom_backdrop_url, display_order, expires_at)
                 VALUES ($1, $2, $3, $4)`,
                [item.contentId, item.customBackdropUrl || '', item.displayOrder || 0, item.expiresAt || null]
            );
        }
        await query('COMMIT');
        res.json({ success: true });
    } catch (err) {
        await query('ROLLBACK');
        console.error("Bulk hero update error:", err);
        res.status(500).json({ error: 'Server error' });
    }
});

app.listen(PORT, () => {
    console.log(`
    =========================================
    FLIXMIX HARDENED BACKEND RUNNING
    =========================================
    Port: ${PORT}
    Health: http://localhost:${PORT}/api/health
    =========================================
    `);
});

// ── Global Error Handling Middleware ──
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error(`[!!!] Global Error: ${err.message}`, err.stack);
    res.status(err.status || 500).json({
        error: err.message || 'Internal Server Error',
        success: false
    });
});

// Final Catch-all 404 Logic
app.use((req, res) => {
    console.warn(`[404] Resource not found: ${req.method} ${req.url}`);
    res.status(404).json({ error: `Path ${req.url} not found on this server.` });
});
