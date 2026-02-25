import { ContentItem, MovieData } from '../types';
import { getToken } from './authService';

const API_URL = 'http://localhost:3001/api';
const BACKEND_URL = 'http://localhost:3001';
export const DEFAULT_AVATAR = '/src/img/data/user/admin.jpg';

export const normalizeImageUrl = (url: string | undefined): string => {
    if (!url) return '';
    if (url.startsWith('/uploads/')) return `${BACKEND_URL}${url}`;
    return url;
};

console.log("[ContentService] API_URL initialized:", API_URL);

const getHeaders = () => {
    const token = getToken();
    const headers: Record<string, string> = {
        'Content-Type': 'application/json'
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
};

// LOGIC SHIELD: Deep Forensic Normalization - Prevents system-wide crashes from malformed DB data
const normalizeContentItem = (item: any): ContentItem => {
    if (!item) return {} as ContentItem;

    // Title to local Hero Image mapping
    const heroImageMap: Record<string, string> = {
        'Blind Seer': '/src/img/data/hero/BlindSeer.jpg',
        'Daughter of Mumbai': '/src/img/data/hero/DaughterOfMumbai.jpg',
        'Red Flower': '/src/img/data/hero/RedFlower.jpg',
        'Whisper of the Ghost': '/src/img/data/hero/WhisperOfTheGhost.jpg',
        'Time Weaver': '/src/img/data/hero/TimeWeaver.jpg'
    };

    let backdropUrl = item.backdrop_url || item.backdropUrl || '';
    if (item.title && heroImageMap[item.title]) {
        backdropUrl = heroImageMap[item.title];
    }

    const isAnime = item.poster_url?.includes('/data/anime/') || item.posterUrl?.includes('/data/anime/');
    const isSerie = item.poster_url?.includes('/data/serie/') || item.posterUrl?.includes('/data/serie/');

    return {
        ...item,
        id: Number(item.id),
        title: String(item.title || 'Untitled'),
        rating: isNaN(Number(item.rating)) ? 0 : Number(item.rating),
        year: isNaN(Number(item.year)) ? new Date().getFullYear() : Number(item.year),
        genres: Array.isArray(item.genres) ? item.genres : [],
        cast: Array.isArray(item.cast) ? item.cast : (Array.isArray(item.cast_members) ? item.cast_members : []),
        type: (item.type === 'series' || isSerie) ? 'series' : 'movie',
        posterUrl: normalizeImageUrl(item.poster_url || item.posterUrl || ''),
        category: isAnime ? 'anime' : (item.category || ''),
        backdropUrl: normalizeImageUrl(backdropUrl),
        trailerUrl: item.trailer_url || item.trailerUrl || ''
    };
};

export const getStoredContent = async (): Promise<ContentItem[]> => {
    try {
        const response = await fetch(`${API_URL}/content`);
        if (!response.ok) throw new Error('Failed to fetch content');
        const items = await response.json();
        return items.map(normalizeContentItem);
    } catch (e) {
        console.error("Storage read error", e);
        return [];
    }
};

export const addContentItem = async (item: ContentItem): Promise<ContentItem | null> => {
    try {
        const response = await fetch(`${API_URL}/content`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(item),
        });
        if (!response.ok) return null;
        const newItem = await response.json();
        return normalizeContentItem(newItem);
    } catch (e) {
        console.error("Storage save error", e);
        return null;
    }
};

export const updateContentItem = async (updatedItem: ContentItem): Promise<boolean> => {
    try {
        const response = await fetch(`${API_URL}/content/${updatedItem.id}`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(updatedItem),
        });
        return response.ok;
    } catch (e) {
        console.error("Update error", e);
        return false;
    }
};

export const deleteContentItem = async (id: number): Promise<boolean> => {
    try {
        const response = await fetch(`${API_URL}/content/${id}`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return response.ok;
    } catch (e) {
        console.error("Delete error", e);
        return false;
    }
};

export const getMovieData = async (): Promise<MovieData> => {
    const allContent = await getStoredContent();
    const movieData: MovieData = {
        trending: [], latestMovies: [], latestSeries: [],
        action: [], comedy: [], horror: [], romance: [], trailers: [],
        anime: []
    };
    allContent.forEach(item => {
        // Strict classification based on data path
        const isAnime = item.posterUrl.includes('/data/anime/');
        const isMovie = item.posterUrl.includes('/data/movie/');
        const isSeries = item.posterUrl.includes('/data/serie/');

        // Add to primary category
        if (item.category && movieData[item.category as keyof MovieData]) {
            (movieData[item.category as keyof MovieData] as ContentItem[]).push(item);
        }

        // Cross-categorization for Anime
        if (isAnime && item.category !== 'anime') {
            movieData.anime.push(item);
        }

        if (item.trailerUrl && item.trailerUrl.trim()) {
            movieData.trailers.push(item);
        }
    });
    return movieData;
};

// --- Per-User List Management ---

export const getUserList = async (): Promise<ContentItem[]> => {
    if (!getToken()) return [];
    try {
        const response = await fetch(`${API_URL}/mylist`, {
            headers: getHeaders()
        });
        if (!response.ok) return [];
        const items = await response.json();
        return items.map(normalizeContentItem);
    } catch (e) {
        return [];
    }
};

export const addToUserList = async (contentId: number): Promise<boolean> => {
    if (!getToken()) return false;
    try {
        const response = await fetch(`${API_URL}/mylist`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ contentId }),
        });
        return response.ok;
    } catch (e) {
        return false;
    }
};

