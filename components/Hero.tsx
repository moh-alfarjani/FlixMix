import React, { useState, useEffect, useCallback } from 'react';
import type { ContentItem } from '../types';
import Icon from './Icon';

interface HeroProps {
  movies: ContentItem[];
  onMoreInfoClick: (movie: ContentItem) => void;
  onPlayClick: (movie: ContentItem) => void;
  autoRotate?: boolean;
}

const Hero: React.FC<HeroProps> = ({ movies, onMoreInfoClick, onPlayClick, autoRotate = true }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loadedBackdrops, setLoadedBackdrops] = useState<Record<number, string>>({});

  const goToNext = useCallback(() => {
    if (movies.length > 1) {
      setCurrentIndex((prevIndex) => (prevIndex === movies.length - 1 ? 0 : prevIndex + 1));
    }
  }, [movies.length]);

  useEffect(() => {
    if (movies.length > 1 && autoRotate) {
      const timer = setTimeout(goToNext, 7000); // Change slide every 7 seconds
      return () => clearTimeout(timer);
    }
  }, [currentIndex, movies.length, goToNext, autoRotate]);

  // Pre-load images and handle fallbacks efficiently
  useEffect(() => {
    let isMounted = true;
    movies.forEach(movie => {
      if (loadedBackdrops[movie.id]) return; // Already loaded

      const img = new Image();
      img.src = movie.backdropUrl;
      img.onload = () => {
        if (isMounted) {
          setLoadedBackdrops(prev => ({ ...prev, [movie.id]: movie.backdropUrl }));
        }
      };
      img.onerror = () => {
        if (isMounted) {
          console.warn(`Hero image failed for ${movie.title}. Falling back.`);
          // Use a default background or keep as is to allow CSS fallback
          setLoadedBackdrops(prev => ({ ...prev, [movie.id]: movie.backdropUrl }));
        }
      };
    });
    return () => { isMounted = false; };
  }, [movies, loadedBackdrops]);

  if (!movies || movies.length === 0) {
    return (
      <div className="relative h-[60vh] md:h-[80vh] w-full bg-gray-800 animate-pulse" />
    );
  }

  const currentMovie = movies[currentIndex];

  return (
    <div className="relative h-[60vh] md:h-[80vh] w-full overflow-hidden">
      {movies.map((movie, index) => {
        const bgUrl = loadedBackdrops[movie.id] || movie.backdropUrl;
        return (
          <div
            key={movie.id}
            className="absolute inset-0 w-full h-full transition-opacity duration-1000"
            style={{
              backgroundImage: `url(${bgUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              opacity: index === currentIndex ? 1 : 0,
              zIndex: index === currentIndex ? 10 : 1,
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/60 to-transparent" />
            <div className="relative z-20 flex flex-col justify-end h-full p-4 md:p-8 lg:p-12">
              <div
                className={`max-w-2xl text-white transition-all duration-700 ease-in-out ${index === currentIndex ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
                style={{ transitionDelay: index === currentIndex ? '200ms' : '0ms' }}
              >
                <h1 className="text-3xl md:text-5xl lg:text-6xl font-black mb-4 drop-shadow-lg">
                  {movie.title}
                </h1>
                <div className="flex items-center space-x-4 mb-4 text-sm md:text-base">
                  <div className="flex items-center space-x-1 text-yellow-400">
                    <Icon name="star" className="w-5 h-5" />
                    <span className="font-bold">{Number(movie.rating ?? 0).toFixed(1)}</span>
                  </div>
                  <span className="text-gray-300">{movie.year}</span>
                </div>
                <p className="text-sm md:text-base lg:text-lg mb-6 line-clamp-3 text-gray-200 drop-shadow-md">
                  {movie.description}
                </p>
                <div className="flex items-center space-x-4">
                  <button
                    onClick={() => onPlayClick(currentMovie)}
                    className="flex items-center justify-center bg-yellow-400 hover:bg-yellow-500 text-black font-bold py-2 px-6 rounded-full transition-transform hover:scale-105 duration-300">
                    <Icon name="play" className="w-5 h-5 mr-2" />
                    Play
                  </button>
                  <button
                    onClick={() => onMoreInfoClick(currentMovie)}
                    className="flex items-center justify-center bg-gray-600/70 hover:bg-gray-500/70 text-white font-bold py-2 px-6 rounded-full backdrop-blur-sm transition-transform hover:scale-105 duration-300"
                  >
                    <Icon name="info" className="w-5 h-5 mr-2" />
                    More Info
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
      {movies.length > 1 && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-30 flex space-x-2">
          {movies.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`w-2.5 h-2.5 rounded-full transition-colors duration-300 ${index === currentIndex ? 'bg-yellow-400' : 'bg-gray-500/70'}`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Hero;
