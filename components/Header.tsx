import React, { useState } from 'react';
import Icon from './Icon';
import { User } from '../services/authService';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onNavLinkClick: (view: 'home' | 'my-list' | 'movies' | 'series' | 'anime' | 'profile' | 'admin') => void;
  user: User | null;
  onLogout: () => void;
  onSignIn: () => void;
  onSignUp: () => void;
  currentView: 'home' | 'my-list' | 'movies' | 'series' | 'anime' | 'profile' | 'admin';
}

const NavLink: React.FC<{ onClick?: () => void; children: React.ReactNode; isActive?: boolean }> = ({ onClick, children, isActive }) => (
  <button
    onClick={onClick}
    className={`relative py-2 transition-all duration-300 text-sm font-bold tracking-tight ${isActive
      ? 'text-white'
      : 'text-gray-400 hover:text-white'
      }`}
  >
    {children}
    {isActive && (
      <span className="absolute bottom-0 left-0 w-full h-0.5 bg-red-600 rounded-full shadow-[0_0_8px_rgba(220,38,38,0.8)] animate-scaleIn" />
    )}
  </button>
);

const Header: React.FC<HeaderProps> = ({ searchQuery, onSearchChange, onNavLinkClick, user, onLogout, onSignIn, onSignUp, currentView }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLinkClick = (view: 'home' | 'my-list' | 'movies' | 'series' | 'anime' | 'profile' | 'admin') => {
    setIsMenuOpen(false); // LOGIC SHIELD: Close mobile menu on ANY navigation link click
    onNavLinkClick(view);
  }

  const navLinks = (
    <>
      <NavLink isActive={currentView === 'home'} onClick={() => handleLinkClick('home')}>Home</NavLink>
      <NavLink isActive={currentView === 'movies'} onClick={() => handleLinkClick('movies')}>Movies</NavLink>
      <NavLink isActive={currentView === 'series'} onClick={() => handleLinkClick('series')}>Series</NavLink>
      <NavLink isActive={currentView === 'anime'} onClick={() => handleLinkClick('anime')}>Anime</NavLink>
      <NavLink isActive={currentView === 'my-list'} onClick={() => handleLinkClick('my-list')}>My List</NavLink>
      {user?.role === 'admin' && (
        <NavLink onClick={() => handleLinkClick('admin')}>
          <span className="text-red-500 font-bold border border-red-500 px-2 py-0.5 rounded ml-2 text-[10px] uppercase tracking-widest">Admin</span>
        </NavLink>
      )}
    </>
  );

  return (
    <header className="bg-gray-900/90 backdrop-blur-md sticky top-0 z-50 shadow-2xl border-b border-white/5">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <div className="flex items-center space-x-12">
            <button onClick={() => handleLinkClick('home')} className="text-2xl font-black text-white tracking-tighter hover:text-red-500 transition-all flex items-center">
              FLIX<span className="text-red-600">MIX</span>
            </button>
            <nav className="hidden md:flex items-center space-x-8">
              {navLinks}
            </nav>
          </div>
          <div className="flex items-center space-x-4">
            <div className="relative hidden lg:block">
              <input
                type="text"
                placeholder="Search..."
                className="bg-gray-800/50 border border-white/10 text-white text-sm rounded-full py-2 pl-4 pr-10 block w-64 focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-transparent transition-all backdrop-blur-sm"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
              />
              <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                <Icon name="search" className="h-4 w-4 text-gray-400" />
              </div>
            </div>

            {user ? (
              <div className="flex items-center space-x-2 sm:space-x-6">
                <button
                  onClick={() => handleLinkClick('profile')}
                  className={`flex items-center space-x-2 p-1 pr-3 rounded-full transition-all duration-300 border ${currentView === 'profile'
                    ? 'bg-red-600/10 border-red-600'
                    : 'border-transparent hover:bg-white/5 hover:border-white/10'
                    }`}
                >
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-white/20">
                    <img
                      src={user.avatar_url || `https://ui-avatars.com/api/?name=${user.username || user.email}&background=random`}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="hidden sm:inline-block text-sm font-bold text-white truncate max-w-[100px]">
                    {user.display_name || user.username || user.email.split('@')[0]}
                  </span>
                </button>

                <button
                  onClick={onLogout}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all shadow-lg shadow-red-900/40 flex items-center space-x-2"
                >
                  <Icon name="logout" className="w-4 h-4" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <button
                  onClick={onSignIn}
                  className="text-white text-xs font-black uppercase tracking-widest px-4 py-2.5 hover:text-red-500 transition-colors hidden sm:block"
                >
                  Sign In
                </button>
                <button
                  onClick={onSignUp}
                  className="bg-red-600 hover:bg-red-700 text-white text-xs font-black uppercase tracking-widest px-6 py-2.5 rounded-full transition-all shadow-lg shadow-red-900/20 active:scale-95"
                >
                  Join Now
                </button>
              </div>
            )}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 focus:outline-none transition-all"
            >
              {isMenuOpen ? <Icon name="close" className="block h-6 w-6" /> : <Icon name="menu" className="block h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-gray-900 border-t border-white/5 animate-fade-in">
          <div className="px-4 pt-4 pb-6 space-y-4 flex flex-col items-center text-center">
            {navLinks}
            <div className="w-full pt-4 border-t border-white/5 flex flex-col space-y-3">
              {!user && (
                <>
                  <button
                    onClick={() => { setIsMenuOpen(false); onSignIn(); }}
                    className="w-full py-4 text-gray-400 font-bold uppercase tracking-widest text-xs"
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => { setIsMenuOpen(false); onSignUp(); }}
                    className="w-full py-4 bg-red-600 text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-xl shadow-red-900/20"
                  >
                    Create Free Account
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