export const removeFromUserList = async (contentId: number): Promise<boolean> => {
    if (!getToken()) return false;
    try {
        const response = await fetch(`${API_URL}/mylist`, {
            method: 'DELETE',
            headers: getHeaders(),
            body: JSON.stringify({ contentId }),
        });
        return response.ok;
    } catch (e) {
        return false;
    }
};

// --- Watch Progress ---

export const getWatchProgress = async (contentId: number): Promise<{ last_position: number, duration: number }> => {
    if (!getToken()) return { last_position: 0, duration: 0 };
    try {
        const response = await fetch(`${API_URL}/progress/${contentId}`, {
            headers: getHeaders()
        });
        if (!response.ok) {
            console.warn(`[ContentService] Progress fetch failed for ${contentId}: ${response.status}`);
            return { last_position: 0, duration: 0 };
        }
        return await response.json();
    } catch (e) {
        console.error("[ContentService] Progress fetch network error", e);
        return { last_position: 0, duration: 0 };
    }
};

export const saveWatchProgress = async (contentId: number, lastPosition: number, duration: number): Promise<boolean> => {
    if (!getToken()) return false;
    try {
        const response = await fetch(`${API_URL}/progress`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ contentId, lastPosition, duration }),
        });

        if (!response.ok) {
            // Use warn instead of error to keep the console cleaner for 500s as requested
            console.warn(`[ContentService] Background progress skip (Server ${response.status})`);
            return false;
        }
        return true;
    } catch (e) {
        return false;
    }
};

export const getContinueWatchingList = async (): Promise<ContentItem[]> => {
    if (!getToken()) return [];
    try {
        const response = await fetch(`${API_URL}/continue-watching`, {
            headers: getHeaders()
        });
        if (!response.ok) return [];
        const items = await response.json();
        return items.map(normalizeContentItem);
    } catch (e) {
        return [];
    }
};

// --- Comments ---

export const getComments = async (contentId: number, episode?: number): Promise<any[]> => {
    try {
        let url = `${API_URL}/comments/${contentId}`;
        if (episode) {
            url += `?episode=${episode}`;
        }
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch comments');
        return await response.json();
    } catch (e: any) {
        console.error(`[ContentService] Error fetching comments for ID ${contentId}${episode ? ` (Ep ${episode})` : ''}:`, e);
        if (e.message?.includes('404')) {
            console.warn("[ContentService] 404 detected: The comment endpoint or content ID doesn't exist on the server.");
        }
        return [];
    }
};

export const postComment = async (contentId: number, text: string, episodeNumber?: number): Promise<any | null> => {
    if (!getToken()) return null;
    try {
        const response = await fetch(`${API_URL}/comments`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ contentId, text, episodeNumber }),
        });
        if (!response.ok) return null;
        return await response.json();
    } catch (e) {
        console.error("[ContentService] Error posting comment", e);
        return null;
    }
};

export const formatTimeAgo = (dateInput: string | Date | number): string => {
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return 'Recently';

    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 30) return 'Just now';
    if (diffInSeconds < 60) return `${diffInSeconds}s ago`;

    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;

    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;

    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;

    return date.toLocaleDateString();
};

// --- Hero management ---

export interface HeroItem extends ContentItem {
    hero_id: number;
    custom_backdrop_url?: string;
    display_order: number;
    expires_at?: string;
}

export interface HeroData {
    items: HeroItem[];
    autoRotate: boolean;
}

export const getHeroSettings = async (): Promise<HeroData> => {
    try {
        const response = await fetch(`${API_URL}/hero`);
        if (!response.ok) throw new Error('Failed to fetch hero settings');
        const data = await response.json();
        return {
            ...data,
            items: data.items.map((h: any) => ({
                ...h,
                customBackdropUrl: normalizeImageUrl(h.custom_backdrop_url)
            }))
        };
    } catch (err) {
        console.error('Error fetching hero settings:', err);
        return { items: [], autoRotate: true };
    }
};

export const uploadImage = async (file: File): Promise<string | null> => {
    const token = localStorage.getItem('token');
    const formData = new FormData();
    formData.append('image', file);

    try {
        const response = await fetch(`${API_URL}/upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        if (!response.ok) throw new Error('Upload failed');
        const data = await response.json();
        return data.url;
    } catch (err) {
        console.error('Image upload error:', err);
        return null;
    }
};

export const deleteImage = async (fileUrl: string): Promise<boolean> => {
    if (!fileUrl.startsWith('/uploads/')) return false;

    const token = localStorage.getItem('token');
    const filename = fileUrl.split('/').pop();

    try {
        const response = await fetch(`${API_URL}/upload/${filename}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        return response.ok;
    } catch (err) {
        console.error('Image delete error:', err);
        return false;
    }
};

export const updateHeroBulk = async (items: any[]): Promise<boolean> => {
    try {
        const response = await fetch(`${API_URL}/hero/bulk`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify({ items }),
        });
        return response.ok;
    } catch (e) {
        console.error("Hero bulk update error", e);
        return false;
    }
};

export const updateHeroRotate = async (autoRotate: boolean): Promise<boolean> => {
    try {
        const response = await fetch(`${API_URL}/hero/rotate`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify({ autoRotate }),
        });
        return response.ok;
    } catch (e) {
        console.error("Hero rotate update error", e);
        return false;
    }
};
