// FlixMix - Static Comments & Stats Data
// All content in English. Seeded per content item for a realistic experience.

export interface Comment {
    id: number;
    username: string;
    avatar: string;
    text: string;
    likes: number;
    time: string;
}

export interface ContentStats {
    views: number;
    likes: number;
    commentCount: number;
    comments: Comment[];
    episodes?: number; // Logic Shield: True episode count for series
    episodeComments?: Record<number, Comment[]>;
}

// ── Avatar & Identity Setup ────────────────────────────────────────────────
const ADMIN_AVATAR = '/src/img/data/user/admin.jpg';

const USER_IDENTITIES = [
    { username: 'Rex_Thunder', avatar: '/src/img/data/movie/crimson-veil/poster.jpg' },
    { username: 'CinemaKing99', avatar: '/src/img/data/movie/kill-your-heros/poster.jpg' },
    { username: 'Layla_Drama', avatar: '/src/img/data/movie/serpents-echo/poster.jpg' },
    { username: 'Otaku_Sama', avatar: '/src/img/data/movie/the-silent-corner/poster.jpg' },
    { username: 'Dark_Reviewer', avatar: '/src/img/data/anime/death-note/poster.jpg' },
    { username: 'Cinephile_X', avatar: '/src/img/data/anime/attack-on-titan/poster.jpg' },
    { username: 'Mystery_Watcher', avatar: '/src/img/data/anime/demon-slayer/poster.jpg' },
    { username: 'Film_Scholar', avatar: '/src/img/data/anime/blue-lock/poster.jpg' },
];

const getIdentity = (i: number) => USER_IDENTITIES[i % USER_IDENTITIES.length];

// ── Helper: seeded pseudo-random from title ───────────────────────────────────
function seeded(title: string, min: number, max: number): number {
    let hash = 0;
    for (let i = 0; i < title.length; i++) hash = title.charCodeAt(i) + ((hash << 5) - hash);
    const norm = (Math.abs(hash) % 1000) / 1000;
    return Math.floor(norm * (max - min) + min);
}

// ── Comment banks ─────────────────────────────────────────────────────────────
const ACTION_COMMENTS: Comment[] = [
    { id: 1, ...getIdentity(0), text: 'The action sequences are absolutely insane! 🔥 Best choreography I\'ve seen this year.', likes: 312, time: '3 days ago' },
    { id: 2, ...getIdentity(1), text: 'That final showdown gave me literal chills. A true cinematic masterpiece.', likes: 187, time: '1 week ago' },
    { id: 3, ...getIdentity(2), text: 'Easy five stars, no hesitation! The production value is through the roof ⭐⭐⭐⭐⭐', likes: 98, time: '2 days ago' },
    { id: 4, ...getIdentity(3), text: 'The pacing is relentless — you literally can\'t blink or you\'ll miss a crucial moment.', likes: 76, time: '5 days ago' },
];

const DRAMA_COMMENTS: Comment[] = [
    { id: 1, ...getIdentity(4), text: 'This genuinely moved me to tears. Such a powerful and nuanced emotional story. 💔', likes: 421, time: '1 day ago' },
    { id: 2, ...getIdentity(5), text: 'Exceptional acting across the board — I felt every single ounce of tension on screen.', likes: 209, time: '4 days ago' },
    { id: 3, ...getIdentity(6), text: 'One of the best dramatic works I\'ve ever had the pleasure to watch. The dialogue is sharp.', likes: 155, time: '2 weeks ago' },
    { id: 4, ...getIdentity(7), text: 'The plot is airtight and the direction is stunning. Every shot feels intentional 👌', likes: 88, time: '6 days ago' },
];

const ANIME_COMMENTS: Comment[] = [
    { id: 1, ...getIdentity(4), text: 'The animation quality is on a completely different level! 🔥 Truly GOAT tier visuals.', likes: 534, time: '2 hours ago' },
    { id: 2, ...getIdentity(5), text: 'ABSOLUTE PEAK! No words can describe how incredible this development is.', likes: 311, time: '1 day ago' },
    { id: 3, ...getIdentity(6), text: 'The manga transition was flawless. They really captured the soul of the source material.', likes: 200, time: '3 days ago' },
    { id: 4, ...getIdentity(7), text: 'That soundtrack hits you right in the soul. I keep replaying the OST 😭✨', likes: 167, time: '5 days ago' },
    { id: 5, ...getIdentity(0), text: 'I wait for every new release with so much excitement. This series never disappoints.', likes: 99, time: '1 week ago' },
];

