import React, { useState, useEffect, useMemo, useCallback, Component, ErrorInfo } from 'react';
import type { ContentItem, MovieData } from './types';
import Header from './components/Header';
import Hero from './components/Hero';
import ContentCarousel from './components/ContentCarousel';
import Footer from './components/Footer';
import MovieModal from './components/MovieModal';
import Icon from './components/Icon';
import ContentGrid from './components/SearchResultsGrid';
import AdminDashboard from './components/Admin/AdminDashboard';
import { login, logout, getCurrentUser, getToken, User } from './services/authService';
import LoginPage from './components/Auth/LoginPage';
import ProfilePage from './components/ProfilePage';
import { getMovieData, getUserList, addToUserList, removeFromUserList, getContinueWatchingList, getHeroSettings, HeroData } from './services/contentService';

interface ErrorBoundaryState { hasError: boolean; }
interface ErrorBoundaryProps { children: React.ReactNode; }

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public props: ErrorBoundaryProps;
  public state: ErrorBoundaryState = { hasError: false };

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.props = props;
  }

  public static getDerivedStateFromError(_: Error): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("FlixMix Runtime Exception:", error, errorInfo);
  }

  public render() {
    const { children } = this.props;
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-900 flex items-center justify-center p-10 text-center">
          <div className="bg-red-900/20 border border-red-900 p-8 rounded-2xl max-w-md">
            <h2 className="text-2xl font-bold text-red-500 mb-4">Something went wrong</h2>
            <p className="text-gray-400 mb-6">The application encountered an unexpected error. FlixMix has been stabilized.</p>
            <button
              onClick={() => window.location.reload()}
              className="bg-red-600 hover:bg-red-700 text-white px-8 py-2 rounded-lg font-bold transition-all"
            >
              Refresh App
            </button>
          </div>
        </div>
      );
    }

    return children;
  }
}

