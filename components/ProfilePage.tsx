import React, { useState, useEffect } from 'react';
import { User, updateProfile, getCurrentUser } from '../services/authService';
import Icon from './Icon';

interface ProfilePageProps {
    onUpdateSuccess: (user: User) => void;
    onBack: () => void;
}

const ProfilePage: React.FC<ProfilePageProps> = ({ onUpdateSuccess, onBack }) => {
    const [user, setUser] = useState<User | null>(null);
    const [displayName, setDisplayName] = useState('');
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [avatarUrl, setAvatarUrl] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [currentPassword, setCurrentPassword] = useState(''); // SECURITY SHIELD
    const [isUpdating, setIsUpdating] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    useEffect(() => {
        const currentUser = getCurrentUser();
        if (currentUser) {
            setUser(currentUser);
            setDisplayName(currentUser.display_name || '');
            setUsername(currentUser.username || '');
            setEmail(currentUser.email || '');
            setAvatarUrl(currentUser.avatar_url || '');
        }
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsUpdating(true);
        setMessage(null);

        // SECURITY SHIELD: Direct verification requirement
        if (!currentPassword) {
            setMessage({ type: 'error', text: 'Please enter your current password to authorize changes.' });
            setIsUpdating(false);
            return;
        }

        if (!displayName.trim()) {
            setMessage({ type: 'error', text: 'Display name cannot be empty' });
            setIsUpdating(false);
            return;
        }
        if (username.trim().length < 3) {
            setMessage({ type: 'error', text: 'Username must be at least 3 characters long' });
            setIsUpdating(false);
            return;
        }
        if (!email.includes('@') || !email.includes('.')) {
            setMessage({ type: 'error', text: 'Please enter a valid email address' });
            setIsUpdating(false);
            return;
        }
        if (newPassword && newPassword.length < 6) {
            setMessage({ type: 'error', text: 'New password must be at least 6 characters long' });
            setIsUpdating(false);
            return;
        }

        try {
            const updatedUser = await updateProfile({
                display_name: displayName.trim(),
                username: username.trim(),
                email: email.trim().toLowerCase(),
                avatar_url: avatarUrl.trim(),
                password: newPassword || undefined,
                currentPassword: currentPassword // Pass to backend shield
            });
            setUser(updatedUser);
            onUpdateSuccess(updatedUser);
            setMessage({ type: 'success', text: 'Profile updated successfully!' });
            setNewPassword('');
            setCurrentPassword(''); // Clear after success
        } catch (err: any) {
            setMessage({ type: 'error', text: err.message || 'Failed to update profile' });
        } finally {
            setIsUpdating(false);
        }
    };

    if (!user) return null;

    return (
        <div className="min-h-screen bg-transparent pt-24 pb-20 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto">
                {/* Header Section */}
                <div className="flex items-center justify-between mb-8 animate-fadeIn">
                    <div className="flex items-center space-x-4">
                        <button
                            onClick={onBack}
                            className="p-2 hover:bg-white/10 rounded-full transition-colors text-gray-400 hover:text-white"
                        >
                            <Icon name="back" className="w-6 h-6" />
                        </button>
                        <h1 className="text-3xl font-black text-white tracking-tight">Account Settings</h1>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Sidebar / Avatar Section */}
                    <div className="lg:col-span-1 space-y-6 animate-fadeInRight">
                        <div className="bg-gray-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-8 flex flex-col items-center text-center">
                            <div className="relative group mb-6">
                                <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-red-600/50 shadow-2xl shadow-red-900/20">
                                    <img
                                        src={avatarUrl || `https://ui-avatars.com/api/?name=${user.username}&background=random`}
                                        alt="Avatar"
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-full cursor-pointer">
                                    <Icon name="camera" className="w-8 h-8 text-white" />
                                </div>
                            </div>
                            <h2 className="text-xl font-bold text-white mb-1">{displayName || user.username}</h2>
                            <p className="text-gray-500 text-sm mb-6">{user.email}</p>

                            <div className="w-full pt-6 border-t border-white/5 flex flex-col space-y-3">
                                <div className="flex justify-between text-xs font-bold text-gray-500 uppercase tracking-widest">
                                    <span>Plan</span>
                                    <span className="text-red-500">Premium Ultra</span>
                                </div>
                                <div className="flex justify-between text-xs font-bold text-gray-500 uppercase tracking-widest">
                                    <span>Member Since</span>
                                    <span>2024</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Main Form Section */}
                    <div className="lg:col-span-2 animate-fadeInLeft">
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="bg-gray-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-8 space-y-8">
                                {message && (
                                    <div className={`p-4 rounded-xl text-xs font-bold flex items-center animate-shake ${message.type === 'success' ? 'bg-green-600/10 border border-green-600/20 text-green-500' : 'bg-red-600/10 border border-red-600/20 text-red-500'
                                        }`}>
                                        <span className="mr-3 text-lg leading-none">{message.type === 'success' ? '✅' : '⚠️'}</span>
                                        {message.text}
                                    </div>
                                )}

                                {/* Personal Info */}
                                <div className="space-y-4">
                                    <h3 className="text-sm font-black uppercase tracking-[0.2em] text-gray-500 flex items-center">
                                        <Icon name="user" className="w-4 h-4 mr-2" />
                                        Personal Information
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <label className="text-xs font-bold text-gray-400 ml-1">Display Name</label>
                                            <input
                                                type="text"
                                                value={displayName}
                                                onChange={(e) => setDisplayName(e.target.value)}
                                                className="w-full bg-black/40 border border-white/5 rounded-xl p-3 text-white focus:ring-2 focus:ring-red-600 outline-none transition-all"
                                                placeholder="Enter display name"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-xs font-bold text-gray-400 ml-1">Username</label>
                                            <input
                                                type="text"
                                                value={username}
                                                onChange={(e) => setUsername(e.target.value)}
                                                className="w-full bg-black/40 border border-white/5 rounded-xl p-3 text-white focus:ring-2 focus:ring-red-600 outline-none transition-all"
                                                placeholder="Username"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-gray-400 ml-1">Avatar URL</label>
                                        <input
                                            type="text"
                                            value={avatarUrl}
                                            onChange={(e) => setAvatarUrl(e.target.value)}
                                            className="w-full bg-black/40 border border-white/5 rounded-xl p-3 text-white focus:ring-2 focus:ring-red-600 outline-none transition-all"
                                            placeholder="https://example.com/photo.jpg"
                                        />
                                    </div>
                                </div>

                                {/* Account Security */}
                                <div className="space-y-4 pt-4 border-t border-white/5">
                                    <h3 className="text-sm font-black uppercase tracking-[0.2em] text-gray-500 flex items-center">
                                        <Icon name="lock" className="w-4 h-4 mr-2" />
                                        Account Security
                                    </h3>
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-gray-400 ml-1">Email Address</label>
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="w-full bg-black/40 border border-white/5 rounded-xl p-3 text-white focus:ring-2 focus:ring-red-600 outline-none transition-all"
                                            placeholder="Email"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-gray-400 ml-1">New Password (Leave blank to keep current)</label>
                                        <input
                                            type="password"
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            className="w-full bg-black/40 border border-white/5 rounded-xl p-3 text-white focus:ring-2 focus:ring-red-600 outline-none transition-all"
                                            placeholder="Leave empty to keep current"
                                        />
                                    </div>

                                    {/* CRITICAL: Verification Shield UI */}
                                    <div className="space-y-1 p-4 bg-red-600/5 border border-red-600/10 rounded-2xl mt-4">
                                        <label className="text-xs font-black text-red-500 uppercase tracking-widest ml-1 mb-2 block">
                                            ⚠️ Current Password (Required)
                                        </label>
                                        <input
                                            type="password"
                                            required
                                            value={currentPassword}
                                            onChange={(e) => setCurrentPassword(e.target.value)}
                                            className="w-full bg-black/60 border border-red-600/30 rounded-xl p-3 text-white focus:ring-2 focus:ring-red-600 outline-none transition-all placeholder:text-red-900/50"
                                            placeholder="Enter current password to save changes"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end pt-4">
                                <button
                                    type="submit"
                                    disabled={isUpdating}
                                    className="px-10 py-4 bg-red-600 hover:bg-red-700 text-white font-black text-sm uppercase tracking-widest rounded-xl shadow-2xl shadow-red-900/20 transition-all transform active:scale-[0.98] disabled:opacity-50"
                                >
                                    {isUpdating ? 'Saving Changes...' : 'Save Profile'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes fadeInLeft { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
                @keyframes fadeInRight { from { opacity: 0; transform: translateX(-20px); } to { opacity: 1; transform: translateX(0); } }
                .animate-fadeIn { animation: fadeIn 0.5s ease-out forwards; }
                .animate-fadeInLeft { animation: fadeInLeft 0.5s ease-out forwards; }
                .animate-fadeInRight { animation: fadeInRight 0.5s ease-out forwards; }
            `}</style>
        </div>
    );
};

export default ProfilePage;
