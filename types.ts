export interface ContentItem {
  id: number;
  title: string;
  year: number;
  rating: number;
  description: string;
  posterUrl: string;
  backdropUrl: string;
  genres: string[];
  cast: string[];
  director: string;
  type: 'movie' | 'series';
  category: 'trending' | 'latestMovies' | 'latestSeries' | 'action' | 'comedy' | 'horror' | 'romance' | 'anime';
  seasons?: number;
  trailerUrl?: string;
  last_position?: number;
  duration?: number;
}

export interface MovieData {
  trending: ContentItem[];
  latestMovies: ContentItem[];
  latestSeries: ContentItem[];
  action: ContentItem[];
  comedy: ContentItem[];
  horror: ContentItem[];
  romance: ContentItem[];
  trailers: ContentItem[];
  anime: ContentItem[];
  continueWatching?: ContentItem[];
}