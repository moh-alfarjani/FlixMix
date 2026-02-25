import React, { useState } from 'react';
import { login, register, User } from '../../services/authService';
import Icon from '../Icon';

interface LoginPageProps {
    onLoginSuccess: (user: User) => void;
    onClose?: () => void;
    initialTab?: 'login' | 'signup';
}

const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess, onClose, initialTab = 'login' }) => {
    const [isLogin, setIsLogin] = useState(initialTab === 'login');
    const [email, setEmail] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    // Logic Shield: Sync state if prop changes externally
    React.useEffect(() => {
        setIsLogin(initialTab === 'login');
    }, [initialTab]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        // Validation Logic Shield: Ensure passwords match for registration
        if (!isLogin && password !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        setLoading(true);

        try {
            const result = isLogin
                ? await login(email, password)
                : await register(email, password, username);
            onLoginSuccess(result.user);
        } catch (err: any) {
            setError(err.message || 'An error occurred');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden">
            {/* Background with Overlay */}
            <div className="absolute inset-0 z-0">
                <img
                    src="https://images.unsplash.com/photo-1574267432553-4b20230894a1?auto=format&fit=crop&q=80&w=2000"
                    alt="Background"
                    className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            </div>

            {/* Login Card - Logic Shield: Mobile-Safe Scrollable Geometry */}
            <div className="relative z-10 w-full max-w-[450px] max-h-[min(700px,95vh)] overflow-hidden flex flex-col bg-black/90 backdrop-blur-2xl rounded-3xl shadow-[0_25px_70px_rgba(0,0,0,0.7)] animate-fade-in-up mx-4 border border-white/10">
                <div className="p-6 sm:p-10 overflow-y-auto custom-scrollbar">
                    {onClose && (
                        <button
                            onClick={onClose}
                            className="absolute top-5 right-5 text-gray-500 hover:text-white transition-all p-2 z-20"
                        >
                            <Icon name="close" className="w-6 h-6" />
                        </button>
                    )}

                    <div className="flex items-center space-x-2 mb-10 justify-center">
                        <span className="text-3xl font-black tracking-tighter text-red-600">FLIX</span>
                        <span className="text-3xl font-black tracking-tighter text-white">MIX</span>
                    </div>

                    {/* Tab Navigation */}
                    <div className="flex p-1 bg-gray-900/50 rounded-xl mb-8 border border-white/5">
                        <button
                            onClick={() => setIsLogin(true)}
                            className={`flex-1 py-3 rounded-lg font-bold text-sm transition-all duration-300 ${isLogin ? 'bg-red-600 text-white shadow-lg shadow-red-900/40' : 'text-gray-500 hover:text-gray-300'}`}
                        >
                            Sign In
                        </button>
                        <button
                            onClick={() => setIsLogin(false)}
                            className={`flex-1 py-3 rounded-lg font-bold text-sm transition-all duration-300 ${!isLogin ? 'bg-red-600 text-white shadow-lg shadow-red-900/40' : 'text-gray-500 hover:text-gray-300'}`}
                        >
                            Sign Up
                        </button>
                    </div>

                    <div className="mb-8 overflow-hidden">
                        <h1 className="text-2xl font-black text-white mb-2 tracking-tight">
                            {isLogin ? 'Welcome Back' : 'Join the Community'}
                        </h1>
                        <p className="text-gray-500 text-sm font-medium">
                            {isLogin ? 'Log in to your account to continue watching.' : 'Create an account to save your favorite movies.'}
                        </p>
                    </div>

                    {error && (
                        <div className="bg-red-600/10 border border-red-600/20 text-red-500 p-4 rounded-xl mb-6 text-xs font-bold flex items-center animate-shake">
                            <span className="mr-3 text-lg leading-none">⚠️</span>
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {!isLogin && (
                            <div className="space-y-1 animate-fadeIn">
                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 ml-1">Username</label>
                                <input
                                    type="text"
                                    placeholder="Your display name"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    required={!isLogin}
                                    className="w-full bg-gray-900/50 border border-white/5 rounded-xl p-4 text-white focus:ring-2 focus:ring-red-600 focus:border-transparent outline-none transition-all placeholder:text-gray-700 font-medium"
                                />
                            </div>
                        )}
                        <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 ml-1">Email Address</label>
                            <input
                                type="email"
                                placeholder="name@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="w-full bg-gray-900/50 border border-white/5 rounded-xl p-4 text-white focus:ring-2 focus:ring-red-600 focus:border-transparent outline-none transition-all placeholder:text-gray-700 font-medium"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 ml-1">Password</label>
                            <div className="relative group/pass">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    className="w-full bg-gray-900/50 border border-white/5 rounded-xl p-4 pr-12 text-white focus:ring-2 focus:ring-red-600 focus:border-transparent outline-none transition-all placeholder:text-gray-700 font-medium"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
                                >
                                    <Icon name={showPassword ? "eye-off" : "eye"} className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                        {!isLogin && (
                            <div className="space-y-1 animate-fadeIn">
                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 ml-1">Confirm Password</label>
                                <div className="relative group/pass">
                                    <input
                                        type={showConfirmPassword ? "text" : "password"}
                                        placeholder="••••••••"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        required={!isLogin}
                                        className={`w-full bg-gray-900/50 border rounded-xl p-4 pr-12 text-white focus:ring-2 outline-none transition-all placeholder:text-gray-700 font-medium ${confirmPassword && password !== confirmPassword ? 'border-red-600/50 focus:ring-red-600' : 'border-white/5 focus:ring-red-600'
                                            }`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
                                    >
                                        <Icon name={showConfirmPassword ? "eye-off" : "eye"} className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className={`w-full py-4 rounded-xl font-black text-sm uppercase tracking-widest transition-all transform active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed shadow-2xl mt-4 ${isLogin
                                ? 'bg-red-600 hover:bg-red-700 text-white shadow-red-900/20'
                                : 'bg-white text-black hover:bg-red-600 hover:text-white shadow-white/5'
                                }`}
                        >
                            {loading ? 'Processing...' : (isLogin ? 'Log In' : 'Create Account')}
                        </button>
                    </form>

                    <div className="mt-8 flex flex-col space-y-4">
                        <div className="flex items-center justify-between text-gray-500 text-sm">
                            <label className="flex items-center space-x-2 cursor-pointer">
                                <input type="checkbox" className="accent-red-600" />
                                <span>Remember me</span>
                            </label>
                            <a href="#" className="hover:underline">Need help?</a>
                        </div>

                        <p className="text-gray-500 text-base mt-8">
                            {isLogin ? 'New to FlixMix?' : 'Already have an account?'}
                            <button
                                onClick={() => setIsLogin(!isLogin)}
                                className="text-white hover:underline ml-2 font-bold"
                            >
                                {isLogin ? 'Sign up now.' : 'Sign in now.'}
                            </button>
                        </p>
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes fade-in-up {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-up {
                    animation: fade-in-up 0.4s ease-out forwards;
                }
                .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: rgba(255, 255, 255, 0.1);
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: rgba(229, 9, 20, 0.5);
                }
            `}</style>
        </div>
    );
};

export default LoginPage;
