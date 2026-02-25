import React, { useState, useEffect } from 'react';
import { ContentItem } from '../../types';
import Icon from '../Icon';
import { getStoredContent, addContentItem, updateContentItem, deleteContentItem, uploadImage, deleteImage } from '../../services/contentService';

interface MovieFormProps {
    initialData?: ContentItem | null;
    onSubmit: (data: ContentItem) => void;
    onCancel: () => void;
}

const MovieForm: React.FC<MovieFormProps> = ({ initialData, onSubmit, onCancel }) => {
    const [formData, setFormData] = useState<Partial<ContentItem>>({
        title: '',
        year: new Date().getFullYear(),
        rating: 0,
        description: '',
        posterUrl: '',
        backdropUrl: '',
        genres: [],
        cast: [],
        director: '',
        type: 'movie',
        category: 'trending',
        seasons: 1,
        trailerUrl: ''
    });

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [uploadMode, setUploadMode] = useState<{ poster: 'url' | 'file', backdrop: 'url' | 'file' }>({
        poster: 'url',
        backdrop: 'url'
    });
    const [uploading, setUploading] = useState<{ poster: boolean, backdrop: boolean }>({
        poster: false,
        backdrop: false
    });

    useEffect(() => {
        if (initialData) {
            setFormData(initialData);
        }
    }, [initialData]);

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'poster' | 'backdrop') => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(prev => ({ ...prev, [type]: true }));
        const url = await uploadImage(file);
        setUploading(prev => ({ ...prev, [type]: false }));

        if (url) {
            setFormData(prev => ({ ...prev, [type === 'poster' ? 'posterUrl' : 'backdropUrl']: url }));
        }
    };

    const handleClearImage = async (type: 'poster' | 'backdrop') => {
        const url = type === 'poster' ? formData.posterUrl : formData.backdropUrl;
        if (url && url.startsWith('/uploads/')) {
            await deleteImage(url);
        }
        setFormData(prev => ({ ...prev, [type === 'poster' ? 'posterUrl' : 'backdropUrl']: '' }));
    };

    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!formData.title?.trim()) newErrors.title = 'Title is required';
        if (!formData.posterUrl?.trim()) newErrors.posterUrl = 'Poster image is required';

        const urlPattern = /^(https?:\/\/|\/uploads\/)/;
        if (formData.posterUrl && !urlPattern.test(formData.posterUrl)) {
            newErrors.posterUrl = 'Must be a valid URL or local upload';
        }
        if (formData.backdropUrl && formData.backdropUrl.trim() !== '' && !urlPattern.test(formData.backdropUrl)) {
            newErrors.backdropUrl = 'Must be a valid URL or local upload';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: name === 'year' || name === 'rating' || name === 'seasons' ? Number(value) : value
        }));
        if (errors[name]) {
            setErrors(prev => {
                const next = { ...prev };
                delete next[name];
                return next;
            });
        }
    };

    const handleArrayChange = (name: 'genres' | 'cast', value: string) => {
        setFormData(prev => ({
            ...prev,
            [name]: value.split(',').map(item => item.trim()).filter(i => i !== '')
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (validate()) {
            const submissionData = { ...formData };
            if (!initialData) {
                // Let backend handle ID generation
                delete submissionData.id;
            }
            onSubmit(submissionData as ContentItem);
        }
    };

    const inputClasses = (name: string) => `w-full bg-gray-900/40 border ${errors[name] ? 'border-red-500' : 'border-gray-700'} rounded-xl p-3 text-white placeholder:text-gray-600 focus:ring-2 focus:ring-red-600/50 hover:border-red-600/30 transition-all duration-300 outline-none`;

    return (
        <div className="relative bg-gray-800/90 backdrop-blur-xl p-6 sm:p-10 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.6)] max-w-3xl mx-auto border border-white/5 animate-fadeIn">
            <button
                onClick={onCancel}
                className="absolute top-5 right-5 text-gray-500 hover:text-white hover:rotate-90 transition-all duration-300 p-2 z-10"
            >
                <Icon name="close" className="w-6 h-6" />
            </button>

            <div className="flex items-center mb-8">
                <h2 className="text-2xl font-black text-white flex items-center tracking-tight">
                    <span className="w-1.5 h-8 bg-red-600 mr-4 rounded-full shadow-[0_0_15px_rgba(220,38,38,0.5)]"></span>
                    {initialData ? 'Edit Content' : 'Add New Content'}
                </h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Title *</label>
                        <input
                            type="text"
                            name="title"
                            value={formData.title}
                            onChange={handleChange}
                            placeholder="e.g. Breaking Bad"
                            className={inputClasses('title')}
                        />
                        {errors.title && <p className="text-red-500 text-[10px] font-bold mt-1 ml-1">{errors.title}</p>}
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Type</label>
                        <select
                            name="type"
                            value={formData.type}
                            onChange={handleChange}
                            className={inputClasses('type')}
                        >
                            <option value="movie">Movie</option>
                            <option value="series">Series</option>
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Year</label>
                        <input
                            type="number"
                            name="year"
                            value={formData.year}
                            onChange={handleChange}
                            className={inputClasses('year')}
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Rating</label>
                        <input
                            type="number"
                            step="0.1"
                            name="rating"
                            value={formData.rating}
                            onChange={handleChange}
                            min="0"
                            max="10"
                            className={inputClasses('rating')}
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Category</label>
                        <select
                            name="category"
                            value={formData.category}
                            onChange={handleChange}
                            className={inputClasses('category')}
                        >
                            <option value="trending">Trending</option>
                            <option value="latestMovies">Latest Movies</option>
                            <option value="latestSeries">Latest Series</option>
                            <option value="action">Action</option>
                            <option value="comedy">Comedy</option>
                            <option value="horror">Horror</option>
                            <option value="romance">Romance</option>
                            <option value="anime">Anime</option>
                        </select>
                    </div>
                </div>

                <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Description</label>
                    <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleChange}
                        rows={4}
                        placeholder="Write a brief overview..."
                        className={inputClasses('description')}
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Poster Section */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Poster Image *</label>
                            <div className="flex bg-gray-950 p-1 rounded-lg border border-gray-700">
                                <button
                                    type="button"
                                    onClick={() => setUploadMode(prev => ({ ...prev, poster: 'url' }))}
                                    className={`px-3 py-1 text-[9px] font-black uppercase rounded-md transition-all ${uploadMode.poster === 'url' ? 'bg-red-600 text-white' : 'text-gray-500 hover:text-gray-300'}`}
                                >URL</button>
                                <button
                                    type="button"
                                    onClick={() => setUploadMode(prev => ({ ...prev, poster: 'file' }))}
                                    className={`px-3 py-1 text-[9px] font-black uppercase rounded-md transition-all ${uploadMode.poster === 'file' ? 'bg-red-600 text-white' : 'text-gray-500 hover:text-gray-300'}`}
                                >UPLOAD</button>
                            </div>
                        </div>

                        {uploadMode.poster === 'url' ? (
                            <input
                                type="text"
                                name="posterUrl"
                                value={formData.posterUrl}
                                onChange={handleChange}
                                placeholder="https://image-source.com/..."
                                className={inputClasses('posterUrl')}
                            />
                        ) : (
                            <div className="relative group">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handleFileUpload(e, 'poster')}
                                    className="hidden"
                                    id="poster-upload"
                                />
                                <label
                                    htmlFor="poster-upload"
                                    className={`flex flex-col items-center justify-center border-2 border-dashed ${errors.posterUrl ? 'border-red-500' : 'border-gray-700'} hover:border-red-600/50 rounded-xl p-4 cursor-pointer transition-all bg-gray-900/40 group-hover:bg-gray-900/60`}
                                >
                                    {uploading.poster ? (
                                        <div className="w-6 h-6 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                                    ) : formData.posterUrl ? (
                                        <div className="flex items-center justify-between w-full px-2">
                                            <div className="flex items-center space-x-2 text-green-500">
                                                <Icon name="check" className="w-5 h-5" />
                                                <span className="text-xs font-bold">Image Loaded</span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={(e) => { e.preventDefault(); handleClearImage('poster'); }}
                                                className="p-1.5 bg-red-600/20 text-red-500 hover:bg-red-600 hover:text-white rounded-lg transition-all"
                                                title="Delete Upload"
                                            >
                                                <Icon name="close" className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center">
                                            <Icon name="plus" className="w-5 h-5 text-gray-500 group-hover:text-red-500" />
                                            <span className="text-[10px] text-gray-500 mt-1">Select Poster</span>
                                        </div>
                                    )}
                                </label>
                            </div>
                        )}
                        {errors.posterUrl && <p className="text-red-500 text-[10px] font-bold mt-1 ml-1">{errors.posterUrl}</p>}
                    </div>

                    {/* Backdrop Section */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Backdrop Image</label>
                            <div className="flex bg-gray-950 p-1 rounded-lg border border-gray-700">
                                <button
                                    type="button"
                                    onClick={() => setUploadMode(prev => ({ ...prev, backdrop: 'url' }))}
                                    className={`px-3 py-1 text-[9px] font-black uppercase rounded-md transition-all ${uploadMode.backdrop === 'url' ? 'bg-red-600 text-white' : 'text-gray-500 hover:text-gray-300'}`}
                                >URL</button>
                                <button
                                    type="button"
                                    onClick={() => setUploadMode(prev => ({ ...prev, backdrop: 'file' }))}
                                    className={`px-3 py-1 text-[9px] font-black uppercase rounded-md transition-all ${uploadMode.backdrop === 'file' ? 'bg-red-600 text-white' : 'text-gray-500 hover:text-gray-300'}`}
                                >UPLOAD</button>
                            </div>
                        </div>

                        {uploadMode.backdrop === 'url' ? (
                            <input
                                type="text"
                                name="backdropUrl"
                                value={formData.backdropUrl}
                                onChange={handleChange}
                                placeholder="https://image-source.com/..."
                                className={inputClasses('backdropUrl')}
                            />
                        ) : (
                            <div className="relative group">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handleFileUpload(e, 'backdrop')}
                                    className="hidden"
                                    id="backdrop-upload"
                                />
                                <label
                                    htmlFor="backdrop-upload"
                                    className={`flex flex-col items-center justify-center border-2 border-dashed border-gray-700 hover:border-red-600/50 rounded-xl p-4 cursor-pointer transition-all bg-gray-900/40 group-hover:bg-gray-900/60`}
                                >
                                    {uploading.backdrop ? (
                                        <div className="w-6 h-6 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                                    ) : formData.backdropUrl ? (
                                        <div className="flex items-center justify-between w-full px-2">
                                            <div className="flex items-center space-x-2 text-green-500">
                                                <Icon name="check" className="w-5 h-5" />
                                                <span className="text-xs font-bold">Image Loaded</span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={(e) => { e.preventDefault(); handleClearImage('backdrop'); }}
                                                className="p-1.5 bg-red-600/20 text-red-500 hover:bg-red-600 hover:text-white rounded-lg transition-all"
                                                title="Delete Upload"
                                            >
                                                <Icon name="close" className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center">
                                            <Icon name="plus" className="w-5 h-5 text-gray-500 group-hover:text-red-500" />
                                            <span className="text-[10px] text-gray-500 mt-1">Select Backdrop</span>
                                        </div>
                                    )}
                                </label>
                            </div>
                        )}
                        {errors.backdropUrl && <p className="text-red-500 text-[10px] font-bold mt-1 ml-1">{errors.backdropUrl}</p>}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Genres (comma separated)</label>
                        <input
                            type="text"
                            value={formData.genres?.join(', ')}
                            onChange={(e) => handleArrayChange('genres', e.target.value)}
                            placeholder="Action, Drama, Thriller..."
                            className={inputClasses('genres')}
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Cast (comma separated)</label>
                        <input
                            type="text"
                            value={formData.cast?.join(', ')}
                            onChange={(e) => handleArrayChange('cast', e.target.value)}
                            placeholder="Bryan Cranston, Aaron Paul..."
                            className={inputClasses('cast')}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Director</label>
                        <input
                            type="text"
                            name="director"
                            value={formData.director}
                            onChange={handleChange}
                            className={inputClasses('director')}
                        />
                    </div>
                    {formData.type === 'series' && (
                        <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Seasons</label>
                            <input
                                type="number"
                                name="seasons"
                                value={formData.seasons}
                                onChange={handleChange}
                                min="1"
                                className={inputClasses('seasons')}
                            />
                        </div>
                    )}
                </div>

                <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Trailer URL (YouTube Embed)</label>
                    <input
                        type="text"
                        name="trailerUrl"
                        value={formData.trailerUrl}
                        onChange={handleChange}
                        placeholder="https://www.youtube.com/embed/..."
                        className={inputClasses('trailerUrl')}
                    />
                    {errors.trailerUrl && <p className="text-red-500 text-[10px] font-bold mt-1 ml-1">{errors.trailerUrl}</p>}
                </div>

                <div className="flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-4 pt-6 border-t border-gray-700">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="px-8 py-3 rounded-xl font-bold bg-gray-700 hover:bg-gray-650 transition-all active:scale-95"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className="px-8 py-3 rounded-xl font-bold bg-red-600 hover:bg-red-700 transition-all shadow-xl shadow-red-900/30 active:scale-95 flex items-center justify-center"
                    >
                        {initialData ? 'Update Content' : 'Add Content'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default MovieForm;
