import { query } from './db';
import fs from 'fs';
import path from 'path';

const DATA_ROOT = path.join(__dirname, '../src/img/data');
const TYPES = ['movie', 'anime', 'serie'];
const CATEGORIES = ['trending', 'latestMovies', 'latestSeries', 'action', 'comedy', 'horror', 'romance'];

function slugToTitle(slug: string): string {
    return slug
        .split('-')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

async function seed() {
    console.log("Starting database seeding...");

    try {
        // --- Initialize Tables First ---
        console.log("Ensuring tables exist...");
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

        await query(`
             CREATE TABLE IF NOT EXISTS watch_progress (
                user_id INTEGER,
                content_id INTEGER REFERENCES content(id) ON DELETE CASCADE,
                last_position DECIMAL DEFAULT 0,
                duration DECIMAL DEFAULT 0,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (user_id, content_id)
            );
        `);

        await query(`
            CREATE TABLE IF NOT EXISTS user_lists (
                user_id INTEGER,
                content_id INTEGER REFERENCES content(id) ON DELETE CASCADE,
                PRIMARY KEY (user_id, content_id)
            );
        `);

        await query(`
            CREATE TABLE IF NOT EXISTS comments (
                id SERIAL PRIMARY KEY,
                user_id INTEGER,
                content_id INTEGER REFERENCES content(id) ON DELETE CASCADE,
                episode_number INTEGER,
                text TEXT NOT NULL,
                likes INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // --- PRE-SEED CLEANUP (MASTER RESET) ---
        console.log("Cleaning database for fresh sync...");
        await query('TRUNCATE TABLE watch_progress, user_lists, comments, content RESTART IDENTITY CASCADE');
        console.log("Database cleared and sequences reset.");

        for (const type of TYPES) {
            const typeDir = path.join(DATA_ROOT, type);
            if (!fs.existsSync(typeDir)) continue;

            const folders = fs.readdirSync(typeDir).filter(f => fs.lstatSync(path.join(typeDir, f)).isDirectory());

            for (const folder of folders) {
                const title = slugToTitle(folder);
                let dbType = 'movie';
                let category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];

                if (type === 'serie') {
                    dbType = 'series';
                } else if (type === 'anime') {
                    dbType = 'series'; // Most anime are series
                    category = 'anime';
                }
                const posterUrl = `/src/img/data/${type}/${folder}/poster.jpg`;
                const backdropUrl = `/src/img/data/${type}/${folder}/poster.jpg`; // Fallback to poster if backdrop doesn't exist

                // Random metadata
                const year = Math.floor(Math.random() * (2025 - 2010 + 1)) + 2010;
                const rating = Number((Math.random() * (10 - 7) + 7).toFixed(1));
                const description = `This is a thrilling ${type} titled ${title}. It features amazing visuals and a compelling storyline that keeps you on the edge of your seat.`;
                const genres = ['Action', 'Drama', 'Adventure'].sort(() => 0.5 - Math.random()).slice(0, 2);
                const cast = ['John Doe', 'Jane Smith', 'Alex Rivers'].sort(() => 0.5 - Math.random()).slice(0, 3);
                const director = 'Christopher Nolan';
                const trailerUrl = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'; // Demo trailer

                console.log(`Inserting ${dbType}: ${title} (${category})`);

                await query(
                    `INSERT INTO content (title, year, rating, description, poster_url, backdrop_url, genres, cast_members, director, type, category, seasons, trailer_url)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
                     ON CONFLICT DO NOTHING`,
                    [title, year, rating, description, posterUrl, backdropUrl, genres, cast, director, dbType, category, dbType === 'series' ? 3 : null, trailerUrl]
                );
            }
        }

        console.log("Seeding completed successfully!");
        process.exit(0);
    } catch (err) {
        console.error("Error seeding database:", err);
        process.exit(1);
    }
}

seed();