const HORROR_COMMENTS: Comment[] = [
    { id: 1, ...getIdentity(1), text: 'I was so terrified I had to keep the lights on for three nights 😱 Genuinely disturbing.', likes: 278, time: '2 days ago' },
    { id: 2, ...getIdentity(2), text: 'That first-act reveal will haunt me for months. The atmosphere is oppressive and perfect.', likes: 143, time: '1 week ago' },
    { id: 3, ...getIdentity(3), text: 'Relentless psychological tension from start to finish. There is zero let-up here.', likes: 89, time: '4 days ago' },
];

const ROMANCE_COMMENTS: Comment[] = [
    { id: 1, ...getIdentity(5), text: 'Such a beautiful and tragic love story. My eyes were watering the entire time 💕', likes: 389, time: '1 day ago' },
    { id: 2, ...getIdentity(6), text: 'The chemistry between the leads is absolutely electric! Truly believable performance.', likes: 211, time: '3 days ago' },
    { id: 3, ...getIdentity(7), text: 'I\'ve already watched this three times. It just gets better with every viewing 😍', likes: 134, time: '1 week ago' },
];

const THRILLER_COMMENTS = (): Comment[] => [
    { id: 1, ...getIdentity(2), text: 'The suspense is killing me! Every episode ends and my heart just keeps racing 😰', likes: 344, time: '1 day ago' },
    { id: 2, ...getIdentity(3), text: 'You literally cannot stop watching — I finished the whole thing in one sitting!', likes: 213, time: '3 days ago' },
    { id: 3, ...getIdentity(4), text: 'The plot twists make you completely re-evaluate everything you thought was true.', likes: 144, time: '1 week ago' },
];

// ── Episode comment generators ──────────────────────────────────────────────
const EP_COMMENT_TYPES = [
    (title: string, ep: number) => [
        { id: 101, ...getIdentity(ep), text: `Episode ${ep} just changed the whole game. The stakes are finally real! 🎯`, likes: seeded(title + ep, 50, 400), time: '1 day ago' },
        { id: 102, ...getIdentity(ep + 1), text: `How am I supposed to wait another week? That cliffhanger was cruel 😩`, likes: seeded(title + ep + 1, 30, 200), time: '3 days ago' },
        { id: 103, ...getIdentity(ep + 2), text: `The pacing of episode ${ep} is masterful. It slows down right when it needs to.`, likes: seeded(title + ep + 2, 20, 150), time: '1 week ago' },
    ],
    (title: string, ep: number) => [
        { id: 201, ...getIdentity(ep + 3), text: `I rewatched the final scene of ep ${ep} five times already 😮‍💨 Simply breathtaking.`, likes: seeded(title + ep, 80, 450), time: '2 hours ago' },
        { id: 202, ...getIdentity(ep + 4), text: `This show continues to be the highlight of my week. The writing is top-tier.`, likes: seeded(title + ep + 1, 40, 220), time: '1 day ago' },
        { id: 203, ...getIdentity(ep + 5), text: `The details they tucked into episode ${ep} are insane. Eagle-eyed fans will love it.`, likes: seeded(title + ep + 2, 25, 110), time: '4 days ago' },
    ],
    (title: string, ep: number) => [
        { id: 301, ...getIdentity(ep + 6), text: `Episode ${ep} is a masterpiece of character development. I see him so differently now.`, likes: seeded(title + ep, 70, 480), time: '3 days ago' },
        { id: 302, ...getIdentity(ep + 7), text: `I actually had goosebumps during that dialogue. The tension was palpable.`, likes: seeded(title + ep + 1, 35, 210), time: '5 days ago' },
        { id: 303, ...getIdentity(ep), text: `Best episode of the season so far, without a doubt. Pure cinematic gold.`, likes: seeded(title + ep + 2, 18, 140), time: '1 week ago' },
    ]
];

