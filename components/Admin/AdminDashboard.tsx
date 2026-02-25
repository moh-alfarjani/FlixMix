import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ContentItem } from '../../types';
import { getStoredContent, addContentItem, updateContentItem, deleteContentItem } from '../../services/contentService';
import MovieForm from './MovieForm';
import HeroManagement from './HeroManagement';
import Icon from '../Icon';

interface AdminDashboardProps {
    onDataChange?: () => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ onDataChange }) => {
    const [content, setContent] = useState<ContentItem[]>([]);
    const [isEditing, setIsEditing] = useState(false);
    const [editingItem, setEditingItem] = useState<ContentItem | null>(null);
    const [notification, setNotification] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
    const [activeTab, setActiveTab] = useState<'content' | 'hero'>('content');
    const [currentPage, setCurrentPage] = useState(1);
    const [showBackToTop, setShowBackToTop] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [typeFilter, setTypeFilter] = useState<'all' | 'movie' | 'series' | 'anime'>('all');
    const [genreFilter, setGenreFilter] = useState('all');
    const itemsPerPage = 30;

    const notificationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        refreshContent();

        const handleScroll = () => {
            setShowBackToTop(window.scrollY > 400);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        return () => {
            if (notificationTimer.current) clearTimeout(notificationTimer.current);
        };
    }, []);

    const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
        if (notificationTimer.current) clearTimeout(notificationTimer.current);
        setNotification({ message, type });
        notificationTimer.current = setTimeout(() => setNotification(null), 3000);
    };

    const refreshContent = async () => {
        const data = await getStoredContent();
        setContent(data);
    };

    const handleAddClick = () => {
        setEditingItem(null);
        setIsEditing(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleEditClick = (item: ContentItem) => {
        setEditingItem(item);
        setIsEditing(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDeleteClick = async (id: number) => {
        if (window.confirm('Are you sure you want to delete this item?')) {
            const success = await deleteContentItem(id);
            if (success) {
                showNotification('Item deleted successfully');
                const newData = await getStoredContent();
                setContent(newData);

                // Logic Shield: Handle Pagination Overflow
                const newTotalPages = Math.ceil(newData.length / itemsPerPage);
                if (currentPage > newTotalPages && newTotalPages > 0) {
                    setCurrentPage(newTotalPages);
                }
                if (onDataChange) onDataChange();
            } else {
                showNotification('Failed to delete item', 'error');
            }
        }
    };

    const handleFormSubmit = async (data: ContentItem) => {
        let success = false;
        try {
            if (editingItem) {
                success = await updateContentItem(data);
                if (success) showNotification('Item updated successfully');
            } else {
                const res = await addContentItem(data);
                success = !!res;
                if (success) showNotification('Item added successfully');
            }
        } catch (err) {
            success = false;
        }

        if (success) {
            setIsEditing(false);
            refreshContent();
            if (onDataChange) onDataChange();
        } else {
            showNotification('Failed to save changes', 'error');
        }
    };

    const categories = useMemo(() => {
        const cats = new Set<string>();
        content.forEach(item => {
            if (item.category) cats.add(item.category);
        });
        return ['all', ...Array.from(cats)].sort();
    }, [content]);

    const filteredContent = content.filter(item => {
        const matchesSearch = item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.description.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = typeFilter === 'all'
            ? true
            : (typeFilter === 'anime' ? item.category === 'anime' : item.type === typeFilter);
        const matchesGenre = genreFilter === 'all' || item.category === genreFilter;
        return matchesSearch && matchesType && matchesGenre;
    });

    const totalPages = Math.ceil(filteredContent.length / itemsPerPage);
    const paginatedContent = filteredContent.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    return (
        <div className="container mx-auto px-4 py-8 min-h-screen pb-24">
            {/* Toast Notification */}
            {notification && (
                <div className={`fixed top-24 right-4 z-[100] px-6 py-3 rounded-xl shadow-2xl transform transition-all duration-500 animate-slideInRight flex items-center space-x-2 ${notification.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
                    <span className="text-lg">{notification.type === 'success' ? '✓' : '✕'}</span>
                    <span className="font-bold">{notification.message}</span>
                </div>
            )}

            {/* Back to Top Button */}
            {showBackToTop && (
                <button
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="fixed bottom-8 right-8 z-50 bg-red-600 hover:bg-red-700 text-white w-12 h-12 rounded-full shadow-2xl flex items-center justify-center transition-all animate-fadeIn transform active:scale-90"
                >
                    <span className="text-xl">↑</span>
                </button>
            )}

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
                <div>
                    <h1 className="text-4xl font-extrabold text-white flex items-center tracking-tight">
                        <span className="bg-red-600 w-2 h-10 mr-4 rounded-full shadow-[0_0_20px_rgba(220,38,38,0.5)]"></span>
                        Admin Panel
                    </h1>
                    <div className="flex items-center mt-6 relative">
                        <div className="flex space-x-8">
                            <button
                                onClick={() => { setActiveTab('content'); setIsEditing(false); setCurrentPage(1); }}
                                className={`relative pb-3 text-sm font-bold transition-all ${activeTab === 'content' ? 'text-white' : 'text-gray-500 hover:text-gray-300'}`}
                            >
                                <div className="flex items-center space-x-2">
                                    <span>Library</span>
                                    <span className={`px-2 py-0.5 rounded-md text-[10px] ${activeTab === 'content' ? 'bg-red-600/20 text-red-500 border border-red-500/20' : 'bg-gray-800 text-gray-500'}`}>
                                        {content.length}
                                    </span>
                                </div>
                                {activeTab === 'content' && <div className="absolute bottom-0 left-0 w-full h-1 bg-red-600 rounded-full animate-fadeIn" />}
                            </button>
                            <button
                                onClick={() => { setActiveTab('hero'); setIsEditing(false); }}
                                className={`relative pb-3 text-sm font-bold transition-all ${activeTab === 'hero' ? 'text-white' : 'text-gray-500 hover:text-gray-300'}`}
                            >
                                <div className="flex items-center space-x-2">
                                    <span>Hero Management</span>
                                </div>
                                {activeTab === 'hero' && <div className="absolute bottom-0 left-0 w-full h-1 bg-red-600 rounded-full animate-fadeIn" />}
                            </button>
                        </div>
                        <div className="absolute bottom-0 left-0 w-[400px] h-[1px] bg-gray-800 -z-10" />
                    </div>
                </div>
                <div className="flex space-x-3 w-full md:w-auto">
                    {activeTab === 'content' && !isEditing && (
                        <button
                            onClick={handleAddClick}
                            className="flex-1 md:flex-none bg-red-600 hover:bg-red-700 text-white px-8 py-3 rounded-xl font-bold transition-all transform active:scale-95 shadow-lg shadow-red-900/30 flex items-center justify-center space-x-2"
                        >
                            <span className="text-xl">+</span>
                            <span>Create New Item</span>
                        </button>
                    )}
                </div>
            </div>

            {activeTab === 'hero' ? (
                <HeroManagement onDataChange={onDataChange} />
            ) : isEditing ? (
                <MovieForm
                    initialData={editingItem}
                    onSubmit={handleFormSubmit}
                    onCancel={() => setIsEditing(false)}
                />
            ) : (
                <div className="space-y-6">
                    {/* Filters Section */}
                    <div className="bg-gray-800/20 backdrop-blur-xl p-4 rounded-2xl border border-gray-700/50 flex flex-col md:flex-row gap-4 items-center">
                        <div className="relative flex-1 w-full">
                            <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                            <input
                                type="text"
                                placeholder="Search by title or description..."
                                value={searchTerm}
                                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                                className="w-full bg-gray-900/50 border border-gray-700 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder-gray-500 focus:ring-2 focus:ring-red-600/50 hover:border-red-600/30 transition-all duration-300 outline-none"
                            />
                        </div>
                        <div className="flex p-1 bg-gray-900/50 rounded-xl border border-gray-700 font-bold overflow-hidden">
                            {(['all', 'movie', 'series', 'anime'] as const).map((type) => (
                                <button
                                    key={type}
                                    onClick={() => { setTypeFilter(type); setCurrentPage(1); }}
                                    className={`px-6 py-1.5 rounded-lg text-xs capitalize transition-all ${typeFilter === type ? 'bg-red-600 text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
                                >
                                    {type}
                                </button>
                            ))}
                        </div>
                        <div className="relative w-full md:w-auto">
                            <select
                                value={genreFilter}
                                onChange={(e) => { setGenreFilter(e.target.value); setCurrentPage(1); }}
                                className="w-full md:w-48 bg-gray-900/50 border border-gray-700 rounded-xl px-4 py-2.5 text-white capitalize font-bold appearance-none focus:ring-2 focus:ring-red-600/50 hover:border-red-600/30 transition-all duration-300 outline-none cursor-pointer"
                            >
                                {categories.map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">▼</div>
                        </div>
                    </div>

                    <div className="bg-gray-800/40 backdrop-blur-xl rounded-2xl overflow-hidden border border-gray-700 shadow-2xl">
                        <div className="overflow-x-auto overflow-y-hidden">
                            <table className="w-full text-left min-w-[700px]">
                                <thead>
                                    <tr className="bg-gray-900/50 text-gray-400 uppercase text-[10px] font-black tracking-[0.2em]">
                                        <th className="px-8 py-5 border-b border-gray-700">Content</th>
                                        <th className="px-6 py-5 border-b border-gray-700">Classification</th>
                                        <th className="px-6 py-5 border-b border-gray-700 text-center">Year</th>
                                        <th className="px-6 py-5 border-b border-gray-700 text-center">Rating</th>
                                        <th className="px-8 py-5 border-b border-gray-700 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-700/30 font-inter">
                                    {paginatedContent.map((item) => (
                                        <tr key={item.id} className="hover:bg-white/[0.02] transition-colors group">
                                            <td className="px-8 py-6">
                                                <div className="flex items-center space-x-4">
                                                    <div className="w-12 h-16 bg-gray-800 rounded-lg overflow-hidden flex-shrink-0 border border-gray-700 shadow-md transform transition-transform group-hover:scale-105">
                                                        <img src={item.posterUrl} alt={item.title} className="w-full h-full object-cover" />
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-white group-hover:text-red-500 transition-colors text-lg">{item.title}</div>
                                                        <div className="text-[10px] text-gray-500 font-bold uppercase mt-1 tracking-wider bg-gray-800/50 inline-block px-2 py-0.5 rounded-md">{item.category}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-6">
                                                <span className={`px-4 py-1.5 rounded-lg text-xs font-bold tracking-tight uppercase ${item.type === 'movie' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'}`}>
                                                    {item.type}
                                                </span>
                                            </td>
                                            <td className="px-6 py-6 text-center text-sm font-semibold text-gray-400 tracking-tighter">{item.year}</td>
                                            <td className="px-6 py-6 text-center">
                                                <div className="inline-flex items-center space-x-1.5 bg-yellow-500/10 px-3 py-1.5 rounded-xl border border-yellow-500/10">
                                                    <span className="text-yellow-500 text-xs shadow-[0_0_10px_rgba(234,179,8,0.3)]">★</span>
                                                    <span className="text-yellow-500 text-sm font-black">{item.rating}</span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6 text-right">
                                                <div className="flex justify-end space-x-3 opacity-60 group-hover:opacity-100 transition-opacity">
                                                    <button
                                                        onClick={() => handleEditClick(item)}
                                                        className="w-10 h-10 flex items-center justify-center rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition-all active:scale-90 border border-gray-700"
                                                        title="Edit"
                                                    >
                                                        ✎
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteClick(item.id)}
                                                        className="w-10 h-10 flex items-center justify-center rounded-xl bg-red-500/10 hover:bg-red-600 text-red-500 hover:text-white transition-all active:scale-90 border border-red-500/20"
                                                        title="Delete"
                                                    >
                                                        🗑
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {paginatedContent.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="px-8 py-32 text-center">
                                                <div className="flex flex-col items-center justify-center text-gray-600">
                                                    <div className="text-7xl mb-6 opacity-10 grayscale">🔍</div>
                                                    <p className="text-xl font-bold text-gray-400">No results found</p>
                                                    <p className="text-sm mt-2 text-gray-600 max-w-xs">Try adjusting your search or filters to find what you're looking for.</p>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex justify-between items-center bg-gray-800/20 p-4 rounded-2xl border border-gray-700/50">
                            <button
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="px-6 py-2 rounded-xl bg-gray-800 text-gray-400 disabled:opacity-20 hover:text-white transition-all font-bold border border-gray-700"
                            >
                                Previous
                            </button>
                            <div className="flex items-center space-x-2">
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                                    <button
                                        key={page}
                                        onClick={() => { setCurrentPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                        className={`w-10 h-10 rounded-xl font-bold transition-all ${currentPage === page ? 'bg-red-600 text-white shadow-lg shadow-red-900/30' : 'text-gray-500 hover:bg-gray-800'}`}
                                    >
                                        {page}
                                    </button>
                                ))}
                            </div>
                            <button
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                className="px-6 py-2 rounded-xl bg-gray-800 text-gray-400 disabled:opacity-20 hover:text-white transition-all font-bold border border-gray-700"
                            >
                                Next
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;
