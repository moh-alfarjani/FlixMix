import React, { useState, useEffect } from 'react';
import { ContentItem } from '../../types';
import { getStoredContent, getHeroSettings, updateHeroBulk, updateHeroRotate, HeroItem } from '../../services/contentService';
import Icon from '../Icon';

const HERO_IMAGE_OPTIONS = [
    { name: 'Default (Poster)', value: '' },
    { name: 'Blind Seer', value: '/src/img/data/hero/BlindSeer.jpg' },
    { name: 'Daughter of Mumbai', value: '/src/img/data/hero/DaughterOfMumbai.jpg' },
    { name: 'Red Flower', value: '/src/img/data/hero/RedFlower.jpg' },
    { name: 'Time Weaver', value: '/src/img/data/hero/TimeWeaver.jpg' },
    { name: 'Whisper of the Ghost', value: '/src/img/data/hero/WhisperOfTheGhost.jpg' },
];

interface HeroManagementProps {
    onDataChange?: () => void;
}

const HeroManagement: React.FC<HeroManagementProps> = ({ onDataChange }) => {
    const [allContent, setAllContent] = useState<ContentItem[]>([]);
    const [heroItems, setHeroItems] = useState<Partial<HeroItem>[]>([]);
    const [autoRotate, setAutoRotate] = useState(true);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [notification, setNotification] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
    const notificationTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

    const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
        if (notificationTimer.current) clearTimeout(notificationTimer.current);
        setNotification({ message, type });
        notificationTimer.current = setTimeout(() => setNotification(null), 3000);
    };

    useEffect(() => {
        return () => {
            if (notificationTimer.current) clearTimeout(notificationTimer.current);
        };
    }, []);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const [content, heroData] = await Promise.all([
                    getStoredContent(),
                    getHeroSettings()
                ]);
                setAllContent(content);
                setHeroItems(heroData.items);
                setAutoRotate(heroData.autoRotate);
            } catch (err) {
                showNotification('Failed to load data', 'error');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const handleAddItem = (content: ContentItem) => {
        if (heroItems.length >= 5) {
            showNotification('Maximum 5 hero items allowed', 'error');
            return;
        }
        if (heroItems.find(item => item.content_id === content.id)) {
            showNotification('This item is already in the hero list', 'error');
            return;
        }
        setHeroItems([...heroItems, {
            content_id: content.id,
            title: content.title,
            posterUrl: content.posterUrl,
            custom_backdrop_url: '',
            display_order: heroItems.length
        }]);
        showNotification(`${content.title} added to Hero`);
    };

    const handleRemoveItem = (index: number) => {
        const item = heroItems[index];
        const newItems = [...heroItems];
        newItems.splice(index, 1);
        setHeroItems(newItems.map((item, i) => ({ ...item, display_order: i })));
        showNotification(`${item.title} removed from Hero`);
    };

    const handleUpdateItem = (index: number, updates: Partial<HeroItem>) => {
        const newItems = [...heroItems];
        newItems[index] = { ...newItems[index], ...updates };
        setHeroItems(newItems);
    };

    const handleMoveItem = (index: number, direction: 'up' | 'down') => {
        if (direction === 'up' && index === 0) return;
        if (direction === 'down' && index === heroItems.length - 1) return;

        const newItems = [...heroItems];
        const newIndex = direction === 'up' ? index - 1 : index + 1;
        [newItems[index], newItems[newIndex]] = [newItems[newIndex], newItems[index]];

        setHeroItems(newItems.map((item, i) => ({ ...item, display_order: i })));
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const results = await Promise.all([
                updateHeroBulk(heroItems.map((item, i) => ({
                    contentId: item.content_id,
                    customBackdropUrl: item.custom_backdrop_url,
                    displayOrder: i,
                    expiresAt: item.expires_at
                }))),
                updateHeroRotate(autoRotate)
            ]);

            if (results.every(s => s)) {
                showNotification('Hero settings saved successfully');
                if (onDataChange) onDataChange();
            } else {
                showNotification('Failed to save some settings', 'error');
            }
        } catch (err) {
            showNotification('An error occurred during save', 'error');
        } finally {
            setSaving(false);
        }
    };

    const filteredContent = allContent.filter(item =>
        item.title.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !heroItems.find(hi => hi.content_id === item.id)
    ).slice(0, 5);

    if (loading) return (
        <div className="flex flex-col items-center justify-center p-20">
            <div className="w-12 h-12 border-4 border-red-600/20 border-t-red-600 rounded-full animate-spin"></div>
            <p className="mt-4 text-gray-500 font-bold">Synchronizing Hero Settings...</p>
        </div>
    );

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Toast Notification */}
            {notification && (
                <div className={`fixed top-24 right-4 z-[100] px-6 py-3 rounded-xl shadow-2xl transform transition-all duration-500 flex items-center space-x-2 animate-slideInRight ${notification.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
                    <span className="text-lg">{notification.type === 'success' ? '✓' : '✕'}</span>
                    <span className="font-bold">{notification.message}</span>
                </div>
            )}
            <div className="bg-gray-800/40 backdrop-blur-xl p-8 rounded-2xl border border-gray-700 shadow-2xl">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h2 className="text-2xl font-bold text-white">Featured Hero Contents</h2>
                        <p className="text-gray-400 text-sm mt-1">Select up to 5 items to showcase on the home page</p>
                    </div>
                    <div className="flex items-center space-x-3 bg-gray-900/50 p-2 rounded-xl border border-gray-700">
                        <span className="text-sm font-bold text-gray-400 ml-2">Auto-Rotate</span>
                        <button
                            onClick={() => setAutoRotate(!autoRotate)}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${autoRotate ? 'bg-red-600' : 'bg-gray-700'}`}
                        >
                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${autoRotate ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                    </div>
                </div>

                <div className="space-y-4 mb-8">
                    {heroItems.map((item, index) => (
                        <div key={index} className="flex items-center space-x-4 bg-gray-900/40 p-4 rounded-xl border border-gray-700 group">
                            <div className="flex flex-col items-center space-y-1 text-gray-500">
                                <button onClick={() => handleMoveItem(index, 'up')} className="hover:text-white"><Icon name="chevron-up" className="w-4 h-4" /></button>
                                <span className="text-xs font-bold">{index + 1}</span>
                                <button onClick={() => handleMoveItem(index, 'down')} className="hover:text-white"><Icon name="chevron-down" className="w-4 h-4" /></button>
                            </div>

                            <img src={item.posterUrl} className="w-12 h-18 object-cover rounded-md border border-gray-700" alt="" />

                            <div className="flex-1 min-w-0">
                                <h3 className="text-white font-bold truncate">{item.title}</h3>
                                <div className="flex flex-wrap gap-4 mt-2">
                                    <div className="flex-1 min-w-[200px]">
                                        <label className="block text-[10px] uppercase font-black text-gray-500 mb-1">Backdrop Image</label>
                                        <select
                                            value={item.custom_backdrop_url || ''}
                                            onChange={(e) => handleUpdateItem(index, { custom_backdrop_url: e.target.value })}
                                            className="w-full bg-gray-800 border border-gray-700 rounded-xl text-sm text-white p-2.5 focus:ring-2 focus:ring-red-600/50 hover:border-red-600/30 transition-all duration-300 outline-none cursor-pointer"
                                        >
                                            {HERO_IMAGE_OPTIONS.map(opt => (
                                                <option key={opt.value} value={opt.value}>{opt.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="min-w-[150px]">
                                        <label className="block text-[10px] uppercase font-black text-gray-500 mb-1">Expires At (Optional)</label>
                                        <input
                                            type="datetime-local"
                                            value={item.expires_at ? new Date(item.expires_at).toISOString().slice(0, 16) : ''}
                                            onChange={(e) => handleUpdateItem(index, { expires_at: e.target.value })}
                                            className="w-full bg-gray-800 border border-gray-700 rounded-xl text-sm text-white p-2.5 focus:ring-2 focus:ring-red-600/50 hover:border-red-600/30 transition-all duration-300 outline-none"
                                        />
                                    </div>
                                </div>
                            </div>

                            <button
                                onClick={() => handleRemoveItem(index)}
                                className="p-2 text-gray-500 hover:text-red-500 transition-colors"
                            >
                                <Icon name="trash" className="w-5 h-5" />
                            </button>
                        </div>
                    ))}

                    {heroItems.length === 0 && (
                        <div className="text-center py-10 border-2 border-dashed border-gray-700 rounded-xl">
                            <p className="text-gray-500 font-bold">No hero items selected. Using Trending fallback.</p>
                        </div>
                    )}
                </div>

                <div className="border-t border-gray-700 pt-8">
                    <h3 className="text-white font-bold mb-4">Add More Items</h3>
                    <div className="relative mb-4">
                        <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                        <input
                            type="text"
                            placeholder="Search in library..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-gray-900/50 border border-gray-700 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder-gray-500 focus:ring-2 focus:ring-red-600/50 hover:border-red-600/30 transition-all duration-300 outline-none"
                        />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredContent.map(item => (
                            <div key={item.id} className="flex items-center space-x-3 bg-gray-900/40 p-3 rounded-xl border border-gray-700 hover:border-red-500/50 transition-colors group">
                                <img src={item.posterUrl} className="w-8 h-12 object-cover rounded-md" alt="" />
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-white truncate">{item.title}</p>
                                    <p className="text-[10px] text-gray-500">{item.year} • {item.type}</p>
                                </div>
                                <button
                                    onClick={() => handleAddItem(item)}
                                    className="p-1.5 bg-gray-800 rounded-lg text-gray-400 hover:bg-red-600 hover:text-white transition-all transform active:scale-90"
                                >
                                    <Icon name="plus" className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex justify-end mt-10">
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white px-10 py-3 rounded-xl font-bold transition-all shadow-lg shadow-red-900/30 flex items-center space-x-2"
                    >
                        {saving ? (
                            <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                        ) : (
                            <Icon name="check" className="w-5 h-5" />
                        )}
                        <span>{saving ? 'Saving...' : 'Save Hero Settings'}</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default HeroManagement;
