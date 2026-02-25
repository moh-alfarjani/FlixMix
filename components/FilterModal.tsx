import React, { useEffect } from 'react';
import { createPortal } from 'react-dom'; // SHIELD: Global Level Rendering
import Icon from './Icon';

interface FilterModalProps {
    isOpen: boolean;
    onClose: () => void;
    genres: string[];
    selectedGenre: string;
    onGenreChange: (genre: string) => void;
    selectedType: string;
    onTypeChange: (type: string) => void;
    sortOption: 'default' | 'rating' | 'year' | 'title';
    onSortChange: (option: 'default' | 'rating' | 'year' | 'title') => void;
    showTypeFilter?: boolean; // LOGIC SHIELD: Conditional Type Filtering
}

const FilterModal: React.FC<FilterModalProps> = ({
    isOpen, onClose, genres, selectedGenre, onGenreChange,
    selectedType, onTypeChange, sortOption, onSortChange,
    showTypeFilter = true
}) => {
    // LOGIC SHIELD: Scroll Lock (Visual Stability Guard)
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
            document.body.style.paddingRight = 'var(--scrollbar-width, 0px)'; // Prevent layout shift
        } else {
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
        }
        return () => {
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
        };
    }, [isOpen]);

    if (!isOpen) return null;

    // LOGIC SHIELD: Using createPortal to escape any stacking context limitations
    return createPortal(
        <div
            className="fixed inset-0 z-[99999] flex items-center justify-center p-2 sm:p-4 md:p-8 animate-fadeIn"
            onClick={onClose}
        >
            {/* Backdrop with ultra-premium blur (Deeper opacity for focus) */}
            <div className="absolute inset-0 bg-black/90 backdrop-blur-2xl transition-opacity duration-300"></div>

            {/* Modal Content - HARDENED RESPONSIVENESS AND POSITIONING */}
            <div
                className="relative w-full max-w-lg bg-gray-900/95 border border-white/10 rounded-[2rem] sm:rounded-[2.5rem] shadow-[0_0_80px_rgba(0,0,0,0.8)] backdrop-blur-3xl animate-scaleIn pointer-events-auto flex flex-col max-h-[90vh] group overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Decorative Elements (Pointer-Events set to none to ensure smooth interaction) */}
                <div className="absolute top-0 right-0 w-48 h-48 bg-red-600/15 rounded-full blur-[80px] -mr-20 -mt-20 group-hover:bg-red-600/25 transition-colors duration-1000 pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-yellow-500/10 rounded-full blur-[80px] -ml-20 -mb-20 group-hover:bg-yellow-500/15 transition-colors duration-1000 pointer-events-none"></div>

                {/* Header - Fixed & Premium with Integrated Separator */}
                <div className="flex items-center justify-between p-6 pb-5 relative z-10 flex-shrink-0 border-b border-white/5">
                    <div className="flex items-center gap-5">
                        <div className="w-1.5 h-10 bg-gradient-to-t from-red-600 via-red-500 to-red-400 rounded-full shadow-[0_0_25px_rgba(220,38,38,0.5)]"></div>
                        <div>
                            <h2 className="text-xl md:text-3xl font-extrabold text-white tracking-tight leading-none">Discovery Hub</h2>
                            <p className="text-[10px] text-gray-500 uppercase tracking-[0.3em] font-bold mt-1.5">Refine your exploration</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 hover:bg-red-600/20 border border-white/10 text-gray-400 hover:text-red-500 transition-all duration-500 group/close"
                        aria-label="Close Filters"
                    >
                        <Icon name="close" className="w-5 h-5 group-hover/close:rotate-90 transition-transform duration-500" />
                    </button>
                </div>

                {/* Filter Sections - Scrollable Area with Custom Scrollbar */}
                <style>{`
                    .custom-scroll::-webkit-scrollbar { width: 5px; }
                    .custom-scroll::-webkit-scrollbar-track { background: rgba(255, 255, 255, 0.02); border-radius: 10px; }
                    .custom-scroll::-webkit-scrollbar-thumb { background: rgba(220, 38, 38, 0.4); border-radius: 10px; border: 1px solid rgba(255,255,255,0.05); }
                    .custom-scroll::-webkit-scrollbar-thumb:hover { background: rgba(220, 38, 38, 0.7); }
                `}</style>
                <div className="flex-grow overflow-y-auto px-6 pt-0 pb-10 space-y-8 relative z-10 custom-scroll select-none">
                    {showTypeFilter && (
                        <div className="space-y-4 -mt-[-20px]">
                            <div className="flex items-center gap-3">
                                <span className="w-1 h-3 bg-red-600 rounded-full"></span>
                                <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.5em]">Content Architecture</label>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                {(['all', 'movie', 'series', 'anime'] as const).map(type => (
                                    <button
                                        key={type}
                                        onClick={() => onTypeChange(type)}
                                        className={`py-4 px-4 rounded-[1.25rem] text-[11px] font-black uppercase tracking-[0.2em] transition-all duration-500 border ${selectedType === type
                                            ? 'bg-red-600 border-red-500 text-white shadow-[0_0_30px_rgba(220,38,38,0.4)] scale-[1.05] z-10'
                                            : 'bg-white/5 border-white/5 text-gray-500 hover:border-white/20 hover:text-white hover:bg-white/[0.08] active:scale-95'
                                            }`}
                                    >
                                        {type === 'all' ? 'Omni View' : type}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Genres */}
                    <div className="space-y-5">
                        <div className="flex items-center gap-3">
                            <span className="w-1 h-4 bg-red-600 rounded-full"></span>
                            <label className="text-[11px] font-black text-white/40 uppercase tracking-[0.5em]">Tonal Preference</label>
                        </div>
                        <div className="relative group/sel">
                            <select
                                value={selectedGenre}
                                onChange={(e) => onGenreChange(e.target.value)}
                                className="w-full bg-white/5 border border-white/5 hover:border-red-600/30 rounded-[1.25rem] py-5 pl-7 pr-14 text-white text-sm font-black tracking-tight focus:ring-2 focus:ring-red-600 outline-none transition-all duration-500 appearance-none cursor-pointer"
                            >
                                {genres.map(genre => (
                                    <option key={genre} value={genre} className="bg-gray-950 text-white font-sans py-4">
                                        {genre === 'all' ? 'All Spectral Tones' : genre}
                                    </option>
                                ))}
                            </select>
                            <div className="absolute right-7 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500 group-hover/sel:text-red-500 group-hover/sel:translate-y-[-40%] transition-all duration-500">
                                <Icon name="chevron-down" className="w-6 h-6" />
                            </div>
                        </div>
                    </div>

                    {/* Sorting */}
                    <div className="space-y-5 pb-8">
                        <div className="flex items-center gap-3">
                            <span className="w-1 h-4 bg-red-600 rounded-full"></span>
                            <label className="text-[11px] font-black text-white/40 uppercase tracking-[0.5em]">Algorithmic Goal</label>
                        </div>
                        <div className="relative group/sel">
                            <select
                                value={sortOption}
                                onChange={(e) => onSortChange(e.target.value as any)}
                                className="w-full bg-white/5 border border-white/5 hover:border-red-600/30 rounded-[1.25rem] py-5 pl-7 pr-14 text-white text-sm font-black tracking-tight focus:ring-2 focus:ring-red-600 outline-none transition-all duration-500 appearance-none cursor-pointer"
                            >
                                <option value="default" className="bg-gray-950 text-white font-sans">System Standard (Recommended)</option>
                                <option value="rating" className="bg-gray-950 text-white font-sans">Prime Popularity Index (High → Low)</option>
                                <option value="year" className="bg-gray-950 text-white font-sans">Chronological Launch (Recent First)</option>
                                <option value="title" className="bg-gray-950 text-white font-sans">Linguistic Alphanumeric (A → Z)</option>
                            </select>
                            <div className="absolute right-7 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500 group-hover/sel:text-red-500 group-hover/sel:translate-y-[-40%] transition-all duration-500">
                                <Icon name="chevron-down" className="w-6 h-6" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer Action - Fixed & Cinematic */}
                <div className="p-8 pt-6 border-t border-white/5 relative z-10 flex-shrink-0">
                    <button
                        onClick={onClose}
                        className="w-full bg-white text-black hover:bg-red-600 hover:text-white py-5 rounded-[1.25rem] font-black text-[13px] uppercase tracking-[0.3em] transition-all duration-500 hover:scale-[1.02] active:scale-95 shadow-[0_20px_40px_rgba(255,255,255,0.05)] hover:shadow-[0_20px_40px_rgba(220,38,38,0.2)]"
                    >
                        Initiate Filter Sequence
                    </button>
                </div>
            </div>
        </div>,
        document.body // PORTAL TARGET: The ultimate escape from stacking contexts!
    );
};

export default FilterModal;