function genEpisodeComments(title: string, ep: number): Comment[] {
    const typeIdx = (seeded(title, 0, EP_COMMENT_TYPES.length) + ep) % EP_COMMENT_TYPES.length;
    return EP_COMMENT_TYPES[typeIdx](title, ep);
}

// ── Per-content stats map ─────────────────────────────────────────────────────
const contentStatsMap: Record<string, ContentStats> = {

    // ── MOVIES ──
    'Crimson Veil': { views: 4200000, likes: 312000, commentCount: 18400, comments: ACTION_COMMENTS },
    'Kill Your Heroes': { views: 3100000, likes: 228000, commentCount: 12900, comments: ACTION_COMMENTS },
    'Serpents Echo': { views: 2900000, likes: 196000, commentCount: 9800, comments: DRAMA_COMMENTS },
    'The Silent Corner': { views: 1800000, likes: 134000, commentCount: 7200, comments: HORROR_COMMENTS },
    'White Panther': { views: 5500000, likes: 445000, commentCount: 29300, comments: ACTION_COMMENTS },
    'Captain America Legacy Reborn': { views: 6100000, likes: 512000, commentCount: 33100, comments: ACTION_COMMENTS },
    'Doctor Strange Dark Acension': { views: 5700000, likes: 478000, commentCount: 28700, comments: ACTION_COMMENTS },
    "Spider's Return The Last Thread": { views: 5900000, likes: 492000, commentCount: 31200, comments: ACTION_COMMENTS },
    'Spider Man Shadows Of Tomorrow': { views: 6300000, likes: 521000, commentCount: 35400, comments: ACTION_COMMENTS },
    'Echoes Of Gaza': { views: 3400000, likes: 289000, commentCount: 19200, comments: DRAMA_COMMENTS },
    'Forbidden Circuit': { views: 2100000, likes: 157000, commentCount: 8900, comments: ACTION_COMMENTS },
    'Kill Beatrix Redemption': { views: 2700000, likes: 178000, commentCount: 11300, comments: ACTION_COMMENTS },
    'Knight Of The End': { views: 1900000, likes: 143000, commentCount: 7600, comments: ACTION_COMMENTS },
    'Last Round': { views: 1600000, likes: 111000, commentCount: 5800, comments: DRAMA_COMMENTS },
    'Mia The Gazelle': { views: 1200000, likes: 88000, commentCount: 4100, comments: ROMANCE_COMMENTS },
    'Robotic Heartbeats': { views: 2300000, likes: 165000, commentCount: 9200, comments: DRAMA_COMMENTS },
    'All About Love': { views: 3800000, likes: 301000, commentCount: 17600, comments: ROMANCE_COMMENTS },
    'Strings Of Memory': { views: 2000000, likes: 148000, commentCount: 8300, comments: ROMANCE_COMMENTS },
    'The Fox Of Suzuko': { views: 2500000, likes: 171000, commentCount: 10100, comments: DRAMA_COMMENTS },
    'The Wild Heart': { views: 1700000, likes: 121000, commentCount: 6400, comments: ACTION_COMMENTS },
    'Uareuevil': { views: 1400000, likes: 97000, commentCount: 5100, comments: HORROR_COMMENTS },
    'You Are My Sunshine': { views: 4100000, likes: 334000, commentCount: 22700, comments: ROMANCE_COMMENTS },

    // ── SERIES ──
    'Before The Last Breath': {
        views: 7800000, likes: 634000, commentCount: 41200, comments: DRAMA_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, genEpisodeComments('Before The Last Breath', i + 1)]))
    },
    'Beneath The Surface': {
        views: 5100000, likes: 412000, commentCount: 27600, comments: THRILLER_COMMENTS(),
        episodeComments: Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, genEpisodeComments('Beneath The Surface', i + 1)]))
    },
    'Black Feathers White Wings': {
        views: 4600000, likes: 374000, commentCount: 24100, comments: DRAMA_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, genEpisodeComments('Black Feathers White Wings', i + 1)]))
    },
    'Blind Seer': {
        views: 6200000, likes: 509000, commentCount: 33800, comments: DRAMA_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 15 }, (_, i) => [i + 1, genEpisodeComments('Blind Seer', i + 1)]))
    },
    'Blood Oath Tokyo': {
        views: 5800000, likes: 476000, commentCount: 31000, comments: ACTION_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, genEpisodeComments('Blood Oath Tokyo', i + 1)]))
    },
    'Daughter Of Mumbai': {
        views: 3900000, likes: 314000, commentCount: 18900, comments: DRAMA_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, genEpisodeComments('Daughter Of Mumbai', i + 1)]))
    },
    'Dolmans Farm': {
        views: 2800000, likes: 201000, commentCount: 12300, comments: HORROR_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 6 }, (_, i) => [i + 1, genEpisodeComments('Dolmans Farm', i + 1)]))
    },
    'Embers Of Honor': {
        views: 4300000, likes: 345000, commentCount: 22100, comments: ACTION_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, genEpisodeComments('Embers Of Honor', i + 1)]))
    },
    'Fields Of Her Own': {
        views: 3100000, likes: 244000, commentCount: 14700, comments: ROMANCE_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, genEpisodeComments('Fields Of Her Own', i + 1)]))
    },
    'Frostborn': {
        views: 5600000, likes: 451000, commentCount: 29700, comments: ACTION_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, genEpisodeComments('Frostborn', i + 1)]))
    },
    'I Within': {
        views: 4100000, likes: 327000, commentCount: 19200, comments: DRAMA_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, genEpisodeComments('I Within', i + 1)]))
    },
    'Macbeth': {
        views: 3700000, likes: 298000, commentCount: 17400, comments: DRAMA_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 6 }, (_, i) => [i + 1, genEpisodeComments('Macbeth', i + 1)]))
    },
    'Red Flower': {
        views: 4800000, likes: 386000, commentCount: 25300, comments: DRAMA_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, genEpisodeComments('Red Flower', i + 1)]))
    },
    'Red Resistance': {
        views: 5200000, likes: 420000, commentCount: 27900, comments: ACTION_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, genEpisodeComments('Red Resistance', i + 1)]))
    },
    'Shadows Of Her': {
        views: 3300000, likes: 262000, commentCount: 15600, comments: DRAMA_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, genEpisodeComments('Shadows Of Her', i + 1)]))
    },
    'Simple Hearts': {
        views: 2400000, likes: 184000, commentCount: 10200, comments: ROMANCE_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 6 }, (_, i) => [i + 1, genEpisodeComments('Simple Hearts', i + 1)]))
    },
    'The Elegy Library': {
        views: 3600000, likes: 288000, commentCount: 17100, comments: DRAMA_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, genEpisodeComments('The Elegy Library', i + 1)]))
    },
    'The Final Stroke': {
        views: 4700000, likes: 378000, commentCount: 24600, comments: ACTION_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, genEpisodeComments('The Final Stroke', i + 1)]))
    },
    'The Last Chair': {
        views: 2900000, likes: 228000, commentCount: 13100, comments: DRAMA_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 6 }, (_, i) => [i + 1, genEpisodeComments('The Last Chair', i + 1)]))
    },
    'Whisper Of The Ghost': {
        views: 4400000, likes: 354000, commentCount: 23200, comments: HORROR_COMMENTS,
        episodeComments: Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, genEpisodeComments('Whisper Of The Ghost', i + 1)]))
    },

    // ── ANIME ──
    'Attack On Titan': {
        views: 42000000, likes: 3800000, commentCount: 218000, comments: ANIME_COMMENTS,
        episodes: 24,
        episodeComments: Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i + 1, genEpisodeComments('Attack On Titan', i + 1)]))
    },
    'Death Note': {
        views: 38000000, likes: 3400000, commentCount: 194000, comments: ANIME_COMMENTS,
        episodes: 37,
        episodeComments: Object.fromEntries(Array.from({ length: 37 }, (_, i) => [i + 1, genEpisodeComments('Death Note', i + 1)]))
    },
    'Demon Slayer': {
        views: 51000000, likes: 4600000, commentCount: 267000, comments: ANIME_COMMENTS,
        episodes: 26,
        episodeComments: Object.fromEntries(Array.from({ length: 26 }, (_, i) => [i + 1, genEpisodeComments('Demon Slayer', i + 1)]))
    },
    'Jujutsu Kaisen': {
        views: 48000000, likes: 4300000, commentCount: 248000, comments: ANIME_COMMENTS,
        episodes: 24,
        episodeComments: Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i + 1, genEpisodeComments('Jujutsu Kaisen', i + 1)]))
    },
    'Blue Lock': {
        views: 29000000, likes: 2600000, commentCount: 143000, comments: ANIME_COMMENTS,
        episodes: 24,
        episodeComments: Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i + 1, genEpisodeComments('Blue Lock', i + 1)]))
    },
    'One Piece': {
        views: 89000000, likes: 7800000, commentCount: 512000, comments: ANIME_COMMENTS,
        episodes: 100, // Show first 100
        episodeComments: Object.fromEntries(Array.from({ length: 100 }, (_, i) => [i + 1, genEpisodeComments('One Piece', i + 1)]))
    },
    'Fullmetal Alchemist Brotherhood': {
        views: 61000000, likes: 5500000, commentCount: 334000, comments: ANIME_COMMENTS,
        episodes: 64,
        episodeComments: Object.fromEntries(Array.from({ length: 64 }, (_, i) => [i + 1, genEpisodeComments('Fullmetal Alchemist Brotherhood', i + 1)]))
    },
    'My Hero Academia': {
        views: 44000000, likes: 3900000, commentCount: 225000, comments: ANIME_COMMENTS,
        episodes: 25,
        episodeComments: Object.fromEntries(Array.from({ length: 25 }, (_, i) => [i + 1, genEpisodeComments('My Hero Academia', i + 1)]))
    },
    'Berserk': {
        views: 32000000, likes: 2900000, commentCount: 168000, comments: ANIME_COMMENTS,
        episodes: 25,
        episodeComments: Object.fromEntries(Array.from({ length: 25 }, (_, i) => [i + 1, genEpisodeComments('Berserk', i + 1)]))
    },
    'Cyberpunk Edgerunners': {
        views: 36000000, likes: 3200000, commentCount: 186000, comments: ANIME_COMMENTS,
        episodes: 10,
        episodeComments: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, genEpisodeComments('Cyberpunk Edgerunners', i + 1)]))
    },
    'Neon Genesis Evangelion': {
        views: 27000000, likes: 2400000, commentCount: 138000, comments: ANIME_COMMENTS,
        episodes: 26,
        episodeComments: Object.fromEntries(Array.from({ length: 26 }, (_, i) => [i + 1, genEpisodeComments('Neon Genesis Evangelion', i + 1)]))
    },
    'Time Weaver': {
        views: 18000000, likes: 1600000, commentCount: 89000, comments: ANIME_COMMENTS,
        episodes: 12,
        episodeComments: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, genEpisodeComments('Time Weaver', i + 1)]))
    },
};

// ── Public API ────────────────────────────────────────────────────────────────
export function getContentStats(title: string): ContentStats {
    const exact = contentStatsMap[title];
    if (exact) return exact;
    const v = seeded(title, 800000, 8000000);
    return {
        views: v,
        likes: Math.floor(v * 0.078),
        commentCount: Math.floor(v * 0.004),
        comments: DRAMA_COMMENTS,
    };
}

export function getEpisodeComments(title: string, episode: number): Comment[] {
    const stats = contentStatsMap[title];
    if (stats?.episodeComments?.[episode]) return stats.episodeComments[episode];
    return genEpisodeComments(title, episode);
}

export function getEpisodeStats(title: string, episode: number): { views: number; likes: number } {
    const base = getContentStats(title);
    const factor = seeded(title + episode, 60, 110) / 100;
    return {
        views: Math.floor(base.views * factor * 0.6),
        likes: Math.floor(base.likes * factor * 0.6),
    };
}

export function formatNumber(n: number): string {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(0) + 'K';
    return String(n);
}