const AppContent: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [movieData, setMovieData] = useState<MovieData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMovie, setSelectedMovie] = useState<ContentItem | null>(null);
  const [myList, setMyList] = useState<ContentItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ContentItem[]>([]);
  const [view, setView] = useState<'home' | 'my-list' | 'movies' | 'series' | 'anime' | 'profile' | 'admin'>('home');
  const [startPlayback, setStartPlayback] = useState(false);
  const [continueWatching, setContinueWatching] = useState<ContentItem[]>([]);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [heroData, setHeroData] = useState<HeroData | null>(null);
  const searchRequestRef = React.useRef(0); // LOGIC SHIELD: Prevent search race conditions

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // LOGIC SHIELD: Parallel fetching for speed and efficiency
      const [data, cwList, list, heroSettings] = await Promise.all([
        getMovieData(),
        getToken() ? getContinueWatchingList() : Promise.resolve([]),
        getToken() ? getUserList() : Promise.resolve([]),
        getHeroSettings()
      ]);

      console.log("[AppContent] Data fetch completed. MovieData:", !!data, "CW:", cwList.length, "MyList:", list.length, "Hero items:", heroSettings.items.length);
      if (data) {
        console.log("[AppContent] Category breakdown:", Object.keys(data).map(k => `${k}: ${(data[k as keyof MovieData] as any[]).length}`));
      }
      setMovieData(data);
      setContinueWatching(cwList);
      setMyList(list);
      setHeroData(heroSettings);
    } catch (err) {
      console.error("[AppContent] Data load CRITICAL error:", err);
      setError("Failed to load content data from server.");
    } finally {
      setLoading(false);
    }
  }, []);

  const hasMounted = React.useRef(false);

  useEffect(() => {
    // LOGIC SHIELD: Single mount-time entry point for initialization
    const storedUser = getCurrentUser();
    if (storedUser) setUser(storedUser);

    loadData();
  }, [loadData]);

  const handleUpdateUser = (updatedUser: User) => {
    setUser(updatedUser);
  };

  // LOGIC SHIELD: Master-Level Scroll Locking - Prevents background shift when modals are active
  useEffect(() => {
    const isAnyModalOpen = !!selectedMovie || isLoggingIn;
    if (isAnyModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [selectedMovie, isLoggingIn]);

  const loadMyList = async () => {
    const list = await getUserList();
    setMyList(list);
  };

  useEffect(() => {
    // LOGIC SHIELD: View-specific guards (e.g., admin access)
    if (view === 'admin' && user && user.role !== 'admin') {
      setView('home');
    }
  }, [view, user?.role]);

  const allContent = useMemo(() => {
    if (!movieData) return [];
    const collected = [
      ...(movieData?.trending || []),
      ...(movieData?.latestMovies || []),
      ...(movieData?.latestSeries || []),
      ...(movieData?.action || []),
      ...(movieData?.comedy || []),
      ...(movieData?.horror || []),
      ...(movieData?.romance || []),
      ...(movieData?.anime || [])
    ];

    // LOGIC SHIELD: Deduplicate by ID and filter out malformed items
    const uniqueMap = new Map<number, ContentItem>();
    collected.forEach(item => {
      if (item && item.id && item.title && item.type) {
        uniqueMap.set(item.id, item);
      }
    });

    return Array.from(uniqueMap.values());
  }, [movieData]);

  const recommendedForYou = useMemo((): ContentItem[] => {
    if (!movieData || myList.length === 0) return [];
    const myListIds = new Set((myList || []).map(item => item.id));
    const myGenres = new Set((myList || []).flatMap(item => item.genres || []));
    if (myGenres.size === 0) return [];

    return (allContent || [])
      .filter(item => item && !myListIds.has(item.id))
      .map(item => ({
        item,
        matchScore: (item.genres || []).filter(genre => myGenres.has(genre)).length
      }))
      .filter(({ matchScore }) => matchScore > 0)
      .sort((a, b) => b.matchScore - a.matchScore || (b.item.rating || 0) - (a.item.rating || 0))
      .slice(0, 10)
      .map(({ item }) => item);
  }, [myList, movieData, allContent]);


  const handleSearchChange = (query: string) => {
    const requestId = ++searchRequestRef.current;
    setSearchQuery(query);

    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    // LOGIC SHIELD: Process only if it's the latest request
    if (view !== 'home') setView('home');

    const results = allContent.filter(movie =>
      movie.title.toLowerCase().includes(query.toLowerCase()) ||
      (movie.genres || []).some(g => g.toLowerCase().includes(query.toLowerCase()))
    );

    if (requestId === searchRequestRef.current) {
      setSearchResults(results);
    }
  };

  const toggleMyList = async (movie: ContentItem) => {
    if (!user) {
      setIsLoggingIn(true);
      return;
    }
    const exists = myList.some(item => item.id === movie.id);
    if (exists) {
      await removeFromUserList(movie.id);
      setMyList(prev => prev.filter(item => item.id !== movie.id));
    } else {
      await addToUserList(movie.id);
      setMyList(prev => [...prev, movie]);
    }
  };

  const handleSelectMovie = (movie: ContentItem, startPlaying = false) => {
    if (startPlaying && !user) {
      setIsLoggingIn(true);
      return;
    }
    setSelectedMovie(movie);
    setStartPlayback(startPlaying);
    document.body.style.overflow = 'hidden';
  };

  const handleCloseModal = () => {
    setSelectedMovie(null);
    document.body.style.overflow = 'auto';
  };

  const handleNavLinkClick = (targetView: typeof view) => {
    if ((targetView === 'my-list' || targetView === 'admin') && !user) {
      setIsLoggingIn(true);
      return;
    }
    setView(targetView);
    setSearchQuery('');
    setSearchResults([]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = (loggedInUser: User) => {
    setUser(loggedInUser);
    setIsLoggingIn(false);
    loadData();
  };

  const handleLogout = () => {
    logout();
    // LOGIC SHIELD: Immediate atomic state wipe to prevent "Ghosting"
    setUser(null);
    setMyList([]);
    setContinueWatching([]);
    setSearchResults([]);
    setSearchQuery('');
    setView('home');
    setSelectedMovie(null);
    // Logic Shield: Clear all sensitive local state using correct keys
    localStorage.removeItem('flixmix_token');
    localStorage.removeItem('flixmix_user');
    document.body.style.overflow = 'auto';
  };

  // LOGIC SHIELD: Removed early return to prevent component tree instability.
  // The login interface is now handled as an overlay for maximum resilience.

  const heroMovies = useMemo(() => {
    if (heroData?.items && heroData.items.length > 0) {
      return heroData.items;
    }

    if (allContent.length === 0) return [];

    // Default predefined hero items as per specified images
    const defaultHeroTitles = [
      { title: 'Blind Seer', img: '/src/img/data/hero/BlindSeer.jpg' },
      { title: 'Daughter Of Mumbai', img: '/src/img/data/hero/DaughterOfMumbai.jpg' },
      { title: 'Red Flower', img: '/src/img/data/hero/RedFlower.jpg' },
      { title: 'Whisper Of The Ghost', img: '/src/img/data/hero/WhisperOfTheGhost.jpg' },
      { title: 'Time Weaver', img: '/src/img/data/hero/TimeWeaver.jpg' },
    ];

    const defaults = defaultHeroTitles
      .map(config => {
        const item = allContent.find(m => m.title === config.title);
        if (item) {
          return { ...item, backdropUrl: config.img };
        }
        return null;
      })
      .filter((m): m is ContentItem => m !== null);

    if (defaults.length > 0) {
      return defaults;
    }

    // Secondary fallback (Trending)
    return movieData?.trending?.slice(0, 5) || [];
  }, [movieData, heroData, allContent]);

  const renderContent = () => {
    // LOGIC SHIELD: Strict role enforcement (Visual component guard)
    if (view === 'admin') {
      if (user?.role !== 'admin') return null;
      return <AdminDashboard onDataChange={loadData} />;
    }

    if (searchQuery.trim()) {
      return (
        <ContentGrid
          title={`Results: ${searchQuery}`}
          items={searchResults}
          onCardClick={handleSelectMovie}
          emptyStateMessage="No matching titles found."
          showSearch={true}
          showTypeFilter={true}
        />
      );
    }

    if (view === 'movies') {
      return (
        <ContentGrid
          title="Discovery: Movies"
          items={allContent.filter(item =>
            item.type === 'movie' && item.category !== 'anime'
          )}
          onCardClick={handleSelectMovie}
          showSearch={true}
        />
      );
    }

    if (view === 'series') {
      return (
        <ContentGrid
          title="Discovery: Series"
          items={allContent.filter(item =>
            item.type === 'series' && item.category !== 'anime'
          )}
          onCardClick={handleSelectMovie}
          showSearch={true}
        />
      );
    }

    if (view === 'anime') {
      return (
        <ContentGrid
          title="Anime Discovery"
          items={allContent.filter(item => item.category === 'anime')}
          onCardClick={handleSelectMovie}
          showSearch={true}
        />
      );
    }

    if (view === 'profile') {
      return (
        <ProfilePage
          onUpdateSuccess={handleUpdateUser}
          onBack={() => setView('home')}
        />
      );
    }

    if (view === 'my-list') {
      return (
        <div className="pt-4 pb-20 animate-fadeIn">
          {/* LOGIC SHIELD: No manual list filtering here anymore - ContentGrid handles it all internally */}
          <ContentGrid
            title="My List"
            items={myList}
            onCardClick={handleSelectMovie}
            showSearch={true}
            showTypeFilter={true}
            emptyStateMessage="Your personal collection is empty or no matches found."
          />
        </div>
      );
    }

    return (
      <div className="animate-fadeIn">
        {heroMovies.length > 0 && (
          <Hero
            movies={heroMovies}
            onMoreInfoClick={handleSelectMovie}
            onPlayClick={(movie) => handleSelectMovie(movie, true)}
            autoRotate={heroData?.autoRotate ?? true}
          />
        )}
        <div className="pb-20 space-y-4">
          {(movieData?.trailers?.length ?? 0) > 0 && (
            <ContentCarousel title="Fresh Trailers" items={movieData?.trailers || []} onCardClick={(movie) => handleSelectMovie(movie, true)} />
          )}
          {continueWatching.length > 0 && <ContentCarousel title="Continue Watching" items={continueWatching} onCardClick={handleSelectMovie} />}
          {myList.length > 0 && <ContentCarousel title="My List" items={myList} onCardClick={handleSelectMovie} />}
          {recommendedForYou.length > 0 && <ContentCarousel title="Top Picks For You" items={recommendedForYou} onCardClick={handleSelectMovie} />}
          {(movieData?.trending?.length ?? 0) > 0 && <ContentCarousel title="Trending" items={movieData!.trending} onCardClick={handleSelectMovie} />}
          {(movieData?.latestMovies?.length ?? 0) > 0 && <ContentCarousel title="Recently Added Movies" items={movieData!.latestMovies} onCardClick={handleSelectMovie} />}
          {(movieData?.latestSeries?.length ?? 0) > 0 && <ContentCarousel title="Binge-worthy Series" items={movieData!.latestSeries} onCardClick={handleSelectMovie} />}
          {(movieData?.anime?.length ?? 0) > 0 && <ContentCarousel title="Anime World" items={movieData!.anime} onCardClick={handleSelectMovie} />}

          {(['action', 'comedy', 'horror', 'romance'] as const).map(cat => (
            (movieData?.[cat]?.length ?? 0) > 0 && (
              <ContentCarousel
                key={cat}
                title={cat.charAt(0).toUpperCase() + cat.slice(1)}
                items={movieData?.[cat] || []}
                onCardClick={handleSelectMovie}
              />
            )
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-gray-900 text-white min-h-screen font-sans selection:bg-red-600/30">
      <Header
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onNavLinkClick={handleNavLinkClick}
        user={user}
        onLogout={handleLogout}
        onSignIn={() => { setAuthMode('login'); setIsLoggingIn(true); }}
        onSignUp={() => { setAuthMode('signup'); setIsLoggingIn(true); }}
        currentView={view}
      />
      <main className="relative z-10">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-40">
            <div className="w-16 h-16 border-4 border-red-600/20 border-t-red-600 rounded-full animate-spin"></div>
            <p className="mt-4 text-gray-500 font-bold tracking-widest text-xs uppercase animate-pulse">Loading FlixMix</p>
          </div>
        ) : error ? (
          <div className="container mx-auto px-4 py-20 text-center">
            <div className="inline-block bg-red-900/20 border border-red-900/50 text-red-400 px-10 py-5 rounded-2xl">
              <span className="block text-4xl mb-2">⚠️</span>
              <strong className="text-xl">Connection Error</strong>
              <p className="mt-2 opacity-70">{error}</p>
              <button
                onClick={() => loadData()}
                className="mt-6 bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg font-bold transition-all"
              >
                Retry Connection
              </button>
            </div>
          </div>
        ) : movieData ? (
          (Object.values(movieData).some(arr => Array.isArray(arr) && arr.length > 0) || continueWatching.length > 0 || myList.length > 0) ? (
            renderContent()
          ) : (
            <div className="container mx-auto px-4 py-40 text-center">
              <div className="inline-block bg-gray-800 border border-white/5 p-12 rounded-3xl">
                <div className="w-16 h-16 bg-red-600/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Icon name="search" className="w-8 h-8 text-red-600" />
                </div>
                <h2 className="text-2xl font-black text-white mb-2">Library Empty</h2>
                <p className="text-gray-500 max-w-sm mx-auto">The movie catalog is currently empty. Please check back later or try restarting the server.</p>
              </div>
            </div>
          )
        ) : null}
      </main>
      <Footer />
      {/* LOGIC SHIELD: Robust Login Overlay with Master-Level Responsiveness */}
      {isLoggingIn && (
        <div
          className="fixed inset-0 z-[150] animate-fade-in bg-black/80 backdrop-blur-xl flex items-center justify-center p-4 sm:p-6 md:p-8 pt-safe"
          onClick={() => setIsLoggingIn(false)}
        >
          <div className="w-full flex items-center justify-center pointer-events-auto" onClick={(e) => e.stopPropagation()}>
            <LoginPage
              onLoginSuccess={handleLoginSuccess}
              onClose={() => setIsLoggingIn(false)}
              initialTab={authMode}
            />
          </div>
        </div>
      )}

      {selectedMovie && (
        <MovieModal
          movie={selectedMovie}
          onClose={handleCloseModal}
          isInMyList={myList.some(item => item.id === selectedMovie.id)}
          onToggleMyList={toggleMyList}
          startPlaying={startPlayback}
          user={user}
          onRequireLogin={() => setIsLoggingIn(true)}
          allContent={allContent}
        />
      )}
    </div>
  );
};

const App: React.FC = () => (
  <ErrorBoundary>
    <AppContent />
  </ErrorBoundary>
);

export default App;