import React from 'react';
import type { ContentItem } from '../types';
import Icon from './Icon';

interface ContentCardProps {
  item: ContentItem;
  onClick: (item: ContentItem) => void;
}

const ContentCard: React.FC<ContentCardProps> = ({ item, onClick }) => {
  return (
    <div
      className="group cursor-pointer"
      onClick={() => onClick(item)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onClick(item)}
    >
      <div className="relative aspect-[2/3] rounded-lg overflow-hidden shadow-lg">
        <img
          src={item.posterUrl}
          alt={item.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            if (target.src !== '/src/img/data/BlindSeer.jpg') {
              target.src = '/src/img/data/BlindSeer.jpg';
            }
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 group-hover:bg-black/50 transition-all duration-300 flex items-center justify-center">
          <Icon name="play" className="w-12 h-12 text-white/80 opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform group-hover:scale-110" />
        </div>

        {item.last_position && item.duration && item.duration > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-600/50">
            <div
              className="h-full bg-red-600 transition-all duration-500"
              style={{ width: `${Math.min(100, (item.last_position / item.duration) * 100)}%` }}
            ></div>
          </div>
        )}

        <div className="absolute top-2 right-2 bg-black/50 backdrop-blur-sm rounded-full px-2 py-1 text-xs flex items-center space-x-1 text-yellow-300">
          <Icon name="star" className="w-3 h-3" />
          <span>{Number(item.rating ?? 0).toFixed(1)}</span>
        </div>
      </div>
      <div className="mt-2">
        <h3 className="text-white font-semibold text-sm truncate group-hover:text-yellow-400 transition-colors">
          {item.title}
        </h3>
        <p className="text-gray-400 text-xs">{item.year}</p>
      </div>
    </div>
  );
};

export default ContentCard;
