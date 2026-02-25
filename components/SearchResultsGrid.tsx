
import React, { useState, useMemo, useEffect } from 'react';
import type { ContentItem } from '../types';
import ContentCard from './ContentCard';
import Icon from './Icon';
import FilterModal from './FilterModal'; // NEW SHIELD: Advanced Filters

interface ContentGridProps {
    title: string;
    items: ContentItem[];
    onCardClick: (item: ContentItem) => void;
    emptyStateMessage?: string;
    showSearch?: boolean; // LOGIC SHIELD: Integrated Search Toggle
    showTypeFilter?: boolean; // LOGIC SHIELD: Integrated Type Filter Toggle
}

type SortOption = 'default' | 'rating' | 'year' | 'title';
type SortOrder = 'asc' | 'desc';
const ITEMS_PER_PAGE = 18;

const ContentGrid: React.FC<ContentGridProps> = ({
    title, items, onCardClick, emptyStateMessage = 'No content found.',
    showSearch = false, showTypeFilter = false
}) => {
    const [sortOption, setSortOption] = useState<SortOption>('default');
    const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
    const [selectedGenre, setSelectedGenre] = useState<string>('all');
    const [localSearch, setLocalSearch] = useState('');
    const [selectedType, setSelectedType] = useState<string>('all');
    const [isFilterOpen, setIsFilterOpen] = useState(false); // MODAL SHIELD
    const [currentPage, setCurrentPage] = useState(1);

    const genres = useMemo(() => {
        const allGenres = new Set<string>();
        items.forEach(item => {
            (item.genres || []).forEach(genre => allGenres.add(genre));
        });
        return ['all', ...Array.from(allGenres).sort()];
    }, [items]);

    const displayedItems = useMemo(() => {
        let filtered = [...items];

        // 1. Local Search Filter
        if (showSearch && localSearch.trim()) {
            filtered = filtered.filter(item =>
                item.title.toLowerCase().includes(localSearch.toLowerCase())
            );
        }

        // 2. Type Filter Logic
        if (showTypeFilter && selectedType !== 'all') {
            filtered = filtered.filter(item => {
                const isAnime = item.category === 'anime';
                const isMovie = item.type === 'movie' && !isAnime;
                const isSeries = item.type === 'series' && !isAnime;

                if (selectedType === 'movie') return isMovie;
                if (selectedType === 'series') return isSeries;
                if (selectedType === 'anime') return isAnime;
                return true;
            });
        }

        // 3. Genre Filter
        if (selectedGenre !== 'all') {
            filtered = filtered.filter(item => (item.genres || []).includes(selectedGenre));
        }

        const sorted = [...filtered].sort((a, b) => {
            let comparison = 0;
            switch (sortOption) {
                case 'rating':
                    comparison = b.rating - a.rating;
                    break;
                case 'year':
                    comparison = b.year - a.year;
                    break;
                case 'title':
                    comparison = a.title.localeCompare(b.title);
                    break;
                default:
                    return 0;
            }
            return sortOrder === 'desc' ? comparison : -comparison;
        });

        if (sortOption === 'default' && sortOrder === 'asc') {
            return [...filtered].reverse();
        }

        return sorted;
    }, [items, sortOption, selectedGenre, sortOrder, localSearch, selectedType, showSearch, showTypeFilter]);

    // LOGIC SHIELD: Reset to Page 1 when filters or state change to prevent empty views
    useEffect(() => {
        setCurrentPage(1);
    }, [sortOption, selectedGenre, sortOrder, localSearch, selectedType]);

    const totalPages = Math.ceil(displayedItems.length / ITEMS_PER_PAGE);
    const paginatedItems = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE;
        return displayedItems.slice(start, start + ITEMS_PER_PAGE);
    }, [displayedItems, currentPage]);

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const toggleSortOrder = () => {
        setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    };

    return (
        <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 min-h-[50vh]">
            {/* LOGIC SHIELD: Unified Header with Order-Sensitive Controls */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-12 border-b border-white/5 pb-10">
                <div className="flex items-center gap-5">
                    <div className="w-1.5 h-10 bg-gradient-to-t from-red-600 via-red-500 to-red-400 rounded-full shadow-[0_0_25px_rgba(220,38,38,0.5)]"></div>
                    <h2 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
                        {title}
                    </h2>
                </div>

                {items.length > 0 && (
                    <div className="flex flex-col md:flex-row items-center gap-4">
                        {/* 1. Global Search - Leftmost in desktop */}
                        <div className="relative w-full md:w-80 group">
                            <input
                                type="text"
                                placeholder={`Search ${title.toLowerCase()}...`}
                                value={localSearch}
                                onChange={(e) => setLocalSearch(e.target.value)}
                                className="w-full bg-gray-950/40 border border-white/10 rounded-2xl py-3.5 pl-12 pr-4 text-white text-sm focus:ring-2 focus:ring-red-600 focus:border-red-600 outline-none transition-all backdrop-blur-md placeholder:text-gray-600"
                            />
                            <Icon name="search" className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-focus-within:text-red-500 transition-colors" />
                        </div>

                        <div className="flex items-center gap-3 w-full md:w-auto">
                            {/* 2. Gear/Settings Trigger - Middle */}
                            <button
                                onClick={() => setIsFilterOpen(true)}
                                className={`flex items-center justify-center min-w-[50px] h-[50px] bg-gray-950/40 border rounded-2xl transition-all duration-300 group
                                    ${isFilterOpen ? 'border-red-600 shadow-lg shadow-red-900/20 text-red-500' : 'border-white/10 text-gray-400 hover:border-white/30 hover:text-white'}
                                `}
                                title="Advanced Filters"
                            >
                                <Icon name="settings" className="w-6 h-6 group-hover:rotate-90 transition-transform duration-500" />
                            </button>

                            {/* 3. Sort Direction Arrows - Rightmost */}
                            <button
                                onClick={toggleSortOrder}
                                className={`flex items-center justify-center min-w-[50px] h-[50px] bg-gray-950/40 border rounded-2xl transition-all duration-300
                                    ${sortOrder === 'asc' ? 'border-yellow-600/50 text-yellow-500' : 'border-red-600/50 text-red-500'}
                                    hover:border-white/30
                                `}
                                title={sortOrder === 'asc' ? 'Switch to Descending' : 'Switch to Ascending'}
                            >
                                <Icon
                                    name={sortOrder === 'asc' ? 'chevron-up' : 'chevron-down'}
                                    className="w-6 h-6"
                                />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Filter Modal Shield */}
            <FilterModal
                isOpen={isFilterOpen}
                onClose={() => setIsFilterOpen(false)}
                genres={genres}
                selectedGenre={selectedGenre}
                onGenreChange={setSelectedGenre}
                selectedType={selectedType}
                onTypeChange={setSelectedType}
                sortOption={sortOption}
                onSortChange={setSortOption}
                showTypeFilter={showTypeFilter}
            />

            {paginatedItems.length > 0 ? (
                <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6 animate-fadeIn">
                        {paginatedItems.map((item) => (
                            <ContentCard key={item.id} item={item} onClick={onCardClick} />
                        ))}
                    </div>

                    {/* PREMIUM PAGINATION UI */}
                    {totalPages > 1 && (
                        <div className="mt-20 flex flex-col items-center gap-6 animate-fadeIn">
                            <div className="flex items-center gap-2 p-1.5 bg-gray-950/40 backdrop-blur-md border border-white/5 rounded-2xl">
                                <button
                                    disabled={currentPage === 1}
                                    onClick={() => handlePageChange(currentPage - 1)}
                                    className="flex items-center justify-center w-11 h-11 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 disabled:opacity-20 disabled:hover:bg-transparent transition-all"
                                >
                                    <Icon name="chevron-left" className="w-5 h-5" />
                                </button>

                                <div className="flex items-center gap-1 px-2">
                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                                        // Dynamic paging logic for large page counts
                                        if (
                                            totalPages > 7 &&
                                            page !== 1 &&
                                            page !== totalPages &&
                                            Math.abs(page - currentPage) > 1
                                        ) {
                                            if (page === 2 || page === totalPages - 1) {
                                                return <span key={page} className="text-gray-600 px-1">...</span>;
                                            }
                                            return null;
                                        }

                                        return (
                                            <button
                                                key={page}
                                                onClick={() => handlePageChange(page)}
                                                className={`min-w-[44px] h-11 px-3 rounded-xl font-bold text-sm transition-all duration-300
                                                    ${currentPage === page
                                                        ? 'bg-red-600 text-white shadow-lg shadow-red-900/40 scale-110'
                                                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                                                    }
                                                `}
                                            >
                                                {page}
                                            </button>
                                        );
                                    })}
                                </div>

                                <button
                                    disabled={currentPage === totalPages}
                                    onClick={() => handlePageChange(currentPage + 1)}
                                    className="flex items-center justify-center w-11 h-11 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 disabled:opacity-20 disabled:hover:bg-transparent transition-all"
                                >
                                    <Icon name="chevron-right" className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="text-gray-500 text-xs font-bold tracking-widest uppercase opacity-40">
                                Page {currentPage} of {totalPages} • {items.length} Total Titles
                            </div>
                        </div>
                    )}
                </>
            ) : (
                <div className="flex flex-col items-center justify-center p-20 bg-gray-900/20 border border-dashed border-white/5 rounded-[2.5rem] animate-fadeIn">
                    <Icon name="search" className="w-16 h-16 text-gray-800 mb-6 opacity-20" />
                    <h2 className="text-xl font-bold text-gray-400">No matching content</h2>
                    <p className="text-gray-600 text-sm mt-2">Adjust your advanced filters and try again.</p>
                </div>
            )}
        </section>
    );
};

export default ContentGrid;
