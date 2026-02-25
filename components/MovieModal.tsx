import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import type { ContentItem } from '../types';
import Icon from './Icon';
import { getWatchProgress, saveWatchProgress, getComments, postComment, formatTimeAgo, DEFAULT_AVATAR } from '../services/contentService';
import ContentCard from './ContentCard';
import { getContentStats, getEpisodeComments, getEpisodeStats, formatNumber, type Comment } from '../services/commentsData';

interface MovieModalProps {
  movie: ContentItem;
  onClose: () => void;
  isInMyList: boolean;
  onToggleMyList: (movie: ContentItem) => void;
  startPlaying?: boolean;
  user: any;
  onRequireLogin: () => void;
  allContent?: ContentItem[];
}

// Season number (always 1 for now)
const SEASON = 1;

// Default limit if not specified
const DEFAULT_EPISODES = 12;

const MovieModal: React.FC<MovieModalProps> = ({
  movie,
  onClose,
  isInMyList,
  onToggleMyList,
  startPlaying = false,
  user,
  onRequireLogin,
  allContent = []
}) => {
  const [view, setView] = useState<'details' | 'player'>(startPlaying ? 'player' : 'details');
  const [savedProgress, setSavedProgress] = useState<{ last_position: number, duration: number } | null>(null);
  const [showResumePrompt, setShowResumePrompt] = useState(false);
  const [currentEpisode, setCurrentEpisode] = useState(1);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isCommentsLoading, setIsCommentsLoading] = useState(false);
  const [localCommentCount, setLocalCommentCount] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const modalContentRef = useRef<HTMLDivElement>(null);
  const playerSectionRef = useRef<HTMLDivElement>(null);
  const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // -- Player States --
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [lastCenterAction, setLastCenterAction] = useState<'play' | 'pause' | null>(null);
  const [isSeeking, setIsSeeking] = useState(false);
  const [isPlayerLoading, setIsPlayerLoading] = useState(false);

  const isSeries = movie.type === 'series' || movie.category === 'anime' || movie.posterUrl?.includes('/data/anime/');

  // ── Content stats (views, likes, comments) ──────────────────────────────
  const contentStats = useMemo(() => getContentStats(movie.title), [movie.title]);

  const episodeStats = useMemo(() => {
    if (!isSeries) return null;
    return getEpisodeStats(movie.title, currentEpisode);
  }, [movie.title, isSeries, currentEpisode]);

  const activeViews = isSeries ? (episodeStats?.views ?? contentStats.views) : contentStats.views;
  const baseActiveLikes = isSeries ? (episodeStats?.likes ?? contentStats.likes) : contentStats.likes;

  // ── Comments ─────────────────────────────────────────────────────────────
  const activeComments: Comment[] = useMemo(() => {
    if (isSeries) return getEpisodeComments(movie.title, currentEpisode);
    return contentStats.comments;
  }, [movie.title, isSeries, currentEpisode, contentStats.comments]);

  // ── Init likes — reset fully on movie change, also on episode switch ───────
  useEffect(() => {
    setIsLiked(false);
    setLikeCount(baseActiveLikes);
    setLocalCommentCount(isSeries ? (episodeStats?.commentCount ?? contentStats.commentCount) : contentStats.commentCount);
  }, [baseActiveLikes, movie.id, currentEpisode, episodeStats?.commentCount, contentStats.commentCount, isSeries]);

  // ── Fetch Real Comments ──────────────────────────────────────────────────
  useEffect(() => {
    const fetchComments = async () => {
      console.log(`[MovieModal] Fetching comments for "${movie.title}" using ID: ${movie.id}`);
      setIsCommentsLoading(true);
      const realComments = await getComments(movie.id, isSeries ? currentEpisode : undefined);

      const formattedComments: Comment[] = realComments.map(c => ({
        id: c.id,
        username: c.username,
        avatar: c.avatar || DEFAULT_AVATAR,
        text: c.text,
        likes: c.likes || 0,
        time: formatTimeAgo(c.created_at)
      }));

      // Merge with static ones for a realistic look if no real ones exist yet
      setComments(formattedComments.length > 0 ? formattedComments : activeComments);
      setIsCommentsLoading(false);
    };
    fetchComments();
  }, [movie.id, currentEpisode, isSeries, activeComments]);

  // ── Reset on movie change ────────────────────────────────────────────────
  useEffect(() => {
    if (modalContentRef.current) {
      modalContentRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setView(startPlaying ? 'player' : 'details');
    setCurrentEpisode(1);
    setShowResumePrompt(false);
  }, [movie, startPlaying]);

  // ── Watch progress ───────────────────────────────────────────────────────
  useEffect(() => {
    const fetchProgress = async () => {
      if (!user) return;
      const progress = await getWatchProgress(movie.id);
      if (progress && progress.last_position > 10) {
        const isNearlyFinished = progress.duration > 0 && (progress.last_position / progress.duration) > 0.95;
        if (!isNearlyFinished) {
          setSavedProgress(progress);
          if (!startPlaying) setShowResumePrompt(true);
        }
      }
    };
    fetchProgress();
  }, [movie.id, startPlaying, user]);

  // ── Escape key ───────────────────────────────────────────────────────────
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [onClose]);

  // ── Custom Player Logic ───────────────────────────────────────────────
  const togglePlay = useCallback(() => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setLastCenterAction('play');
    } else {
      videoRef.current.pause();
      setLastCenterAction('pause');
    }
  }, []);

  const handleTimeUpdate = () => {
    if (videoRef.current && !isSeeking) {
      const { currentTime, duration } = videoRef.current;
      setCurrentTime(currentTime);
      // BUG-FIX: Only save if duration is valid and > 0 to avoid Server 400
      if (currentTime % 5 < 0.25 && duration > 0 && !isNaN(duration)) {
        saveWatchProgress(movie.id, currentTime, duration);
      }
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
      // Deep Resume Logic: If we have saved progress, seek there
      if (savedProgress?.last_position && !showResumePrompt) {
        videoRef.current.currentTime = savedProgress.last_position;
      }
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (videoRef.current) videoRef.current.currentTime = time;
  };

  const toggleMute = () => {
    if (videoRef.current) {
      const newMute = !isMuted;
      setIsMuted(newMute);
      videoRef.current.muted = newMute;
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
      setIsMuted(val === 0);
    }
  };

  const toggleFullscreen = () => {
    if (!playerSectionRef.current) return;
    if (!document.fullscreenElement) {
      playerSectionRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3000);
  };

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (view !== 'player') return;
      if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
      if (e.code === 'KeyF') toggleFullscreen();
      if (e.code === 'KeyM') toggleMute();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [view, togglePlay]);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // ── Scroll to track Back-to-Top visibility ───────────────────────────────
  useEffect(() => {
    const el = modalContentRef.current;
    if (!el) return;
    const onScroll = () => setShowBackToTop(el.scrollTop > 400);
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  // ── Video URL builder ────────────────────────────────────────────────────
  const videoUrl = useMemo(() => {
    if (!movie.trailerUrl) return '';
    try {
      let finalUrl = movie.trailerUrl;
      if (!finalUrl.includes('http')) {
        finalUrl = `https://www.youtube.com/embed/${finalUrl}`;
      } else if (finalUrl.includes('watch?v=')) {
        finalUrl = finalUrl.replace('watch?v=', 'embed/');
      } else if (finalUrl.includes('youtu.be/')) {
        finalUrl = finalUrl.replace('youtu.be/', 'www.youtube.com/embed/');
      }
      const url = new URL(finalUrl);
      url.searchParams.set('autoplay', '1');
      url.searchParams.set('enablejsapi', '1');
      url.searchParams.set('rel', '0');
      if (!showResumePrompt && savedProgress?.last_position) {
        url.searchParams.set('start', Math.floor(savedProgress.last_position).toString());
      }
      return url.toString();
    } catch (e) {
      return '';
    }
  }, [movie.trailerUrl, showResumePrompt, savedProgress]);

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handlePlay = useCallback((episode = 1) => {
    // BUG-FIX: don't close modal before calling onRequireLogin — jarring UX
    if (!user) { onRequireLogin(); return; }

    setIsPlayerLoading(true);
    setCurrentEpisode(episode);
    setShowResumePrompt(false);
    setView('player');
    setCurrentTime(0);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.load(); // Force reload video for new source
    }

    // Artificial "Smooth" loading delay
    setTimeout(() => {
      setIsPlayerLoading(false);
    }, 800);

    // Scroll the modal container to top so the player is immediately visible
    setTimeout(() => modalContentRef.current?.scrollTo({ top: 0, behavior: 'smooth' }), 50);
  }, [user, onRequireLogin]);

  const handleLike = () => {
    if (isLiked) {
      setIsLiked(false);
      setLikeCount(c => c - 1);
    } else {
      setIsLiked(true);
      setLikeCount(c => c + 1);
    }
  };

  // BUG-FIX: scrollIntoView doesn't work inside a scroll container.
  // Scroll the modal's own scrollable div to 0 instead.
  const handleBackToTop = () => {
    modalContentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goEpisode = (ep: number) => {
    handlePlay(ep);
  };

  // LOGIC SHIELD: Dynamic Episode Count from Static Data
  const episodesCount = useMemo(() => {
    if (!isSeries) return 1;
    // Check if we have specific comment data for this title, it often contains the true episode count
    const stats = getContentStats(movie.title);
    return stats.episodes || movie.seasons || DEFAULT_EPISODES;
  }, [isSeries, movie.title, movie.seasons]);

  const handleCommentSubmit = async (e: React.FormEvent | React.MouseEvent) => {
    e.preventDefault();
    if (!user) { onRequireLogin(); return; }
    if (!newComment.trim() || isSubmittingComment) return;

    setIsSubmittingComment(true);
    const result = await postComment(movie.id, newComment, isSeries ? currentEpisode : undefined);

    if (result) {
      const newlyAdded: Comment = {
        id: result.id,
        username: result.username,
        avatar: result.avatar || DEFAULT_AVATAR,
        text: result.text,
        likes: 0,
        time: 'Just now'
      };
      setComments(prev => [newlyAdded, ...prev]);
      setLocalCommentCount(prev => prev + 1);
      setNewComment('');
    } else {
      console.error("[FlixMix] Comment Post Failed. Likely Database Sync Issue.");
      alert("⚠️ Comment submission failed: This content may not be in the database yet. Please run the seed script to sync data.");
    }
    setIsSubmittingComment(false);
  };

  // ── More like this ───────────────────────────────────────────────────────
  const moreLikeThis = useMemo(() => {
    if (!allContent.length) return [];
    const currentGenres = movie.genres || [];
    return allContent
      .filter(item => item.id !== movie.id && (item.genres || []).some(g => currentGenres.includes(g)))
      .sort((a, b) => (b.rating || 0) - (a.rating || 0))
      .slice(0, 9);
  }, [allContent, movie]);

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div
      className="fixed inset-0 bg-black/90 backdrop-blur-md z-[100] flex items-center justify-center p-0 md:p-4 overflow-hidden animate-backdrop-in"
      onClick={onClose}
    >
      <div
        ref={modalContentRef}
        className="bg-gray-900 w-full max-w-5xl h-full md:h-auto md:max-h-[92vh] md:rounded-2xl shadow-2xl overflow-y-auto relative animate-modal-in scrollbar-hide"
        onClick={e => e.stopPropagation()}
      >
        {/* ── Close button ── */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-[110] bg-gray-900/60 hover:bg-red-600 text-white p-2 rounded-full backdrop-blur-md transition-all duration-300 group"
        >
          <Icon name="close" className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" />
        </button>

        {/* ══════════════ PLAYER VIEW ══════════════ */}
        {view === 'player' ? (
          <div className="flex flex-col min-h-full">

            <div
              ref={playerSectionRef}
              onMouseMove={handleMouseMove}
              onMouseLeave={() => isPlaying && setShowControls(false)}
              className="w-full aspect-video bg-black flex flex-col items-center justify-center relative flex-shrink-0 group overflow-hidden"
            >
              {/* Top Chrome */}
              <div className={`absolute top-0 left-0 w-full p-6 z-[110] player-top-gradient flex items-center justify-between transition-all duration-500 ${showControls ? 'opacity-100 translate-y-0' : 'player-top-chrome-hidden'}`}>
                <button
                  onClick={() => setView('details')}
                  className="bg-gray-900/40 hover:bg-red-600 text-white px-4 py-2 rounded-full flex items-center gap-2 backdrop-blur-md transition-all font-bold text-sm border border-white/10"
                >
                  <Icon name="back" className="w-4 h-4" /> Exit Player
                </button>

                {isSeries && (
                  <div className="flex items-center gap-2">
                    <button
                      disabled={currentEpisode <= 1}
                      onClick={() => goEpisode(currentEpisode - 1)}
                      className="player-control-btn bg-black/40 disabled:opacity-30 flex items-center gap-1 border border-white/5"
                    >
                      <Icon name="chevron-left" className="w-3 h-3" /> Prev
                    </button>
                    <span className="bg-red-600 text-white text-xs font-black px-4 py-1.5 rounded-full shadow-lg shadow-red-900/20">
                      {SEASON}x{String(currentEpisode).padStart(2, '0')}
                    </span>
                    <button
                      disabled={currentEpisode >= episodesCount}
                      onClick={() => goEpisode(currentEpisode + 1)}
                      className="player-control-btn bg-black/40 disabled:opacity-30 flex items-center gap-1 border border-white/5"
                    >
                      Next <Icon name="chevron-right" className="w-3 h-3" />
                    </button>
                  </div>
                )}
                <div className="w-32 hidden md:block" /> {/* Balance spacer */}
              </div>

              {/* Central Actions Overlay */}
              <div
                className="absolute inset-0 z-[105] flex items-center justify-center pointer-events-auto"
                onClick={togglePlay}
              >
                {lastCenterAction && (
                  <div key={lastCenterAction + currentTime} className="player-center-icon animate">
                    <Icon name={lastCenterAction === 'play' ? 'play' : 'pause'} className="w-10 h-10 text-white" />
                  </div>
                )}
              </div>

              {/* Video Element */}
              <video
                ref={videoRef}
                src={isSeries ? `/src/vid/ep${currentEpisode}.mp4` : `/src/vid/all.mp4`}
                onError={(e) => {
                  // Fallback to all.mp4 if episode-specific file fails
                  const target = e.target as HTMLVideoElement;
                  if (target.src !== `${window.location.origin}/src/vid/all.mp4`) {
                    target.src = '/src/vid/all.mp4';
                  }
                }}
                autoPlay
                onClick={togglePlay}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                className={`w-full h-full object-contain cursor-pointer transition-opacity duration-300 ${isPlayerLoading ? 'opacity-0' : 'opacity-100'}`}
              />

              {/* Loading Spinner */}
              {isPlayerLoading && (
                <div className="absolute inset-0 z-[120] flex flex-col items-center justify-center bg-black gap-4 animate-fadeIn">
                  <div className="w-12 h-12 border-4 border-red-600/30 border-t-red-600 rounded-full animate-spin"></div>
                  <span className="text-white/50 text-xs font-bold tracking-widest uppercase">Loading Episode {currentEpisode}...</span>
                </div>
              )}

              {/* Bottom Chrome */}
              <div className={`absolute bottom-0 left-0 w-full p-6 z-[110] player-controls-gradient transition-all duration-500 ${showControls ? 'opacity-100 translate-y-0' : 'player-chrome-hidden'}`}>
                {/* Progress Bar */}
                <div className="mb-4 group/progress">
                  <input
                    type="range"
                    min="0"
                    max={duration || 100}
                    value={currentTime}
                    onChange={handleSeek}
                    onMouseDown={() => setIsSeeking(true)}
                    onMouseUp={() => setIsSeeking(false)}
                    className="player-range"
                    style={{
                      background: `linear-gradient(to right, #dc2626 ${(currentTime / duration) * 100}%, rgba(255,255,255,0.2) ${(currentTime / duration) * 100}%)`
                    }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <button onClick={togglePlay} className="player-control-btn scale-125">
                      <Icon name={isPlaying ? 'pause' : 'play'} className="w-6 h-6" />
                    </button>

                    <div className="flex items-center gap-3 group/volume">
                      <button onClick={toggleMute} className="player-control-btn">
                        <Icon name={isMuted || volume === 0 ? 'volume-x' : volume < 0.5 ? 'volume-1' : 'volume-2'} className="w-5 h-5" />
                      </button>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={isMuted ? 0 : volume}
                        onChange={handleVolumeChange}
                        className="w-0 group-hover/volume:w-20 transition-all duration-300 accent-red-600 appearance-none h-1 bg-white/20 rounded-lg cursor-pointer"
                      />
                    </div>

                    <div className="text-white/90 text-sm font-black tracking-tight ml-2 font-mono">
                      {formatTime(currentTime)} <span className="text-white/30">/</span> {formatTime(duration)}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button onClick={toggleFullscreen} className="player-control-btn">
                      <Icon name={isFullscreen ? 'minimize' : 'maximize'} className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Player Info Bar ── */}
            <div className="px-4 md:px-8 py-4 border-b border-white/5 bg-gray-900">
              <h2 className="text-xl font-black text-white leading-tight">
                {isSeries
                  ? <>{movie.title} <span className="text-red-500 font-extrabold">{SEASON}x{String(currentEpisode).padStart(2, '0')}</span></>
                  : movie.title
                }
              </h2>
              <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-gray-400 font-medium">
                <span>{movie.year}</span>
                <span>•</span>
                <span className="bg-white/10 px-2 py-0.5 rounded uppercase tracking-widest text-[10px]">{movie.type}</span>
                <span>•</span>
                <span className="flex items-center gap-1 text-green-400">
                  <Icon name="star" className="w-3 h-3" />
                  {Number(movie.rating || 0).toFixed(1)}
                </span>
              </div>
            </div>

            {/* ── Stats Row ── */}
            <div className="px-4 md:px-8 py-4 flex flex-wrap items-center gap-4 border-b border-white/5 bg-gray-900/80">

              {/* Views */}
              <div className="flex items-center gap-1.5 text-gray-400 text-sm font-semibold">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                <span>{formatNumber(activeViews)} Views</span>
              </div>

              {/* Like button */}
              <button
                onClick={handleLike}
                className={`flex items-center gap-1.5 text-sm font-bold rounded-full px-4 py-1.5 transition-all duration-200 ${isLiked ? 'bg-red-600 text-white scale-105' : 'bg-white/10 text-gray-300 hover:bg-white/20'}`}
              >
                <svg className="w-4 h-4" fill={isLiked ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
                <span>{formatNumber(likeCount)}</span>
              </button>

              {/* Share button */}
              <button
                onClick={() => { try { navigator.share({ title: movie.title, url: window.location.href }); } catch { } }}
                className="flex items-center gap-1.5 text-sm font-bold rounded-full px-4 py-1.5 bg-white/10 text-gray-300 hover:bg-white/20 transition-all"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                <span>Share</span>
              </button>

              {/* Comment count */}
              <div className="flex items-center gap-1.5 text-gray-400 text-sm font-semibold ml-auto">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <span>{formatNumber(contentStats.commentCount)} Comments</span>
              </div>
            </div>

            {/* ── Episode Navigator (below video, series/anime only) ── */}
            {isSeries && (
              <div className="px-4 md:px-8 py-4 border-b border-white/5 bg-gray-900/60">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-black text-white">Episodes</h3>
                  <span className="text-xs text-gray-500 bg-gray-800 px-2 py-1 rounded-full">Season {SEASON}</span>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                  {Array.from({ length: episodesCount }, (_, i) => i + 1).map(ep => (
                    <button
                      key={ep}
                      onClick={() => goEpisode(ep)}
                      className={`flex-shrink-0 w-10 h-10 rounded-lg font-black text-sm transition-all duration-200 ${currentEpisode === ep
                        ? 'bg-red-600 text-white scale-110 shadow-lg shadow-red-900/40'
                        : 'bg-white/10 text-gray-400 hover:bg-white/20 hover:text-white'
                        }`}
                    >
                      {ep}
                    </button>
                  ))}
                </div>
                <div className="flex justify-between mt-3">
                  <button
                    disabled={currentEpisode <= 1}
                    onClick={() => goEpisode(currentEpisode - 1)}
                    className="flex items-center gap-1.5 text-xs font-bold text-gray-400 disabled:opacity-30 hover:text-white transition-colors"
                  >
                    <Icon name="chevron-left" className="w-4 h-4" />
                    {currentEpisode > 1 ? `Ep ${currentEpisode - 1}` : 'No previous episode'}
                  </button>
                  <button
                    disabled={currentEpisode >= episodesCount}
                    onClick={() => goEpisode(currentEpisode + 1)}
                    className="flex items-center gap-1.5 text-xs font-bold text-gray-400 disabled:opacity-30 hover:text-white transition-colors"
                  >
                    {currentEpisode < episodesCount ? `Ep ${currentEpisode + 1}` : 'No next episode'}
                    <Icon name="chevron-right" className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ── Comments Section ── */}
            <div className="px-4 md:px-8 py-6 bg-gray-900 flex-1">
              <h3 className="text-lg font-black text-white mb-4 flex items-center gap-2">
                <span>Comments</span>
                <span className="text-sm font-bold text-gray-500 bg-gray-800 px-2 py-0.5 rounded-full">
                  {formatNumber(localCommentCount)}
                </span>
              </h3>

              {/* Comment Input Area */}
              <div className="flex gap-4 mb-8">
                <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 bg-gray-800 border border-white/10">
                  <img
                    src={user?.avatar || '/src/img/data/user/admin.jpg'}
                    alt="Current User"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 relative group">
                  <form onSubmit={handleCommentSubmit}>
                    <input
                      type="text"
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder={isSeries ? `What did you think of ${movie.title} ${SEASON}x${String(currentEpisode).padStart(2, '0')}?` : `What did you think of ${movie.title}?`}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:border-red-600 focus:bg-white/10 transition-all placeholder:text-gray-500 pr-12"
                    />
                    <button
                      type="submit"
                      disabled={!newComment.trim() || isSubmittingComment}
                      className={`absolute right-3 top-1/2 -translate-y-1/2 text-red-500 hover:text-red-400 p-1 transition-all
                        ${newComment.trim() ? 'opacity-100' : 'opacity-0'}
                        ${isSubmittingComment ? 'animate-pulse' : ''}
                      `}
                    >
                      {isSubmittingComment ? (
                        <div className="w-5 h-5 border-2 border-red-600/30 border-t-red-600 rounded-full animate-spin"></div>
                      ) : (
                        <Icon name="send" className="w-5 h-5 fill-current" />
                      )}
                    </button>
                  </form>
                </div>
              </div>
              <div className="space-y-5 relative">
                {isCommentsLoading && comments.length === 0 && (
                  <div className="py-10 flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-2 border-red-600/30 border-t-red-600 rounded-full animate-spin"></div>
                    <span className="text-xs text-gray-600 font-bold uppercase tracking-widest">Fetching Comments...</span>
                  </div>
                )}
                {comments.map(comment => (
                  <div key={`${movie.id}-${currentEpisode}-${comment.id}`} className="flex gap-3 group animate-fadeIn">
                    {/* Avatar */}
                    <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 border-2 border-white/10 group-hover:border-red-600/50 transition-colors bg-gray-800">
                      <img
                        src={comment.avatar || DEFAULT_AVATAR}
                        alt={comment.username}
                        className="w-full h-full object-cover"
                        onError={e => { (e.target as HTMLImageElement).src = DEFAULT_AVATAR; }}
                      />
                    </div>
                    {/* Content */}
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-black text-white">{comment.username}</span>
                        <span className="text-[10px] text-gray-600 font-bold uppercase">{comment.time}</span>
                      </div>
                      <p className="text-sm text-gray-300 leading-relaxed">{comment.text}</p>
                      <div className="flex items-center gap-3 mt-2">
                        <button className="flex items-center gap-1 text-xs text-gray-500 hover:text-red-500 transition-colors font-semibold">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                          </svg>
                          {formatNumber(comment.likes)}
                        </button>
                        <button className="text-xs text-gray-600 hover:text-gray-400 transition-colors font-semibold">Reply</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

        ) : (
          /* ══════════════ DETAILS VIEW ══════════════ */
          <div className="flex flex-col">
            {/* ── Backdrop + Hero ── */}
            <div className="relative w-full aspect-video md:aspect-[21/9] flex-shrink-0 overflow-hidden">
              <img
                src={movie.backdropUrl}
                alt={movie.title}
                className="w-full h-full object-cover object-center block"
                onError={e => {
                  const t = e.target as HTMLImageElement;
                  // BUG-FIX: correct path — images live in /hero/ subfolder
                  if (!t.src.includes('hero/BlindSeer')) t.src = '/src/img/data/hero/BlindSeer.jpg';
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/20 to-transparent" />

              <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10 space-y-4">
                <h2 className="text-3xl md:text-5xl font-black text-white tracking-tighter drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                  {movie.title}
                </h2>

                {/* Quick stats preview */}
                <div className="flex flex-wrap items-center gap-3 text-xs md:text-sm font-bold text-white/90">
                  <div className="flex items-center text-green-400">
                    <Icon name="star" className="w-4 h-4 mr-1" />
                    {Number(movie.rating || 0).toFixed(1)}
                  </div>
                  <span className="opacity-50">•</span>
                  <span>{movie.year}</span>
                  <span className="opacity-50">•</span>
                  <span className="bg-white/20 px-2 py-0.5 rounded uppercase tracking-widest text-[10px]">{movie.type}</span>
                  <span className="opacity-50">•</span>
                  <span className="flex items-center gap-1 text-gray-300">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    {formatNumber(contentStats.views)}
                  </span>
                  {movie.seasons && (
                    <><span className="opacity-50">•</span><span>{movie.seasons} Seasons</span></>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <button
                    onClick={() => handlePlay(1)}
                    className="bg-white text-black hover:bg-red-600 hover:text-white px-8 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all duration-300 transform active:scale-95 shadow-xl"
                  >
                    <Icon name="play" className="w-5 h-5 fill-current" /> Play
                  </button>
                  <button
                    onClick={() => onToggleMyList(movie)}
                    className="bg-gray-500/30 hover:bg-gray-500/50 text-white px-8 py-3 rounded-xl font-bold flex items-center justify-center gap-2 backdrop-blur-md border border-white/10 transition-all duration-300 transform active:scale-95"
                  >
                    <Icon name={isInMyList ? 'check' : 'plus'} className="w-5 h-5" />
                    {isInMyList ? 'In List' : 'My List'}
                  </button>
                </div>
              </div>

              {showResumePrompt && savedProgress && (
                <div className="absolute inset-0 flex items-center justify-center z-50 bg-black/40 backdrop-blur-[2px]">
                  <div className="glass-panel p-8 rounded-2xl border border-white/10 text-center animate-modal-in max-w-sm mx-4">
                    <h4 className="text-xl font-bold mb-2">Resume where you left off?</h4>
                    <p className="text-gray-400 text-sm mb-6">
                      Last watched at {Math.floor(savedProgress.last_position / 60)}m {Math.floor(savedProgress.last_position % 60)}s
                    </p>
                    <div className="flex gap-4">
                      {/* BUG-FIX: Resume should keep savedProgress so videoUrl injects ?start=
                          We switch to player view WITHOUT calling handlePlay (which resets progress) */}
                      <button
                        onClick={() => { if (!user) { onRequireLogin(); return; } setView('player'); setShowResumePrompt(false); }}
                        className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl font-bold transition-all"
                      >Resume</button>
                      <button
                        onClick={() => { setSavedProgress(null); setShowResumePrompt(false); handlePlay(1); }}
                        className="flex-1 bg-white/10 hover:bg-white/20 text-white py-3 rounded-xl font-bold transition-all"
                      >Start Over</button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* ── Details Body ── */}
            <div className="p-6 md:p-10 space-y-10">
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-10">
                <div className="space-y-4">
                  <p className="text-xl text-gray-200 leading-relaxed font-medium">{movie.description}</p>
                </div>
                <div className="space-y-6 text-sm">
                  <div>
                    <span className="text-gray-500 font-bold uppercase tracking-widest block mb-2">Cast</span>
                    <div className="flex flex-wrap gap-2 uppercase font-semibold text-xs text-white/70">
                      {(movie.cast || []).map((actor, idx) => (
                        <span key={idx} className="bg-white/5 border border-white/5 px-2 py-1 rounded hover:bg-white/10 transition-colors cursor-default">{actor}</span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-500 font-bold uppercase tracking-widest block mb-1">Director</span>
                    <p className="text-white font-bold">{movie.director || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-gray-500 font-bold uppercase tracking-widest block mb-2">Genres</span>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {(movie.genres || []).map((genre, idx) => (
                        <span key={idx} className="border border-white/10 px-3 py-1 rounded-full text-white/50">{genre}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Episodes list (details view, series/anime only — hidden for movies) ── */}
              {isSeries && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-l-4 border-red-600 pl-4">
                    <h3 className="text-2xl font-bold tracking-tight">Episodes</h3>
                    <span className="text-sm font-bold text-gray-500 bg-gray-800 px-3 py-1 rounded-full">Season {SEASON}</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {Array.from({ length: episodesCount }, (_, i) => i + 1).map(ep => (
                      <div
                        key={ep}
                        onClick={() => handlePlay(ep)}
                        className="group flex items-center gap-4 p-3 rounded-xl hover:bg-white/5 transition-all cursor-pointer border border-transparent hover:border-white/10"
                      >
                        <div className="text-gray-500 font-black text-xl w-8 text-center group-hover:text-red-600 transition-colors">{ep}</div>
                        <div className="relative w-28 sm:w-32 aspect-video rounded-lg overflow-hidden flex-shrink-0 bg-gray-800">
                          <img
                            src={movie.backdropUrl || movie.posterUrl || '/src/img/data/hero/BlindSeer.jpg'}
                            className="w-full h-full object-cover opacity-50 group-hover:scale-110 transition-transform duration-500"
                            alt=""
                            onError={e => { (e.target as HTMLImageElement).src = '/src/img/data/hero/BlindSeer.jpg'; }}
                          />
                          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                            <Icon name="play" className="w-7 h-7 text-white fill-current" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1 gap-2">
                            <h4 className="font-bold text-white group-hover:text-red-500 transition-colors truncate">
                              {movie.title} <span className="text-red-500">{SEASON}x{String(ep).padStart(2, '0')}</span>
                            </h4>
                            <span className="text-xs text-gray-500 font-medium flex-shrink-0">45 min</span>
                          </div>
                          <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">
                            Episode {ep} escalates the tension with unexpected revelations that shift the entire narrative.
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── More Like This ── */}
              {moreLikeThis.length > 0 && (
                <div className="space-y-6">
                  <h3 className="text-2xl font-bold tracking-tight border-l-4 border-red-600 pl-4">More Like This</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {moreLikeThis.map(item => (
                      <div key={item.id} className="transform hover:scale-[1.02] transition-transform duration-300">
                        <ContentCard item={item} onClick={() => { }} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Back to Top (floating, player view only) ── */}
        {view === 'player' && showBackToTop && (
          <button
            onClick={handleBackToTop}
            className="fixed bottom-8 right-8 z-[120] bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-full font-bold text-sm shadow-xl flex items-center gap-2 transition-all animate-fadeIn"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 11l7-7 7 7M5 19l7-7 7 7" />
            </svg>
            Back to Video
          </button>
        )}
      </div>
    </div>
  );
};

export default MovieModal;