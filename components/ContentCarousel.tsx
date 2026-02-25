import React, { useRef, useState, useEffect, useCallback } from 'react';
import type { ContentItem } from '../types';
import ContentCard from './ContentCard';
import Icon from './Icon';

interface ContentCarouselProps {
  title: string;
  items: ContentItem[];
  onCardClick: (item: ContentItem) => void;
}

const ContentCarousel: React.FC<ContentCarouselProps> = ({ title, items, onCardClick }) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  // HOOKS MUST BE BEFORE ANY CONDITIONAL RETURN
  const checkScrollability = useCallback(() => {
    const el = scrollContainerRef.current;
    if (el) {
      const isAtEnd = el.scrollWidth - el.scrollLeft - el.clientWidth < 1;
      setCanScrollLeft(el.scrollLeft > 0);
      setCanScrollRight(!isAtEnd);
    }
  }, []);

  useEffect(() => {
    if (!items || items.length === 0) return;
    const el = scrollContainerRef.current;
    if (el) {
      checkScrollability();
      el.addEventListener('scroll', checkScrollability, { passive: true });
      window.addEventListener('resize', checkScrollability);
      const resizeObserver = new ResizeObserver(checkScrollability);
      resizeObserver.observe(el);
      return () => {
        el.removeEventListener('scroll', checkScrollability);
        window.removeEventListener('resize', checkScrollability);
        resizeObserver.unobserve(el);
      };
    }
  }, [items, checkScrollability]);

  if (!items || items.length === 0) {
    return null;
  }

  const scroll = (direction: 'left' | 'right') => {
    const el = scrollContainerRef.current;
    if (el) {
      const scrollAmount = el.clientWidth * 0.8;
      el.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  return (
    <section className="my-8 relative group/carousel">
      <h2 className="text-xl sm:text-2xl font-bold text-white mb-4 px-4 sm:px-6 lg:px-8">
        {title}
      </h2>
      <div
        ref={scrollContainerRef}
        className="flex overflow-x-auto space-x-4 sm:space-x-6 px-4 sm:px-6 lg:px-8 pb-4 scroll-smooth"
      >
        {items.map((item) => {
          if (!item || !item.id) return null;
          return (
            <div key={item.id} className="flex-shrink-0 w-36 sm:w-48 md:w-56">
              <ContentCard item={item} onClick={onCardClick} />
            </div>
          );
        })}
      </div>

      <div className="hidden md:block">
        {canScrollLeft && (
          <button
            onClick={() => scroll('left')}
            className="absolute top-1/2 left-0 -translate-y-[calc(50%-1rem)] z-20 w-12 h-[calc(100%-4rem)] bg-black/30 backdrop-blur-sm opacity-0 group-hover/carousel:opacity-100 hover:bg-black/60 transition-opacity duration-300 flex items-center justify-center rounded-r-lg"
            aria-label="Scroll left"
          >
            <Icon name="chevron-left" className="w-8 h-8 text-white" />
          </button>
        )}
        {canScrollRight && (
          <button
            onClick={() => scroll('right')}
            className="absolute top-1/2 right-0 -translate-y-[calc(50%-1rem)] z-20 w-12 h-[calc(100%-4rem)] bg-black/30 backdrop-blur-sm opacity-0 group-hover/carousel:opacity-100 hover:bg-black/60 transition-opacity duration-300 flex items-center justify-center rounded-l-lg"
            aria-label="Scroll right"
          >
            <Icon name="chevron-right" className="w-8 h-8 text-white" />
          </button>
        )}
      </div>
    </section>
  );
};

export default ContentCarousel;
