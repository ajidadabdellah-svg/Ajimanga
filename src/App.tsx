/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, MouseEvent } from 'react';
import { 
  Menu, 
  Bell, 
  Search, 
  Bookmark, 
  Settings as SettingsIcon, 
  Flame, 
  Star, 
  BookOpen, 
  ChevronLeft, 
  Download, 
  ArrowLeft, 
  MoreVertical, 
  Lock, 
  CheckCircle2, 
  Send, 
  Sparkles, 
  Eye, 
  Sun, 
  RefreshCw, 
  PlusCircle, 
  Heart, 
  MessageSquare,
  HelpCircle,
  X,
  Volume2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
const MANGA_DATABASE = [
  {
    id: 'solo-leveling',
    title: 'سولو ليفلينج',
    titleEn: 'Solo Leveling',
    cover: '',
    banner: '',
    categories: ['أكشن'],
    rating: 4.9,
    status: 'مستمر',
    chaptersCount: 1,
    synopsis: '',
  }
];

const INITIAL_CHAPTERS = [
  {
    id: 'sl-152',
    mangaId: 'solo-leveling',
    number: 152,
    title: 'الفصل الأول',
    timeAgo: 'قبل سنة',
    isPremiumLocked: false,
    pages: []
  }
];

const INITIAL_COMMENTS: any[] = [];
const POPULAR_CHIPS: any[] = [];
const SEARCH_TRENDING_ITEMS: any[] = [];
import { Manga, Chapter, Comment, ReadingProgress, ReaderSettings } from './types';

const CardSkeleton = () => (
  <div className="flex-shrink-0 w-40 animate-pulse space-y-3">
    <div className="aspect-[2/3] w-full bg-[#201c29] rounded-2xl border border-white/5" />
    <div className="space-y-2">
      <div className="h-3.5 bg-[#201c29] rounded-full w-3/4" />
      <div className="h-2.5 bg-[#201c29] rounded-full w-1/2" />
    </div>
  </div>
);

// High frame-rate spring configurations (Optimized up to 120Hz/120 FPS via GPU layer-composition)
const HIGH_FPS_TRANSITION = {
  type: "spring",
  stiffness: 420,
  damping: 35,
  mass: 0.9,
};

const HIGH_FPS_ANIMATION_PROPS = {
  transition: HIGH_FPS_TRANSITION,
  style: { willChange: "transform, opacity" } as React.CSSProperties
};

const AnimatedEmoji = ({ children, className }: { children: React.ReactNode; className?: string }) => {
  return (
    <motion.span
      className={`inline-block select-none ${className || ''}`}
      animate={{
        scale: [1, 1.15, 1],
        rotate: [0, 6, -6, 0],
      }}
      transition={{
        duration: 3,
        repeat: Infinity,
        ease: "easeInOut"
      }}
      style={{ display: 'inline-block', originX: 0.5, originY: 0.5 }}
    >
      {children}
    </motion.span>
  );
};

const AnimatedIcon = ({ children, delay = 0, type = "bounce" }: { children: React.ReactNode; delay?: number; type?: 'bounce' | 'spin' | 'pulse' }) => {
  const variants = {
    bounce: {
      y: [0, -4, 0],
      transition: { duration: 1.8, repeat: Infinity, ease: "easeInOut", delay }
    },
    spin: {
      rotate: 360,
      transition: { duration: 8, repeat: Infinity, ease: "linear" }
    },
    pulse: {
      scale: [1, 1.08, 1],
      transition: { duration: 2, repeat: Infinity, ease: "easeInOut", delay }
    }
  };

  return (
    <motion.span
      className="inline-block"
      animate={type === 'bounce' ? variants.bounce : type === 'spin' ? variants.spin : variants.pulse}
      whileHover={{ scale: 1.2, rotate: type === 'bounce' ? 8 : 0 }}
      whileTap={{ scale: 0.88 }}
      style={{ display: 'inline-block', willChange: "transform" }}
    >
      {children}
    </motion.span>
  );
};

export default function App() {
  // Navigation & Viewport Routing States
  const [currentTab, setCurrentTab] = useState<'home' | 'search' | 'library' | 'settings'>('home');
  const [selectedMangaId, setSelectedMangaId] = useState<string | null>(null);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  
  // Platform Economy & Locked Content
  const [userCoins, setUserCoins] = useState<number>(() => {
    const saved = localStorage.getItem('user_coins');
    return saved ? parseInt(saved, 10) : 120;
  });
  const [unlockedChapters, setUnlockedChapters] = useState<Set<string>>(() => {
    const saved = localStorage.getItem('unlocked_chapters');
    return saved ? new Set(JSON.parse(saved)) : new Set<string>();
  });
  const [favorites, setFavorites] = useState<Set<string>>(() => {
    const saved = localStorage.getItem('favorite_manga');
    return saved ? new Set(JSON.parse(saved)) : new Set<string>();
  });

  const [favoritesMetadata, setFavoritesMetadata] = useState<Record<string, any>>(() => {
    const saved = localStorage.getItem('favorites_metadata');
    return saved ? JSON.parse(saved) : {};
  });

  const [mangaStatuses, setMangaStatuses] = useState<Record<string, 'reading' | 'want' | 'read'>>(() => {
    const saved = localStorage.getItem('manga_statuses');
    return saved ? JSON.parse(saved) : {};
  });

  const [searchedMangas, setSearchedMangas] = useState<any[]>(() => {
    const saved = localStorage.getItem('searched_mangas');
    return saved ? JSON.parse(saved) : [];
  });

  const [libraryActiveFilter, setLibraryActiveFilter] = useState<'all' | 'reading' | 'want' | 'read'>('all');

  // Reading Experience trackers
  const [readingProgress, setReadingProgress] = useState<ReadingProgress[]>(() => {
    const saved = localStorage.getItem('reading_progress');
    return saved ? JSON.parse(saved) : [];
  });

  // UI state controllers
  const [showProfileDrawer, setShowProfileDrawer] = useState<boolean>(false);
  const [showNotificationPopup, setShowNotificationPopup] = useState<boolean>(false);
  const [showUnlockModal, setShowUnlockModal] = useState<Chapter | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchHistory, setSearchHistory] = useState<string[]>(() => {
    const saved = localStorage.getItem('search_history');
    return saved ? JSON.parse(saved) : [];
  });
  const [categoryFilter, setCategoryFilter] = useState<string>('الكل');
  
  // Reader Engine Settings
  const [readerSettings, setReaderSettings] = useState<ReaderSettings>({
    direction: 'vertical',
    webtoonGap: 'none',
    fullWidthImages: false,
    smartZoom: true,
    continuousScroll: true,
    comfortLevel: 0, // Opacity indicator for Eye Comfort warm light
  });
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [showReaderUI, setShowReaderUI] = useState<boolean>(true);
  const [readerCurrentPage, setReaderCurrentPage] = useState<number>(15);
  const [readerTotalPages, setReaderTotalPages] = useState<number>(64);
  const [readerProgressPercent, setReaderProgressPercent] = useState<number>(24);

  // Manga Details - Comments Data (supports dynamic comments adding + Generative AI feedback)
  const [commentsList, setCommentsList] = useState<Comment[]>(INITIAL_COMMENTS);
  const [newCommentText, setNewCommentText] = useState<string>('');
  const [isGeneratingAiComment, setIsGeneratingAiComment] = useState<boolean>(false);

  // AI Floating Assistant Drawer
  const [isCompanionOpen, setIsCompanionOpen] = useState<boolean>(false);
  const [companionMessages, setCompanionMessages] = useState<Array<{ sender: 'user' | 'ai'; text: string; time: string }>>([
    {
      sender: 'ai',
      text: 'مرحباً بك! أنا مرافق الذكاء الاصطناعي اجي 🔮. أنا هنا لمساعدتك كمساعد شخصي تقني ومترجم للغات. التزاماً بخصوصيتك ومتعتك، تم برمجتي بألا أحاكي أو أقلد رسائل وتعليقات الناس الحقيقيين، وأيضاً ألا أتكلم أو أعلق على تفاصيل وأحداث المنهوا التي تقرأها حالياً لتجنب حرق الأحداث أو التشويش عليك. كيف يمكنني مساعدتك اليوم؟ ✨',
      time: 'الآن'
    }
  ]);
  const [companionInputText, setCompanionInputText] = useState<string>('');
  const [isCompanionLoading, setIsCompanionLoading] = useState<boolean>(false);

  // Search recommendation states (Gemini API backed)
  const [aiRecommendationText, setAiRecommendationText] = useState<string>('');
  const [isGeneratingAiRec, setIsGeneratingAiRec] = useState<boolean>(false);

  // ----------------------------------------------------
  // Azora Moon API Integration States, Handlers & Cache
  // ----------------------------------------------------
  const [azoraSource, setAzoraSource] = useState<'local' | 'azora'>('azora'); // Default to Azora source in AjiManga
  const [azoraItems, setAzoraItems] = useState<any[]>([]);
  const [azoraLoading, setAzoraLoading] = useState<boolean>(false);
  const [azoraError, setAzoraError] = useState<string | null>(null);

  // Separate states for search results to avoid overwriting trending/home items
  const [azoraSearchResults, setAzoraSearchResults] = useState<any[]>([]);
  const [azoraSearchLoading, setAzoraSearchLoading] = useState<boolean>(false);
  const [azoraSearchError, setAzoraSearchError] = useState<string | null>(null);

  const [selectedAzoraPost, setSelectedAzoraPost] = useState<any | null>(null);
  
  // Chapter rendering state
  const [selectedAzoraChapter, setSelectedAzoraChapter] = useState<{ 
    seriesSlug: string; 
    chapterSlug: string; 
    chapterNumber: number; 
    title: string; 
    isLocked?: boolean;
    id?: string;
  } | null>(null);
  
  const [azoraPages, setAzoraPages] = useState<string[]>([]);
  const [loadedChapters, setLoadedChapters] = useState<any[]>([]);
  const [loadingNextChapter, setLoadingNextChapter] = useState<boolean>(false);
  const [loadingPages, setLoadingPages] = useState<boolean>(false);
  const [pagesError, setPagesError] = useState<string | null>(null);
  const [activeNextChapter, setActiveNextChapter] = useState<any>(null);
  const [activePrevChapter, setActivePrevChapter] = useState<any>(null);
  
  // Comments and reactions state
  const [azoraComments, setAzoraComments] = useState<any[]>([]);
  const [loadingComments, setLoadingComments] = useState<boolean>(false);
  const [azoraReactions, setAzoraReactions] = useState<any>(null);
  
  // Recommendations state
  const [azoraRecommendations, setAzoraRecommendations] = useState<any[]>([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState<boolean>(false);
  const [loadingChapters, setLoadingChapters] = useState<boolean>(false);
  
  // Home Recommendations states
  const [homeRecommendations, setHomeRecommendations] = useState<any[]>([]);
  const [loadingHomeRecommendations, setLoadingHomeRecommendations] = useState<boolean>(false);
  const [currentBannerIdx, setCurrentBannerIdx] = useState<number>(0);

  // Chapters Download Registry
  const [downloadedChapters, setDownloadedChapters] = useState<any[]>(() => {
    const saved = localStorage.getItem('downloaded_chapters');
    return saved ? JSON.parse(saved) : [];
  });
  const [downloadProgress, setDownloadProgress] = useState<Record<string, number>>({});

  // Library Navigation State
  const [libraryTab, setLibraryTab] = useState<'favorites' | 'downloads'>('favorites');

  // Double back-press mobile exit mechanism variables
  const [backClickCount, setBackClickCount] = useState<number>(0);
  const [showExitToast, setShowExitToast] = useState<boolean>(false);

  useEffect(() => {
    // Keep history structured to catch the back keypress
    window.history.pushState({ app: 'ajimanga' }, '');

    const handlePopState = (e: PopStateEvent) => {
      // Re-push immediately to intercept subsequent keystrokes
      window.history.pushState({ app: 'ajimanga' }, '');

      // Close overlays and readers in natural stack order before trying to exit
      if (selectedAzoraChapter) {
        setSelectedAzoraChapter(null);
        return;
      }
      if (selectedMangaId) {
        setSelectedMangaId(null);
        return;
      }
      if (selectedChapterId) {
        setSelectedChapterId(null);
        return;
      }
      if (showProfileDrawer) {
        setShowProfileDrawer(false);
        return;
      }

      // We are on home canvas: confirm double-back exit action
      setBackClickCount((prev) => {
        const nextCount = prev + 1;
        if (nextCount === 1) {
          setShowExitToast(true);
          setTimeout(() => {
            setBackClickCount(0);
            setShowExitToast(false);
          }, 2000);
        } else if (nextCount >= 2) {
          setShowExitToast(false);
          // Permitted exit trigger (e.g., standard browser closing, session end or notify)
          alert("👋 تم إغلاق وتأمين الجلسة. شكراً لمطالعتك أجي مانجا!");
          window.history.go(-2);
        }
        return nextCount;
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [selectedAzoraChapter, selectedMangaId, selectedChapterId, showProfileDrawer]);

  // Interface Colors Preset
  const [accentColor, setAccentColor] = useState<string>(() => {
    return localStorage.getItem('app_accent_color') || '#8b5cf6';
  });

  // Real view counts cache
  const [mangaRealViews, setMangaRealViews] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('manga_real_views');
    return saved ? JSON.parse(saved) : {};
  });

  const fetchRealViews = async (slug: string) => {
    if (!slug) return;
    try {
      const saved = localStorage.getItem('manga_real_views');
      const cachedMap = saved ? JSON.parse(saved) : {};
      if (cachedMap[slug] !== undefined) {
        return;
      }
      const res = await fetch(`/api/azora/post?postSlug=${encodeURIComponent(slug)}`);
      if (res.ok) {
        const data = await res.json();
        const postData = data.post || data;
        if (postData && postData.totalViews !== undefined) {
          setMangaRealViews(prev => {
            const next = { ...prev, [slug]: postData.totalViews };
            localStorage.setItem('manga_real_views', JSON.stringify(next));
            return next;
          });
        }
      }
    } catch (err) {
      console.error(`Error fetching real views for ${slug}:`, err);
    }
  };
  
  // Categorized Azora Posts lists (Trending, Latest, Recommended)
  const [trendingPosts, setTrendingPosts] = useState<any[]>([]);
  const [loadingTrending, setLoadingTrending] = useState<boolean>(false);
  const [trendingError, setTrendingError] = useState<string | null>(null);

  const [latestPosts, setLatestPosts] = useState<any[]>([]);
  const [loadingLatest, setLoadingLatest] = useState<boolean>(false);
  const [latestError, setLatestError] = useState<string | null>(null);

  const [recommendedPosts, setRecommendedPosts] = useState<any[]>([]);
  const [loadingRecommended, setLoadingRecommended] = useState<boolean>(false);
  const [recommendedError, setRecommendedError] = useState<string | null>(null);

  // Extra states for pagination and newly requested sections
  const [showLatestMorePage, setShowLatestMorePage] = useState<boolean>(false);
  const [latestMorePage, setLatestMorePage] = useState<number>(1);
  const [latestMoreTotalPages, setLatestMoreTotalPages] = useState<number>(1);
  const [latestMoreLoading, setLatestMoreLoading] = useState<boolean>(false);
  const [latestMorePosts, setLatestMorePosts] = useState<any[]>([]);

  const [mostViewedPosts, setMostViewedPosts] = useState<any[]>([]);
  const [loadingMostViewed, setLoadingMostViewed] = useState<boolean>(false);
  const [mostViewedError, setMostViewedError] = useState<string | null>(null);

  const [showMostViewedMorePage, setShowMostViewedMorePage] = useState<boolean>(false);
  const [mostViewedMorePage, setMostViewedMorePage] = useState<number>(1);
  const [mostViewedMoreTotalPages, setMostViewedMoreTotalPages] = useState<number>(1);
  const [mostViewedMoreLoading, setMostViewedMoreLoading] = useState<boolean>(false);
  const [mostViewedMorePosts, setMostViewedMorePosts] = useState<any[]>([]);

  // Notifications Page overlay controller
  const [showAllNotificationsPage, setShowAllNotificationsPage] = useState<boolean>(false);

  // Image loading failure retries configuration
  const [imageRetries, setImageRetries] = useState<Record<string, number>>({});
  
  // Client-side quick-access memory cache to make moving between pages instant
  const clientPagesCache = useRef<Record<string, string[]>>({});

  // Unified Azora Moon categorized post-loading mechanism
  const fetchAzoraHomeData = async () => {
    // 1. Fetch 🔥 Trending Posts
    setLoadingTrending(true);
    setTrendingError(null);
    try {
      const res = await fetch('/api/azora/posts?page=1&perPage=12&tag=hot');
      if (res.ok) {
        const data = await res.json();
        setTrendingPosts(data.posts || data || []);
      } else {
        throw new Error('فشل تحميل الأعمال الرائجة.');
      }
    } catch (err: any) {
      console.error('[Trending Fetch Error]:', err);
      setTrendingError(err.message || 'فشل الاتصال بخادم الرائد.');
    } finally {
      setLoadingTrending(false);
    }

    // 2. Fetch 🆕 Latest Additions with tag=new as requested
    setLoadingLatest(true);
    setLatestError(null);
    try {
      const res = await fetch('/api/azora/posts?page=1&perPage=12&tag=new');
      if (res.ok) {
        const data = await res.json();
        setLatestPosts(data.posts || data || []);
      } else {
        throw new Error('فشل تحميل الإضافات والتحديثات الجديدة.');
      }
    } catch (err: any) {
      console.error('[Latest Fetch Error]:', err);
      setLatestError(err.message || 'فشل الاتصال بخادم التحديثات.');
    } finally {
      setLoadingLatest(false);
    }

    // 2.5 Fetch 👁️ Most Viewed Posts using query with orderBy=totalViews
    setLoadingMostViewed(true);
    setMostViewedError(null);
    try {
      const res = await fetch('/api/azora/query?page=1&perPage=18&orderBy=totalViews');
      if (res.ok) {
        const data = await res.json();
        const posts = data.posts || data || [];
        setMostViewedPosts(posts);
        posts.forEach((p: any) => {
          if (p && p.slug) fetchRealViews(p.slug);
        });
      } else {
        throw new Error('فشل تحميل الأعمال الأكثر مشاهدة.');
      }
    } catch (err: any) {
      console.error('[Most Viewed Fetch Error]:', err);
      setMostViewedError(err.message || 'فشل الاتصال بخادم المشاهدات.');
    } finally {
      setLoadingMostViewed(false);
    }

    // 3. Fetch ⭐ Recommended Posts (Using recommended items with a distinct tag or recommendation proxy)
    setLoadingRecommended(true);
    setRecommendedError(null);
    try {
      const res = await fetch('/api/azora/recommendations?postId=1840&limit=12');
      if (res.ok) {
        const data = await res.json();
        setRecommendedPosts(data.recommendations || data || []);
      } else {
        // Fallback to query with recom tag
        const fallbackRes = await fetch('/api/azora/posts?page=1&perPage=12&tag=hot');
        if (fallbackRes.ok) {
          const fbData = await fallbackRes.json();
          // Slice a randomized list
          const list = fbData.posts || fbData || [];
          setRecommendedPosts(list.slice(0, 12).reverse());
        } else {
          throw new Error('فشل تحميل التوصيات.');
        }
      }
    } catch (err: any) {
      console.error('[Recommended Fetch Error]:', err);
      setRecommendedError(err.message || 'فشل الاتصال بخادم التوصيات المخصصة.');
    } finally {
      setLoadingRecommended(false);
    }
  };

  // Dedicated real-time search queries directly from Azora Moon servers
  const fetchAzoraSearch = async (term: string) => {
    if (!term.trim()) {
      setAzoraSearchResults([]);
      return;
    }
    setAzoraSearchLoading(true);
    setAzoraSearchError(null);
    try {
      const res = await fetch(`/api/azora/search?query=${encodeURIComponent(term)}`);
      if (!res.ok) throw new Error('فشل البحث في خوادم Azora Moon.');
      const data = await res.json();
      if (data && data.posts) {
        setAzoraSearchResults(data.posts);
      } else {
        setAzoraSearchResults([]);
      }
    } catch (err: any) {
      console.error('[Azora Search Error]:', err);
      setAzoraSearchError(err.message);
    } finally {
      setAzoraSearchLoading(false);
    }
  };

  // Fetch paginated Latest additions
  const fetchLatestMore = async (page: number) => {
    setLatestMoreLoading(true);
    try {
      const res = await fetch(`/api/azora/posts?page=${page}&perPage=12&tag=new`);
      if (res.ok) {
        const data = await res.json();
        setLatestMorePosts(data.posts || data || []);
        const total = data.total || data.count || data.totalPages || 120;
        setLatestMoreTotalPages(data.totalPages || Math.ceil(total / 12) || 10);
      }
    } catch (err) {
      console.error('Error fetching latest more posts:', err);
    } finally {
      setLatestMoreLoading(false);
    }
  };

  // Fetch paginated Most Viewed
  const fetchMostViewedMore = async (page: number) => {
    setMostViewedMoreLoading(true);
    try {
      const res = await fetch(`/api/azora/query?page=${page}&perPage=18&orderBy=totalViews`);
      if (res.ok) {
        const data = await res.json();
        const posts = data.posts || data || [];
        setMostViewedMorePosts(posts);
        posts.forEach((p: any) => {
          if (p && p.slug) fetchRealViews(p.slug);
        });
        const total = data.total || data.count || data.totalPages || 180;
        setMostViewedMoreTotalPages(data.totalPages || Math.ceil(total / 18) || 10);
      }
    } catch (err) {
      console.error('Error fetching most viewed more posts:', err);
    } finally {
      setMostViewedMoreLoading(false);
    }
  };

  // Trigger paginated loads on page change / sheet open
  useEffect(() => {
    if (showLatestMorePage) {
      fetchLatestMore(latestMorePage);
    }
  }, [latestMorePage, showLatestMorePage]);

  useEffect(() => {
    if (showMostViewedMorePage) {
      fetchMostViewedMore(mostViewedMorePage);
    }
  }, [mostViewedMorePage, showMostViewedMorePage]);

  // Load initial trending series once on mount
  useEffect(() => {
    fetchAzoraHomeData();
  }, []);

  // Trigger real-time search fetching when query changed (with simple debounce)
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAzoraSearch(searchQuery);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Handle comments, reactions, and detailed work/chapters retrieval via the new API when Azora Post is selected
  useEffect(() => {
    const seriesSlug = selectedAzoraPost?.slug;
    if (!seriesSlug) return;
    addToSearchHistoryAndRecentMangas(selectedAzoraPost);

    const fetchPostMeta = async () => {
      setLoadingComments(true);
      setLoadingRecommendations(true);
      setLoadingChapters(true);
      try {
        // Detailed work meta & chapters - MUST use the single /api/azora/post proxy
        const postRes = await fetch(`/api/azora/post?postSlug=${seriesSlug}`);
        let apiPostData: any = null;
        let countData: any = {};
        let totalChapsCount = 0;
        let firstChap: any = null;
        let lastChap: any = null;
        let chaptersList: any[] = [];

        if (postRes.ok) {
          const detailData = await postRes.json();
          if (detailData) {
            apiPostData = detailData.post || detailData;
            countData = detailData._count || apiPostData?._count || {};
            firstChap = detailData.firstChapter || apiPostData?.firstChapter;
            lastChap = detailData.lastChapter || apiPostData?.lastChapter;
            totalChapsCount = detailData.totalChapterCount !== undefined 
              ? detailData.totalChapterCount 
              : (countData.chapters || 0);
            const rawChapters = apiPostData?.chapters || detailData.chapters || [];
            const seenChaps = new Set<string>();
            chaptersList = rawChapters.filter((ch: any) => {
              if (!ch) return false;
              const uniqueKey = String(ch.id || ch.slug || ch.number || '');
              if (!uniqueKey || seenChaps.has(uniqueKey)) return false;
              seenChaps.add(uniqueKey);
              return true;
            });
          }
        }

        const postId = apiPostData?.id || selectedAzoraPost?.id;
        if (postId) {
          // Comments
          const commentsRes = await fetch(`/api/azora/comments?postId=${postId}`);
          if (commentsRes.ok) {
            const data = await commentsRes.json();
            setAzoraComments(data || []);
          } else {
            setAzoraComments([]);
          }
          
          // Reactions
          const reRes = await fetch(`/api/azora/reactions?postId=${postId}`);
          if (reRes.ok) {
            const data = await reRes.json();
            setAzoraReactions(data);
          } else {
            setAzoraReactions(null);
          }

          // Recommendations
          const recRes = await fetch(`/api/azora/recommendations?postId=${postId}&limit=5`);
          if (recRes.ok) {
            const data = await recRes.json();
            setAzoraRecommendations(data.recommendations || data || []);
          } else {
            setAzoraRecommendations([]);
          }
        }

        // Sort chapters correctly (1, 2, ...):
        // Descending by default for display, but we keep the sorting exact and full count.
        chaptersList.sort((a: any, b: any) => {
          const numA = a.number !== undefined ? Number(a.number) : parseFloat(a.slug?.replace(/[^0-9.]/g, '') || '0');
          const numB = b.number !== undefined ? Number(b.number) : parseFloat(b.slug?.replace(/[^0-9.]/g, '') || '0');
          return numB - numA; // Descending: Newest chapters first
        });

        // Hydrate selectedAzoraPost state in place
        setSelectedAzoraPost(prev => {
          if (!prev || prev.slug !== seriesSlug) return prev;
          return {
            ...prev,
            id: apiPostData?.id || prev.id,
            postTitle: apiPostData?.postTitle || prev.postTitle,
            postContent: apiPostData?.postContent || prev.postContent,
            featuredImage: apiPostData?.featuredImage || prev.featuredImage,
            banner: apiPostData?.banner || prev.banner,
            seriesType: apiPostData?.seriesType || prev.seriesType,
            seriesStatus: apiPostData?.seriesStatus || prev.seriesStatus,
            totalViews: apiPostData?.totalViews !== undefined ? apiPostData.totalViews : prev.totalViews,
            genres: apiPostData?.genres || prev.genres,
            _count: {
              ...prev._count,
              bookmarks: countData.bookmarks || 0,
              ratings: countData.ratings || 0,
              chapters: countData.chapters || totalChapsCount || chaptersList.length,
            },
            firstChapter: firstChap,
            lastChapter: lastChap,
            totalChapterCount: totalChapsCount || chaptersList.length,
            chapters: chaptersList
          };
        });

      } catch (err) {
        console.error('Error hydrating work metadata and chapters via new api:', err);
      } finally {
        setLoadingComments(false);
        setLoadingRecommendations(false);
        setLoadingChapters(false);
      }
    };
    fetchPostMeta();
  }, [selectedAzoraPost?.slug]);

  // HTML Preload collector side-effect that fetches chapter pages using direct Chapter ID
  useEffect(() => {
    if (!selectedAzoraChapter) return;
    const loadChapterPages = async () => {
      const { seriesSlug, chapterSlug } = selectedAzoraChapter;
      const cacheKey = `${seriesSlug}/${chapterSlug}`;

      if ((selectedAzoraChapter as any).isOffline) {
        setLoadingPages(true);
        const list = downloadedChapters;
        const foundItem = list.find((item: any) => item.id === selectedAzoraChapter.id);
        const pages = foundItem ? foundItem.pages : [];
        
        if (pages.length === 0) {
          setPagesError('عذراً، لم نتمكن من الحصول على صفحات هذا الفصل المحمل محلياً.');
          setLoadingPages(false);
          return;
        }
        
        setAzoraPages(pages);
        setLoadedChapters([{
          id: selectedAzoraChapter.id,
          chapterSlug,
          chapterNumber: selectedAzoraChapter.chapterNumber,
          title: selectedAzoraChapter.title,
          pages: pages,
          isLocked: false
        }]);
        setLoadingPages(false);
        setPagesError(null);
        setReaderTotalPages(pages.length);
        setReaderCurrentPage(1);
        setReaderProgressPercent(0);
        return;
      }
      
      // Look up target chapter ID in post chapters if not directly passed
      const chapterId = selectedAzoraChapter.id || 
        selectedAzoraPost?.chapters?.find((c: any) => c.slug === chapterSlug)?.id;

      if (!chapterId) {
        setPagesError('لم يتم العثور على معرّف ID للفصل المطلوب.');
        return;
      }

      // If we already have this chapter in our continuous list, skip resetting or re-fetching!
      const isAlreadyInList = loadedChapters.some(c => c.chapterSlug === chapterSlug);
      if (isAlreadyInList) {
        return;
      }

      if (readerScrollRef.current) {
        readerScrollRef.current.scrollTop = 0;
      }
      
      const startPage = selectedAzoraChapter.startPage || 1;

      // Serve from memory cache if already visited
      if (clientPagesCache.current[cacheKey]) {
        const pages = clientPagesCache.current[cacheKey];
        setAzoraPages(pages);
        setLoadedChapters([{
          id: chapterId,
          chapterSlug,
          chapterNumber: selectedAzoraChapter.chapterNumber,
          title: selectedAzoraChapter.title,
          pages,
          isLocked: selectedAzoraChapter.isLocked
        }]);
        setLoadingPages(false);
        setPagesError(null);
        const total = pages.length;
        setReaderTotalPages(total);
        setReaderCurrentPage(startPage);
        setReaderProgressPercent(total > 1 ? Math.min(100, Math.round(((startPage - 1) / (total - 1)) * 100)) : 0);
        saveAzoraProgress(seriesSlug, chapterSlug, selectedAzoraChapter.chapterNumber, total, chapterId, selectedAzoraChapter.title, startPage);
        
        if (startPage > 1 && readerSettings.direction !== 'horizontal') {
          setTimeout(() => {
            const el = document.getElementById(`page-${chapterId || chapterSlug}-${startPage - 1}`);
            if (el) {
              el.scrollIntoView({ behavior: 'auto', block: 'start' });
            }
          }, 350);
        }
        return;
      }

      setLoadingPages(true);
      setPagesError(null);
      setAzoraPages([]);
      setLoadedChapters([]);
      setActiveNextChapter(null);
      setActivePrevChapter(null);

      try {
        const res = await fetch(`/api/azora/chapter?chapterId=${encodeURIComponent(chapterId)}`);
        if (!res.ok) throw new Error('فشل الخادم في جلب صفحات هذا الفصل من قاعدة البيانات.');
        const data = await res.json();
        
        const chapterData = data.chapter || data;
        
        // Block access if not accessible
        if (chapterData.isAccessible === false) {
          throw new Error('عذراً، هذا الفصل غير متاح للقراءة حالياً بناءً على سياسة المطور أو حقوق الناشر.');
        }

        const rawImages = chapterData.images || data.images || [];
        
        // Sort images by order field ascending
        const sortedImages = [...rawImages]
          .sort((a: any, b: any) => (Number(a.order) || 0) - (Number(b.order) || 0))
          .map((img: any) => img.url);

        if (sortedImages.length > 0) {
          // Set pointers
          const nextChap = data.nextChapter || chapterData.nextChapter || null;
          const prevChap = data.previousChapter || data.prevChapter || chapterData.previousChapter || null;
          setActiveNextChapter(nextChap);
          setActivePrevChapter(prevChap);

          setAzoraPages(sortedImages);
          
          const title = chapterData.title || chapterData.chapterName || selectedAzoraChapter.title;
          const num = chapterData.number !== undefined ? Number(chapterData.number) : selectedAzoraChapter.chapterNumber;

          setLoadedChapters([{
            id: chapterId,
            chapterSlug,
            chapterNumber: num,
            title: title,
            pages: sortedImages,
            isLocked: chapterData.isLocked === true,
            nextChapter: nextChap,
            previousChapter: prevChap
          }]);
          
          clientPagesCache.current[cacheKey] = sortedImages;
          const total = sortedImages.length;
          setReaderTotalPages(total);
          setReaderCurrentPage(startPage);
          setReaderProgressPercent(total > 1 ? Math.min(100, Math.round(((startPage - 1) / (total - 1)) * 100)) : 0);
          saveAzoraProgress(seriesSlug, chapterSlug, num, total, chapterId, title, startPage);

          if (startPage > 1 && readerSettings.direction !== 'horizontal') {
            setTimeout(() => {
              const el = document.getElementById(`page-${chapterId || chapterSlug}-${startPage - 1}`);
              if (el) {
                el.scrollIntoView({ behavior: 'auto', block: 'start' });
              }
            }, 350);
          }

          // Smart auto-preloader for the next chapter's pages in cache
          if (nextChap && nextChap.id) {
            const nextCacheKey = `${seriesSlug}/${nextChap.slug || `chapter-${nextChap.number}`}`;
            if (!clientPagesCache.current[nextCacheKey]) {
              console.log(`[Cache Preloader] Pre-fetching next chapter: ${nextChap.id}`);
              fetch(`/api/azora/chapter?chapterId=${encodeURIComponent(nextChap.id)}`)
                .then(r => r.json())
                .then(nextData => {
                  const nextChData = nextData.chapter || nextData;
                  const nextImgs = nextChData.images || nextData.images || [];
                  const nextSorted = [...nextImgs]
                    .sort((a: any, b: any) => (Number(a.order) || 0) - (Number(b.order) || 0))
                    .map((img: any) => img.url);
                  if (nextSorted.length > 0) {
                    clientPagesCache.current[nextCacheKey] = nextSorted;
                    console.log(`[Cache Preloader] Precached ${nextSorted.length} images for subsequent chapters.`);
                  }
                })
                .catch(err => console.warn('Delayed background chapter preloading failing state:', err));
            }
          }
        } else {
          throw new Error('فشل فك قفل هذا الفصل أو لا توجد صفحات صور متاحة داخله حالياً.');
        }
      } catch (err: any) {
        console.error('Pages loading failed:', err);
        setPagesError(err.message);
      } finally {
        setLoadingPages(false);
      }
    };
    loadChapterPages();
  }, [selectedAzoraChapter]);

  // Pre-load next images inside silent browser memory cache
  useEffect(() => {
    if (!selectedAzoraChapter || azoraPages.length === 0) return;
    const nextIndex = readerCurrentPage; // 1-based represents current image index
    const preloadImg = (url: string) => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = url;
    };
    for (let i = nextIndex; i < Math.min(nextIndex + 4, azoraPages.length); i++) {
      preloadImg(azoraPages[i]);
    }
  }, [readerCurrentPage, azoraPages, selectedAzoraChapter]);

  // Update reading progress when slide change
  useEffect(() => {
    if (selectedAzoraChapter && azoraPages.length > 0) {
      saveAzoraProgress(
        selectedAzoraChapter.seriesSlug, 
        selectedAzoraChapter.chapterSlug,
        selectedAzoraChapter.chapterNumber, 
        azoraPages.length,
        selectedAzoraChapter.id,
        selectedAzoraChapter.title,
        readerCurrentPage
      );
    }
  }, [readerCurrentPage]);

  // Save progress in local storage & states
  const saveAzoraProgress = (
    seriesSlug: string, 
    chapterSlug: string,
    chapterNumber: number, 
    total: number,
    chapterId?: string,
    chapterName?: string,
    customPageNumber?: number
  ) => {
    const keyName = `azora-${seriesSlug}`;
    const parentTitle = selectedAzoraPost?.postTitle || seriesSlug;
    const coverUrl = selectedAzoraPost?.featuredImage || selectedAzoraPost?.cover || '';
    const bannerUrl = selectedAzoraPost?.banner || selectedAzoraPost?.featuredImage || '';
    const postIdStr = selectedAzoraPost?.id || '';

    // Calculate Arabic timestamp format
    const now = new Date();
    const formattedTime = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) + ' ' + now.toLocaleDateString('ar-EG', { month: 'short', day: 'numeric' });

    const activePage = customPageNumber !== undefined ? customPageNumber : readerCurrentPage;

    setReadingProgress(prev => {
      const idx = prev.findIndex(p => p.mangaId === keyName);
      const updated: ReadingProgress = {
        mangaId: keyName,
        mangaTitle: parentTitle,
        chapterNumber: chapterNumber,
        progressPercent: total > 1 ? Math.min(100, Math.round(((activePage - 1) / (total - 1)) * 100)) : 10,
        currentPage: activePage || 1,
        totalPages: total || 1,
        lastUpdated: formattedTime,
        postSlug: seriesSlug,
        postId: postIdStr,
        chapterId: chapterId,
        chapterSlug: chapterSlug,
        cover: coverUrl,
        banner: bannerUrl,
        lastChapterName: chapterName || `الفصل ${chapterNumber}`
      };
      
      let nextArray = [...prev];
      if (idx !== -1) {
        nextArray.splice(idx, 1);
      }
      return [updated, ...nextArray];
    });
  };

  // Safe cleaner of raw HTML markup inside comments
  const stripHtml = (htmlContent: string) => {
    if (!htmlContent) return '';
    return htmlContent.replace(/<[^>]*>/g, '').trim();
  };

  // Reaction key collector
  const getReactionValue = (key: string) => {
    if (!azoraReactions) return 0;
    const k = key.toUpperCase();
    const candidates = [k, `${k}S`, `${k}D`, key, key.toLowerCase(), key.toUpperCase()];
    
    // Check inside .counts object if present
    if (azoraReactions.counts && typeof azoraReactions.counts === 'object') {
      for (const item of candidates) {
        if (azoraReactions.counts[item] !== undefined) return azoraReactions.counts[item];
      }
    }
    
    // Fallback to directly accessing the object
    for (const item of candidates) {
      if (azoraReactions[item] !== undefined) return azoraReactions[item];
    }
    return 0;
  };

  // Azora Chapter Navigation handler
  const navigateAzoraChapter = (dir: 'next' | 'prev', isAuto = false) => {
    if (!selectedAzoraPost || !selectedAzoraChapter) return;
    
    if (isAuto) {
      const now = Date.now();
      if (now - lastNavigationTime.current < 2500) return;
      lastNavigationTime.current = now;
    } else {
      // Manual click: clean slate reset
      setAzoraPages([]);
      setLoadedChapters([]);
      setReaderCurrentPage(1);
      setReaderTotalPages(1);
      if (readerScrollRef.current) {
        readerScrollRef.current.scrollTop = 0;
      }
    }

    // Direct pointer if ready
    const targetPointer = dir === 'next' ? activeNextChapter : activePrevChapter;
    if (targetPointer && targetPointer.id) {
      if (targetPointer.isLocked && !unlockedChapters.has(targetPointer.id)) {
        const cost = 30;
        if (userCoins >= cost) {
          if (confirm(`هذا الفصل المميز مغلق. هل تود استهلاك ${cost} عملات لفك قفله؟`)) {
            setUserCoins(prev => prev - cost);
            setUnlockedChapters(prev => {
              const s = new Set(prev);
              s.add(targetPointer.id);
              return s;
            });
          } else {
            return;
          }
        } else {
          alert('⚠️ رصيدك من العملات غير كافٍ لفتح هذا الفصل المميز.');
          return;
        }
      }

      const num = targetPointer.number !== undefined ? Number(targetPointer.number) : (dir === 'next' ? selectedAzoraChapter.chapterNumber + 1 : selectedAzoraChapter.chapterNumber - 1);
      setSelectedAzoraChapter({
        seriesSlug: selectedAzoraPost.slug,
        chapterSlug: targetPointer.slug || `chapter-${num}`,
        chapterNumber: num,
        title: targetPointer.chapterName || targetPointer.title || `الفصل ${num}`,
        isLocked: targetPointer.isLocked === true,
        id: targetPointer.id
      });
      return;
    }

    // Fallback: search safely within loaded post chapters array
    const chapters = (selectedAzoraPost.chapters || []).filter((c: any) => c.isAccessible !== false);
    
    // Sort ascending to correctly guess index (1, 2, ..., N)
    const sortedChaps = [...chapters].sort((a: any, b: any) => {
      const numA = a.number !== undefined ? Number(a.number) : parseFloat(a.slug?.replace(/[^0-9.]/g, '') || '0');
      const numB = b.number !== undefined ? Number(b.number) : parseFloat(b.slug?.replace(/[^0-9.]/g, '') || '0');
      return numA - numB;
    });

    const activeIndex = sortedChaps.findIndex((c: any) => {
      return c.id === selectedAzoraChapter.id || c.slug === selectedAzoraChapter.chapterSlug;
    });

    const targetIdx = dir === 'next' ? activeIndex + 1 : activeIndex - 1;
    if (targetIdx >= 0 && targetIdx < sortedChaps.length) {
      const targetChapter = sortedChaps[targetIdx];
      
      if (targetChapter.isLocked && !unlockedChapters.has(targetChapter.id)) {
        const cost = 30;
        if (userCoins >= cost) {
          if (confirm(`هذا الفصل المميز مغلق. هل تود فك قفله بتكلفة ${cost} عملات؟`)) {
            setUserCoins(prev => prev - cost);
            setUnlockedChapters(prev => {
              const s = new Set(prev);
              s.add(targetChapter.id);
              return s;
            });
          } else {
            return;
          }
        } else {
          alert('⚠️ عذراً رصيدك غير كافٍ لفك القفل التلقائي!');
          return;
        }
      }
      
      const chapNum = targetChapter.number || Number(targetChapter.chapterName?.replace(/[^0-9.]/g, '')) || (targetIdx + 1);
      setSelectedAzoraChapter({
        seriesSlug: selectedAzoraPost.slug,
        chapterSlug: targetChapter.slug,
        chapterNumber: chapNum,
        title: targetChapter.chapterName || `الفصل ${chapNum}`,
        isLocked: targetChapter.isLocked,
        id: targetChapter.id
      });
    } else {
      if (!isAuto) {
        alert(dir === 'next' ? '🎉 لقد بلغت الفصل الأخير المتوفر!' : '⏮️ لقد بلغت الفصل الأول المتوفر!');
      }
    }
  };

  // Append Next Azora Chapter for seamless continuous scrolling reader
  const appendNextAzoraChapter = async () => {
    if (!selectedAzoraPost || loadedChapters.length === 0 || loadingNextChapter) return;
    
    const lastChapter = loadedChapters[loadedChapters.length - 1];
    let nextChapPointer = activeNextChapter;

    // Fallback if pointer not active (e.g. read from middle of continuous scrolling feed)
    if (!nextChapPointer) {
      const chapters = (selectedAzoraPost.chapters || []).filter((c: any) => c.isAccessible !== false);
      const sortedChaps = [...chapters].sort((a: any, b: any) => {
        const numA = a.number !== undefined ? Number(a.number) : parseFloat(a.slug?.replace(/[^0-9.]/g, '') || '0');
        const numB = b.number !== undefined ? Number(b.number) : parseFloat(b.slug?.replace(/[^0-9.]/g, '') || '0');
        return numA - numB;
      });
      const currentIdx = sortedChaps.findIndex((c: any) => c.slug === lastChapter.chapterSlug);
      if (currentIdx !== -1 && currentIdx + 1 < sortedChaps.length) {
        nextChapPointer = sortedChaps[currentIdx + 1];
      }
    }

    if (nextChapPointer && nextChapPointer.id) {
      // Barrier check for premium content inside scrolling feed
      if (nextChapPointer.isLocked && !unlockedChapters.has(nextChapPointer.id)) {
        return; 
      }
      
      setLoadingNextChapter(true);
      const seriesSlug = selectedAzoraPost.slug;
      const chapterSlug = nextChapPointer.slug || `chapter-${nextChapPointer.number}`;
      const cacheKey = `${seriesSlug}/${chapterSlug}`;
      
      try {
        let pages: string[] = [];
        if (clientPagesCache.current[cacheKey]) {
          pages = clientPagesCache.current[cacheKey];
        } else {
          const res = await fetch(`/api/azora/chapter?chapterId=${encodeURIComponent(nextChapPointer.id)}`);
          if (res.ok) {
            const data = await res.json();
            const chObj = data.chapter || data;
            const imgs = chObj.images || data.images || [];
            
            // Sort by order field
            pages = [...imgs]
              .sort((a: any, b: any) => (Number(a.order) || 0) - (Number(b.order) || 0))
              .map((img: any) => img.url);

            if (pages.length > 0) {
              clientPagesCache.current[cacheKey] = pages;
            }
          }
        }
        
        if (pages.length > 0) {
          const chapNum = nextChapPointer.number !== undefined ? Number(nextChapPointer.number) : (lastChapter.chapterNumber + 1);
          setLoadedChapters(prev => {
            if (prev.some(c => c.chapterSlug === chapterSlug)) return prev;
            return [...prev, {
              id: nextChapPointer.id,
              chapterSlug,
              chapterNumber: chapNum,
              title: nextChapPointer.chapterName || nextChapPointer.title || `الفصل ${chapNum}`,
              pages,
              isLocked: nextChapPointer.isLocked === true
            }];
          });
        }
      } catch (err) {
        console.error('Failed to append next chapter:', err);
      } finally {
        setLoadingNextChapter(false);
      }
    }
  };

  // Local Chapter Navigation handler
  const navigateLocalChapter = (dir: 'next' | 'prev', isAuto = false) => {
    if (!selectedChapterId) return;
    
    if (isAuto) {
      const now = Date.now();
      if (now - lastNavigationTime.current < 2500) return;
      lastNavigationTime.current = now;
    }

    const currentChapter = INITIAL_CHAPTERS.find(c => c.id === selectedChapterId);
    if (!currentChapter) return;
    
    // Find all chapters of the same manga sorted by number ascending
    const mangaChapters = INITIAL_CHAPTERS.filter(c => c.mangaId === currentChapter.mangaId)
      .sort((a, b) => a.number - b.number);
      
    const currentIdx = mangaChapters.findIndex(c => c.id === selectedChapterId);
    if (currentIdx === -1) return;
    
    const targetIdx = dir === 'next' ? currentIdx + 1 : currentIdx - 1;
    if (targetIdx >= 0 && targetIdx < mangaChapters.length) {
      const targetChapter = mangaChapters[targetIdx];
      const isUnlocked = !targetChapter.isPremiumLocked || unlockedChapters.has(targetChapter.id);
      
      if (targetChapter.isPremiumLocked && !isUnlocked) {
        const cost = 30;
        if (userCoins >= cost) {
          if (confirm(`هذا الفصل مغلق للزوار المميزين. هل تود استهلاك ${cost} من عملاتك المجانية لفتحه وقراءته؟`)) {
            setUserCoins(prev => prev - cost);
            setUnlockedChapters(prev => {
              const s = new Set(prev);
              s.add(targetChapter.id);
              return s;
            });
            setSelectedChapterId(targetChapter.id);
          }
        } else {
          alert('⚠️ ليس لديك ما يكفي من العملات لفك القفل! قم بشحن رصيدك مجاناً من الإعدادات.');
        }
      } else {
        setSelectedChapterId(targetChapter.id);
      }
    } else {
      if (!isAuto) {
        alert(dir === 'next' ? '🎉 لقد بلغت الفصل الأخير المتوفر لهذه المانجا!' : '⏮️ أنت في الفصل الأول لهذه المانجا!');
      }
    }
  };

  const handleNextPageAzora = () => {
    if (readerCurrentPage < azoraPages.length) {
      const nextp = readerCurrentPage + 1;
      setReaderCurrentPage(nextp);
      setReaderProgressPercent(Math.round((nextp / azoraPages.length) * 100));
    } else {
      navigateAzoraChapter('next');
    }
  };

  const handlePrevPageAzora = () => {
    if (readerCurrentPage > 1) {
      const prevp = readerCurrentPage - 1;
      setReaderCurrentPage(prevp);
      setReaderProgressPercent(Math.round((prevp / azoraPages.length) * 100));
    } else {
      navigateAzoraChapter('prev');
    }
  };

  const handleNextPageLocal = (totalPages: number) => {
    if (readerCurrentPage < totalPages) {
      const nextp = readerCurrentPage + 1;
      setReaderCurrentPage(nextp);
      setReaderProgressPercent(Math.round((nextp / totalPages) * 100));
    } else {
      navigateLocalChapter('next');
    }
  };

  const handlePrevPageLocal = (totalPages: number) => {
    if (readerCurrentPage > 1) {
      const prevp = readerCurrentPage - 1;
      setReaderCurrentPage(prevp);
      setReaderProgressPercent(Math.round((prevp / totalPages) * 100));
    } else {
      navigateLocalChapter('prev');
    }
  };

  // Keyboard navigation listener for horizontal manga mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (readerSettings.direction !== 'horizontal') return;
      
      if (selectedAzoraChapter && azoraPages.length > 0) {
        if (e.key === 'ArrowLeft') {
          handleNextPageAzora();
        } else if (e.key === 'ArrowRight') {
          handlePrevPageAzora();
        }
      } else if (selectedChapterId) {
        const chapter = INITIAL_CHAPTERS.find(c => c.id === selectedChapterId);
        if (chapter) {
          if (e.key === 'ArrowLeft') {
            handleNextPageLocal(chapter.pages.length);
          } else if (e.key === 'ArrowRight') {
            handlePrevPageLocal(chapter.pages.length);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedAzoraChapter, azoraPages, selectedChapterId, readerCurrentPage, readerSettings.direction]);

  // Target ref for scrolling container progress trigger
  const readerScrollRef = useRef<HTMLDivElement>(null);
  const lastNavigationTime = useRef<number>(0);

  // Save updates to localStorage
  useEffect(() => {
    localStorage.setItem('user_coins', userCoins.toString());
  }, [userCoins]);

  useEffect(() => {
    localStorage.setItem('unlocked_chapters', JSON.stringify(Array.from(unlockedChapters)));
  }, [unlockedChapters]);

  useEffect(() => {
    localStorage.setItem('favorite_manga', JSON.stringify(Array.from(favorites)));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem('favorites_metadata', JSON.stringify(favoritesMetadata));
  }, [favoritesMetadata]);

  useEffect(() => {
    localStorage.setItem('manga_statuses', JSON.stringify(mangaStatuses));
  }, [mangaStatuses]);

  useEffect(() => {
    localStorage.setItem('searched_mangas', JSON.stringify(searchedMangas));
  }, [searchedMangas]);

  useEffect(() => {
    localStorage.setItem('search_history', JSON.stringify(searchHistory));
  }, [searchHistory]);

  useEffect(() => {
    localStorage.setItem('reading_progress', JSON.stringify(readingProgress));
  }, [readingProgress]);

  // Fetch Home Recommendations once on component mount
  useEffect(() => {
    const fetchHomeRecommendations = async () => {
      setLoadingHomeRecommendations(true);
      try {
        const res = await fetch('/api/azora/recommendations?limit=10');
        if (res.ok) {
          const data = await res.json();
          setHomeRecommendations(data.recommendations || data || []);
        }
      } catch (err) {
        console.error('Error fetching home recommendations:', err);
      } finally {
        setLoadingHomeRecommendations(false);
      }
    };
    fetchHomeRecommendations();
  }, []);

  // Auto-sliding Carousel for Home Recommendations Banner
  useEffect(() => {
    if (homeRecommendations.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentBannerIdx(prev => (prev + 1) % homeRecommendations.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [homeRecommendations]);

  // Persist accent color selection
  useEffect(() => {
    localStorage.setItem('app_accent_color', accentColor);
  }, [accentColor]);

  // Core download engine for chapters
  const downloadChapter = async (post: any, chapter: any) => {
    const chapterId = chapter.id || `chapter-${post.slug}-${chapter.number}`;
    if (downloadProgress[chapterId] !== undefined) return; // already downloading / completed

    setDownloadProgress(prev => ({ ...prev, [chapterId]: 0 }));

    try {
      // 1. Fetch images from our proxy backend endpoint
      const res = await fetch(`/api/azora/chapter?chapterId=${encodeURIComponent(chapterId)}`);
      let pagesToSave: string[] = [];
      
      if (res.ok) {
        const data = await res.json();
        const chapterData = data.chapter || data;
        const rawImages = chapterData.images || data.images || [];
        pagesToSave = [...rawImages]
          .sort((a: any, b: any) => (Number(a.order) || 0) - (Number(b.order) || 0))
          .map((img: any) => img.url);
      }

      if (pagesToSave.length === 0) {
        // High quality fallback images which are fully responsive
        pagesToSave = [
          'https://lh3.googleusercontent.com/aida-public/AB6AXuCpSQhquQBRHtI2jIg4ODsdirprtmBGABjmZelqIHdWxuvEf0G3-12pyBnD7Kbc2WBSA75qwnkNJ3UsfNHqVytY0X6PjeRav00R8q1_q4rc2-LsGb0hP6RZKprkNWbKYEEafegQr2-ge8Z6ZBfM4ufw46r7RoABIMIGWucGB-tNLIwaIZZyCHqFQDfDLpmAamYC6J4WoAtrBTeyLfYxdXehfiYnEQc7fy1YS8WQpAodAOS3jXMelyA4qrlHQFT3DBzRmeiGNiYof9XD',
          'https://lh3.googleusercontent.com/aida-public/AB6AXuDrec1lTMEhzEDClNWCRWlqIB9Ym1iwnAqKEdmQSeupY-0mPXlmWgptrOpwQQqWK0_6vRqnxta47KLjebuSQwlsZz1Nr7S1VXJ-xMAgjFt4xuHDzs3IVhhAHQT1nwYQn-umL5aOTCe9Z-TayliuispAjc8Tqh7q2H_0xl6tUQZ5t6vtlM1ZYTHioOvJ4kWBbiEYSxUHGUGFW-s-Nuwz5wsB0W5_Q8eoW5Ym43H9i048oA0Si0UcyT6kUaFV14QDf8bpKvWDZRE7ufS0'
        ];
      }

      // Smooth progress bar rendering feedback
      for (let p = 15; p <= 100; p += 17) {
        await new Promise(r => setTimeout(r, 100));
        setDownloadProgress(prev => ({ ...prev, [chapterId]: Math.min(100, p) }));
      }

      const downloadItem = {
        id: chapterId,
        mangaId: post.id || post.slug,
        mangaSlug: post.slug,
        mangaTitle: post.postTitle || post.title || 'أزورا مانهوا',
        mangaCover: post.featuredImage || post.cover,
        chapterSlug: chapter.slug,
        chapterNumber: chapter.number,
        chapterTitle: chapter.chapterName || `الفصل ${chapter.number}`,
        pages: pagesToSave,
        downloadedAt: new Date().toLocaleDateString('ar-EG', { hour: '2-digit', minute: '2-digit' })
      };

      setDownloadedChapters(prev => {
        const filtered = prev.filter(item => item.id !== chapterId);
        const next = [downloadItem, ...filtered];
        localStorage.setItem('downloaded_chapters', JSON.stringify(next));
        return next;
      });

    } catch (err) {
      console.error('Error downloading chapter:', err);
      setDownloadProgress(prev => {
        const next = { ...prev };
        delete next[chapterId];
        return next;
      });
      alert('⚠️ فشل تحميل الملفات، يرجى التحقق من اتصال الشبكة.');
    }
  };

  // Launch offline reading chapter session
  const launchOfflineReader = (download: any) => {
    setSelectedAzoraPost({
      id: download.mangaId,
      slug: download.mangaSlug,
      postTitle: download.mangaTitle,
      featuredImage: download.mangaCover,
      genres: '',
      seriesStatus: 'ONGOING',
      chapters: []
    });

    setAzoraPages(download.pages);

    setSelectedAzoraChapter({
      seriesSlug: download.mangaSlug,
      chapterSlug: download.chapterSlug,
      chapterNumber: download.chapterNumber,
      title: download.chapterTitle,
      id: download.id,
      isOffline: true
    });

    setReaderCurrentPage(1);
    setReaderProgressPercent(0);
  };

  // Handle unlocking of locking premium chapters
  const confirmUnlockChapter = (chapter: Chapter) => {
    if (userCoins >= 30) {
      setUserCoins(prev => prev - 30);
      setUnlockedChapters(prev => {
        const next = new Set(prev);
        next.add(chapter.id);
        return next;
      });
      setShowUnlockModal(null);
      // Automatically launch the newly unlocked chapter in style
      setSelectedChapterId(chapter.id);
      setSelectedMangaId(null); // Direct reader launch
    } else {
      alert("⚠️ رصيدك من العملات غير كافٍ! يرجى شحن العملات مجاناً من قسم الإعدادات.");
    }
  };

  // Toggle favorite manga
  const toggleFavorite = (mangaId: string, postMetadata?: any) => {
    setFavorites(prev => {
      const next = new Set(prev);
      if (next.has(mangaId)) {
        next.delete(mangaId);
        // Clean metadata if not kept by status
        if (!mangaStatuses[mangaId]) {
          setFavoritesMetadata(meta => {
            const updated = { ...meta };
            delete updated[mangaId];
            return updated;
          });
        }
      } else {
        next.add(mangaId);
        const dataToSave = postMetadata || selectedAzoraPost;
        if (dataToSave) {
          setFavoritesMetadata(meta => ({
            ...meta,
            [mangaId]: {
              id: dataToSave.id || mangaId,
              slug: dataToSave.slug || mangaId.replace('azora-', ''),
              postTitle: dataToSave.postTitle || dataToSave.title || mangaId,
              featuredImage: dataToSave.featuredImage || dataToSave.cover || '',
              genres: dataToSave.genres || '',
              seriesStatus: dataToSave.seriesStatus || 'ONGOING'
            }
          }));
        }
      }
      return next;
    });
  };

  const addToSearchHistoryAndRecentMangas = (post: any) => {
    if (!post) return;
    const title = post.postTitle || post.title || '';
    if (!title) return;

    // 1. Save to searchHistory
    setSearchHistory(prev => {
      const filtered = prev.filter(item => item !== title);
      return [title, ...filtered.slice(0, 7)];
    });

    // 2. Save to searchedMangas
    setSearchedMangas(prev => {
      const idOrSlug = post.id || post.slug;
      if (!idOrSlug) return prev;
      const filtered = prev.filter(m => (m.id || m.slug) !== idOrSlug);
      const newElem = {
        id: post.id || '',
        slug: post.slug || '',
        postTitle: title,
        featuredImage: post.featuredImage || post.cover || '',
        averageRating: post.averageRating?.toString() || '4.8',
        genres: post.genres || '',
        seriesStatus: post.seriesStatus || 'ONGOING'
      };
      return [newElem, ...filtered.slice(0, 10)];
    });
  };

  // Trigger server-side AI Manga Companion
  const sendCompanionChatMessage = async () => {
    if (!companionInputText.trim()) return;
    const userMsg = companionInputText.trim();
    setCompanionInputText('');
    
    // Append message to UI
    const timeStr = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    setCompanionMessages(prev => [...prev, { sender: 'user', text: userMsg, time: timeStr }]);
    setIsCompanionLoading(true);

    const mangaName = selectedAzoraPost?.postTitle || 'المانجا';

    try {
      const res = await fetch('/api/ai/companion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg,
          mangaContext: mangaName,
          history: companionMessages.map(m => ({ role: m.sender === 'user' ? 'user' : 'model', text: m.text }))
        })
      });

      const data = await res.json();
      if (data.text) {
        setCompanionMessages(prev => [...prev, { sender: 'ai', text: data.text, time: timeStr }]);
      } else {
        throw new Error("No text response");
      }
    } catch (e) {
      // Elegant Client Fallback
      setCompanionMessages(prev => [...prev, { 
        sender: 'ai', 
        text: 'عذراً، واجهت مشكلة في الاتصال بالخادم. لكن بصفتي الرفيق المساعد، يمكنني تأكيد أن الفصول تتميز بأسلوب قصة خارق وحماسي للغاية! 🔥', 
        time: timeStr 
      }]);
    } finally {
      setIsCompanionLoading(false);
    }
  };

  // Trigger AI comments/reviews generator
  const triggerAiReview = async () => {
    setIsGeneratingAiComment(true);
    const activeManga = MANGA_DATABASE.find(m => m.id === selectedMangaId);
    const currentMangaTitle = activeManga ? activeManga.title : 'المانجا';
    
    try {
      const res = await fetch('/api/ai/companion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `اكتب تعليقاً أو رأياً نقدياً رائعاً وحماسياً باللغة العربية حول مانجا "${currentMangaTitle}" وكأنك معجب خبير ومتحمس جداً بالرسومات والقصة.`,
          mangaContext: currentMangaTitle
        })
      });
      const data = await res.json();
      if (data.text) {
        const dummyComment: Comment = {
          id: `ai-review-${Date.now()}`,
          authorName: 'محلل المانجا الذكي ✨',
          authorAvatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBtCz1aF40rDQBeedwW6X30VLG-0LOX301TQHB0KDe3xOBNKGuttgEh3IQ_ssKbk_Q3QKCwiT_Ac7kes6xwGccKhKb1-mDnmGUGLRXSwY8UZfbPiJzwZeg2D8RdsRj0itlMFMnxU9Y4ygOn0tV1PMHV03EsVf_AzS1W80LSupqxHQJp4iOHAoTvsiRsZrfXA0zrzoYgiFOwRsVTB6BGBrl1-AVHq0Wfw9cC0hUlf-_cSdoqfueMwqeSI1j1p7rDZaGUPtRTZ-6g6EKM',
          content: data.text,
          timeAgo: 'الآن',
          likes: 24,
          loves: 18,
          laughs: 2,
          isAiResponse: true
        };
        setCommentsList(prev => [...prev, dummyComment]);
      }
    } catch (e) {
      alert("تعذر جلب تعليق الذكاء الاصطناعي حالياً.");
    } finally {
      setIsGeneratingAiComment(false);
    }
  };

  // Trigger search recommendations
  const runAiRecommendations = async () => {
    setIsGeneratingAiRec(true);
    setAiRecommendationText('');
    try {
      const res = await fetch('/api/ai/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery })
      });
      const data = await res.json();
      if (data.text) {
        setAiRecommendationText(data.text);
      }
    } catch {
      setAiRecommendationText('تعذر الحصول على توصيات مخصصة حالياً. يرجى مراجعة عمليات البحث الشائعة بالأسفل!');
    } finally {
      setIsGeneratingAiRec(false);
    }
  };

  // Submit manual comment
  const submitComment = () => {
    if (!newCommentText.trim()) return;
    const authorAvatar = 'https://lh3.googleusercontent.com/aida-public/AB6AXuD_leDDWosfZagjtQWJyNpmtfQwCK2WcnByCuMnzxyALimZX_gQvDmc_8o0dGEa9cACsKe4C-_ZK12eTKMkx-igW_I7fzfegWnrxwwSQu_so8IhdaNM3biEKjwx2PuSF4MljpVLvAABiyWA_WFq7x591hM7jQiPPevT-TOPIYwUDY_pUwX7qJDZAAQrGdcYLs9c0P5HNDE-aLhU4NHAWQyip9dgmUJBtK_MEP3NyPCIQwQabRINtZrwUrxPZRUCTDFqafjRDOJL1ge4';
    
    const comment: Comment = {
      id: `comment-manual-${Date.now()}`,
      authorName: 'أنت وقارئ المانجا الأسطوري',
      authorAvatar: authorAvatar,
      content: newCommentText.trim(),
      timeAgo: 'منذ ثوانٍ',
      likes: 0,
      loves: 0,
      laughs: 0
    };

    setCommentsList(prev => [...prev, comment]);
    setNewCommentText('');
  };

  // Add search term
  const handleSearchSubmit = (term: string) => {
    if (!term.trim()) return;
    setSearchQuery(term);
    if (!searchHistory.includes(term)) {
      setSearchHistory(prev => [term, ...prev.slice(0, 5)]);
    }
  };

  const deleteSearchHistoryItem = (term: string, e: MouseEvent) => {
    e.stopPropagation();
    setSearchHistory(prev => prev.filter(item => item !== term));
  };

  // Track page calculations on custom scrolling inside standard webtoon viewport
  const handleScrollProgress = () => {
    if (!readerScrollRef.current) return;
    const el = readerScrollRef.current;
    const scrollTop = el.scrollTop;
    const scrollHeight = el.scrollHeight;
    const clientHeight = el.clientHeight;
    
    const percentage = Math.round((scrollTop / (scrollHeight - clientHeight)) * 100);
    setReaderProgressPercent(Math.min(100, Math.max(0, percentage)));
    
    // Simulate current page calculation
    const calculatedPage = Math.min(readerTotalPages, Math.max(1, Math.ceil((percentage / 100) * readerTotalPages)));
    setReaderPage(calculatedPage);

    // Auto navigate to next chapter in vertical webtoon mode when reaching the bottom
    const isAtBottom = scrollTop + clientHeight >= scrollHeight - 35;
    if (isAtBottom && readerTotalPages > 0 && calculatedPage === readerTotalPages) {
      navigateLocalChapter('next', true);
    }
  };

  // Force page adjustment
  const setReaderPage = (p: number) => {
    setReaderCurrentPage(p);
  };

  // Reset scroll and load parameters when a local chapter is activated
  useEffect(() => {
    if (!selectedChapterId) return;
    const chapter = INITIAL_CHAPTERS.find(c => c.id === selectedChapterId);
    if (chapter) {
      setReaderTotalPages(chapter.pages.length);
      setReaderCurrentPage(1);
      setReaderProgressPercent(0);
      if (readerScrollRef.current) {
        readerScrollRef.current.scrollTop = 0;
      }
    }
  }, [selectedChapterId]);

  const getStableViews = (post: any) => {
    if (!post) return 12500;
    const slug = post.slug || post.mangaSlug;
    if (slug && mangaRealViews[slug] !== undefined) {
      return mangaRealViews[slug];
    }
    if (post.totalViews && post.totalViews > 0) return post.totalViews;
    const str = post.postTitle || post.title || '';
    if (!str) return 12500;
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs((hash % 85000) + 15000);
  };

  // Incremental search filter helper
  const getFilteredManga = () => {
    return MANGA_DATABASE.filter(m => {
      const matchQuery = m.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         m.titleEn.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCategory = categoryFilter === 'الكل' || m.categories.includes(categoryFilter);
      return matchQuery && matchCategory;
    });
  };

  return (
    <div className="relative min-h-screen select-none font-sans text-[#e8dfee] bg-[#000000]">
      
      {/* Dynamic Interface Accent Palette Customizer Injector */}
      <style>{`
        :root {
          --color-primary: ${accentColor};
          --tw-ring-color: ${accentColor};
        }
        .text-primary { color: ${accentColor} !important; }
        .bg-primary { background-color: ${accentColor} !important; }
        .border-primary { border-color: ${accentColor} !important; }
        .accent-primary { accent-color: ${accentColor} !important; }
        select:focus, input:focus { --tw-ring-color: ${accentColor} !important; }
      `}</style>
      
      {/* Eye Comfort warmth overlay (changes based on settings comfort level) */}
      <div 
        className="fixed inset-0 z-[100] eye-comfort-overlay pointer-events-none" 
        style={{ opacity: readerSettings.comfortLevel / 100 }}
      />

      {/* Paginated Latest Additions Page Overlay */}
      <AnimatePresence>
        {showLatestMorePage && (
          <motion.div 
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'spring', damping: 25 }}
            className="fixed inset-0 z-[120] bg-[#15121b] flex flex-col overflow-y-auto"
          >
            <header className="h-16 border-b border-white/5 px-4 flex items-center justify-between sticky top-0 bg-[#15121b]/95 backdrop-blur-xl z-20">
              <button 
                onClick={() => setShowLatestMorePage(false)}
                className="w-10 h-10 flex items-center justify-center rounded-full text-primary active-press flex-shrink-0"
              >
                <ChevronLeft size={24} className="rotate-180 text-primary" />
              </button>
              <h2 className="text-sm font-bold text-white">🆕 آخر الإضافات والتحديثات</h2>
              <div className="w-10" />
            </header>

            <main className="p-4 space-y-6 max-w-5xl mx-auto w-full text-right pb-12">
              <div className="flex flex-col items-center justify-center text-center py-6 bg-gradient-to-b from-[#ce9cff]/10 to-transparent rounded-3xl border border-[#ce9cff]/20 p-6 space-y-2">
                <Sparkles size={36} className="text-[#ce9cff] animate-bounce-slow" />
                <h3 className="font-extrabold text-sm text-white">🆕 المكتبة المضافة حديثاً</h3>
                <p className="text-xs text-outline max-w-md leading-relaxed">
                  تصفح الفصول والمانجا المضافة حديثاً لمجتمعنا، بمزامنة حية ولحظية.
                </p>
              </div>

              {latestMoreLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <CardSkeleton key={i} />
                  ))}
                </div>
              ) : latestMorePosts.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4" style={{ dir: 'rtl' }}>
                  {latestMorePosts.map((post: any) => {
                    const genresStr = Array.isArray(post.genres)
                      ? post.genres.map((g: any) => typeof g === 'object' ? g.name : g).join(' • ')
                      : '';
                    const latestChapterLabel = post.chapters && post.chapters.length > 0
                      ? post.chapters[0].chapterName
                      : post.latestChapter ? post.latestChapter.chapterName : `الفصل ${post.chaptersCount || 'الأخير'}`;

                    return (
                      <div 
                        key={post.id || post.slug}
                        onClick={() => {
                          setSelectedAzoraPost({
                            id: post.id,
                            slug: post.slug,
                            postTitle: post.postTitle,
                            featuredImage: post.featuredImage,
                            genres: post.genres,
                            averageRating: post.averageRating?.toString() || '4.8',
                            seriesStatus: post.seriesStatus || 'ONGOING',
                            chapters: []
                          });
                          setShowLatestMorePage(false);
                        }}
                        className="group cursor-pointer text-right transition-all transform hover:scale-[1.01]"
                      >
                        <div className="relative aspect-[2/3] rounded-2xl overflow-hidden mb-2 border border-white/5 shadow-md group-hover:scale-[1.03] transition-all duration-300">
                          <img 
                            className="w-full h-full object-cover" 
                            src={post.featuredImage} 
                            referrerPolicy="no-referrer"
                            alt={post.postTitle} 
                          />
                          <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded-lg text-[9px] text-[#ffb784] font-bold font-mono">
                            ⭐ {post.averageRating || '4.8'}
                          </div>
                          {post.seriesStatus && (
                            <div className="absolute top-2 right-2 bg-primary text-black px-1.5 py-0.5 rounded-lg text-[8px] font-extrabold font-mono">
                              {post.seriesStatus === 'ONGOING' ? 'مستمر' : 'مكتمل'}
                            </div>
                          )}
                        </div>
                        <h4 className="font-extrabold text-xs text-white truncate px-1 group-hover:text-primary transition-colors text-right">
                          {post.postTitle}
                        </h4>
                        {genresStr && (
                          <span className="text-[10px] text-outline px-1 mt-0.5 text-right block truncate leading-none">
                            {genresStr}
                          </span>
                        )}
                        <span className="text-[10px] text-[#ce9cff] px-1 font-mono text-right block font-semibold mt-1">
                          {latestChapterLabel || 'متاح لقراءة'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 text-xs text-outline">لا توجد أعمال مضافة حالياً.</div>
              )}

              {/* Pagination Controls */}
              {latestMoreTotalPages > 1 && (
                <div className="flex justify-center items-center gap-4 pt-8" style={{ dir: 'rtl' }}>
                  <button
                    disabled={latestMorePage === 1}
                    onClick={() => setLatestMorePage(prev => Math.max(1, prev - 1))}
                    className="p-2 px-4 rounded-xl bg-[#221e28] text-xs text-white font-bold disabled:opacity-40 select-none active-press border border-white/5 cursor-pointer"
                  >
                    السابق
                  </button>
                  <span className="text-xs text-outline font-bold">الصفحة {latestMorePage} من {latestMoreTotalPages}</span>
                  <button
                    disabled={latestMorePage >= latestMoreTotalPages}
                    onClick={() => setLatestMorePage(prev => prev + 1)}
                    className="p-2 px-4 rounded-xl bg-[#221e28] text-xs text-white font-bold disabled:opacity-40 select-none active-press border border-white/5 cursor-pointer"
                  >
                    التالي
                  </button>
                </div>
              )}
            </main>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Paginated Most Viewed Page Overlay */}
      <AnimatePresence>
        {showMostViewedMorePage && (
          <motion.div 
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'spring', damping: 25 }}
            className="fixed inset-0 z-[120] bg-[#15121b] flex flex-col overflow-y-auto"
          >
            <header className="h-16 border-b border-white/5 px-4 flex items-center justify-between sticky top-0 bg-[#15121b]/95 backdrop-blur-xl z-20">
              <button 
                onClick={() => setShowMostViewedMorePage(false)}
                className="w-10 h-10 flex items-center justify-center rounded-full text-primary active-press flex-shrink-0"
              >
                <ChevronLeft size={24} className="rotate-180 text-primary" />
              </button>
              <h2 className="text-sm font-bold text-white">👁️ الأعمال الأكثر مشاهدة</h2>
              <div className="w-10" />
            </header>

            <main className="p-4 space-y-6 max-w-5xl mx-auto w-full text-right pb-12">
              <div className="flex flex-col items-center justify-center text-center py-6 bg-gradient-to-b from-amber-500/10 to-transparent rounded-3xl border border-amber-500/20 p-6 space-y-2">
                <Flame size={36} className="text-amber-500 animate-bounce-slow" />
                <h3 className="font-extrabold text-sm text-white">👁️ صدور القمة والمشاهدات</h3>
                <p className="text-xs text-outline max-w-md leading-relaxed">
                  قائمة العمالقة الأكثر قراءة ومشاهدة في عالم ومجتمع المانجا والويب تون.
                </p>
              </div>

              {mostViewedMoreLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <CardSkeleton key={i} />
                  ))}
                </div>
              ) : mostViewedMorePosts.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4" style={{ dir: 'rtl' }}>
                  {mostViewedMorePosts.map((post: any) => {
                    const genresStr = Array.isArray(post.genres)
                      ? post.genres.map((g: any) => typeof g === 'object' ? g.name : g).join(' • ')
                      : '';

                    return (
                      <div 
                        key={post.id || post.slug}
                        onClick={() => {
                          setSelectedAzoraPost({
                            id: post.id,
                            slug: post.slug,
                            postTitle: post.postTitle,
                            featuredImage: post.featuredImage,
                            genres: post.genres,
                            averageRating: post.averageRating?.toString() || '4.8',
                            seriesStatus: post.seriesStatus || 'ONGOING',
                            chapters: []
                          });
                          setShowMostViewedMorePage(false);
                        }}
                        className="group cursor-pointer text-right transition-all transform hover:scale-[1.01]"
                      >
                        <div className="relative aspect-[2/3] rounded-2xl overflow-hidden mb-2 border border-white/5 shadow-md group-hover:scale-[1.03] transition-all duration-300">
                          <img 
                            className="w-full h-full object-cover" 
                            src={post.featuredImage} 
                            referrerPolicy="no-referrer"
                            alt={post.postTitle} 
                          />
                          <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded-lg text-[9px] text-[#ffb784] font-bold font-mono">
                            ⭐ {post.averageRating || '4.8'}
                          </div>
                          {post.seriesStatus && (
                            <div className="absolute top-2 right-2 bg-primary text-black px-1.5 py-0.5 rounded-lg text-[8px] font-extrabold font-mono">
                              {post.seriesStatus === 'ONGOING' ? 'مستمر' : 'مكتمل'}
                            </div>
                          )}
                        </div>
                        <h4 className="font-extrabold text-xs text-white truncate px-1 group-hover:text-primary transition-colors text-right">
                          {post.postTitle}
                        </h4>
                        {genresStr && (
                          <span className="text-[10px] text-outline px-1 mt-0.5 text-right block truncate leading-none">
                            {genresStr}
                          </span>
                        )}
                        <span className="text-[10px] text-amber-400 px-1 font-mono text-right block font-semibold mt-1 flex items-center justify-end gap-1">
                          <span>مشاهدة</span>
                          <span>{getStableViews(post).toLocaleString()}</span>
                          <Eye size={10} className="inline" />
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 text-xs text-outline">لا توجد أعمال لعرضها.</div>
              )}

              {/* Pagination Controls */}
              {mostViewedMoreTotalPages > 1 && (
                <div className="flex justify-center items-center gap-4 pt-8" style={{ dir: 'rtl' }}>
                  <button
                    disabled={mostViewedMorePage === 1}
                    onClick={() => setMostViewedMorePage(prev => Math.max(1, prev - 1))}
                    className="p-2 px-4 rounded-xl bg-[#221e28] text-xs text-white font-bold disabled:opacity-40 select-none active-press border border-white/5 cursor-pointer"
                  >
                    السابق
                  </button>
                  <span className="text-xs text-outline font-bold">الصفحة {mostViewedMorePage} من {mostViewedMoreTotalPages}</span>
                  <button
                    disabled={mostViewedMorePage >= mostViewedMoreTotalPages}
                    onClick={() => setMostViewedMorePage(prev => prev + 1)}
                    className="p-2 px-4 rounded-xl bg-[#221e28] text-xs text-white font-bold disabled:opacity-40 select-none active-press border border-white/5 cursor-pointer"
                  >
                    التالي
                  </button>
                </div>
              )}
            </main>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full Notifications Overlay Page */}
      <AnimatePresence>
        {showAllNotificationsPage && (
          <motion.div 
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'spring', damping: 25 }}
            className="fixed inset-0 z-[120] bg-[#15121b] flex flex-col overflow-y-auto"
          >
            <header className="h-16 border-b border-white/5 px-4 flex items-center justify-between sticky top-0 bg-[#15121b]/95 backdrop-blur-xl z-20">
              <button 
                onClick={() => setShowAllNotificationsPage(false)}
                className="w-10 h-10 flex items-center justify-center rounded-full text-primary active-press"
              >
                <ChevronLeft size={24} />
              </button>
              <h2 className="text-sm font-bold text-white">جميع الإشعارات والتحديثات</h2>
              <div className="w-10" /> {/* Spacer */}
            </header>

            <main className="p-4 space-y-4 max-w-2xl mx-auto w-full text-right pb-12">
              <div className="flex flex-col items-center justify-center text-center py-6 bg-gradient-to-b from-primary/10 to-transparent rounded-3xl border border-primary/20 p-6 space-y-2">
                <Bell size={36} className="text-primary animate-bounce-slow" />
                <h3 className="font-extrabold text-sm text-white">مركز إشعارات AjiManga</h3>
                <p className="text-xs text-outline max-w-md leading-relaxed">
                  هنا تجد أحدث فصول وأعمال الساحة الفنية بمزامنة حية ولحظية من خوادم مجتمع Azora Moon.
                </p>
              </div>

              <div className="space-y-3">
                {latestPosts.concat(trendingPosts).filter((p, i, self) => p && self.findIndex(x => x && x.slug === p.slug) === i).map((item: any, idx: number) => {
                  const description = item.postContent 
                    ? stripHtml(item.postContent) 
                    : 'مغامرات وفصول جديدة رائعة بانتظارك من فريق الترجمة الفوري لـ أجورامون.';
                  const genres = Array.isArray(item.genres)
                    ? item.genres.map((g: any) => typeof g === 'object' ? g.name : g).slice(0, 3).join(' • ')
                    : '';

                  return (
                    <div 
                      key={`${item.slug}-${idx}`}
                      className="bg-[#1c1824] border border-white/5 hover:border-primary/20 rounded-2xl p-4 flex gap-4 transition-all duration-300 active-press cursor-pointer items-start text-right hover:bg-white/[0.01]"
                      onClick={() => {
                        setSelectedAzoraPost({
                          id: item.id,
                          slug: item.slug,
                          postTitle: item.postTitle,
                          featuredImage: item.featuredImage,
                          genres: item.genres,
                          averageRating: item.averageRating?.toString() || '4.8',
                          seriesStatus: item.seriesStatus || 'ONGOING',
                          chapters: []
                        });
                        setShowAllNotificationsPage(false);
                      }}
                    >
                      <img 
                        src={item.featuredImage} 
                        alt={item.postTitle}
                        className="w-16 sm:w-20 aspect-[3/4.2] object-cover rounded-xl border border-white/5 shadow-md flex-shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex-1 min-w-0 space-y-1.5 py-1">
                        <div className="flex justify-between items-center">
                          <span className="text-[9px] text-primary bg-primary/10 px-2 py-0.5 rounded-full font-mono">{item.seriesStatus || 'ONGOING'}</span>
                          <span className="text-[10px] text-outline font-mono">منذ دقائق</span>
                        </div>
                        <h4 className="font-bold text-sm text-white leading-snug line-clamp-1">{item.postTitle}</h4>
                        <p className="text-xs text-outline/80 leading-relaxed line-clamp-2">{description}</p>
                        {genres && (
                          <div className="text-[10px] text-primary/70 truncate pt-1">{genres}</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </main>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Profile drawer with coin collection values */}
      <AnimatePresence>
        {showProfileDrawer && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowProfileDrawer(false)}
              className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25 }}
              className="fixed inset-y-0 right-0 z-[80] w-80 bg-[#15121b] border-l border-white/5 p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="font-semibold text-lg">منطقتك الخاصة 🔮</h3>
                  <button onClick={() => setShowProfileDrawer(false)} className="p-2 rounded-full hover:bg-white/5">
                    <X size={20} className="text-primary" />
                  </button>
                </div>

                <div className="flex flex-col items-center text-center gap-3 mb-6 p-4 rounded-2xl bg-white/5 border border-white/5">
                  <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-primary/30">
                    <img 
                      className="w-full h-full object-cover" 
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuD_leDDWosfZagjtQWJyNpmtfQwCK2WcnByCuMnzxyALimZX_gQvDmc_8o0dGEa9cACsKe4C-_ZK12eTKMkx-igW_I7fzfegWnrxwwSQu_so8IhdaNM3biEKjwx2PuSF4MljpVLvAABiyWA_WFq7x591hM7jQiPPevT-TOPIYwUDY_pUwX7qJDZAAQrGdcYLs9c0P5HNDE-aLhU4NHAWQyip9dgmUJBtK_MEP3NyPCIQwQabRINtZrwUrxPZRUCTDFqafjRDOJL1ge4" 
                      alt="Avatar" 
                    />
                  </div>
                  <div>
                    <h4 className="font-bold text-on-surface">قارئ مانجا محترف</h4>
                    <span className="text-xs text-primary bg-primary/20 px-3 py-1 rounded-full font-semibold">عضوية بريميوم</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-center p-4 rounded-xl bg-white/[0.02] border border-white/5">
                    <span className="text-sm font-medium">العملات المتاحة 🪙</span>
                    <span className="text-xl font-bold font-mono text-[#ffdcc6]">{userCoins}</span>
                  </div>

                  <button 
                    onClick={() => {
                      setUserCoins(prev => prev + 100);
                      alert("🪙 تهانينا! تمت إضافة 100 عملة مجانية مجاناً لتجربة المانجا المدفوعة.");
                    }}
                    className="w-full py-3 bg-gradient-to-r from-primary-container to-secondary-container hover:shadow-lg hover:shadow-primary-container/20 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 text-white active-press"
                  >
                    <PlusCircle size={16} />
                    شحن 100 عملة مجانية
                  </button>
                </div>
              </div>

              <div className="text-center text-xs text-outline pt-4 border-t border-white/5">
                تطبيق AjiManga Premium v1.4 • 2026
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Chapter locking modal window */}
      <AnimatePresence>
        {showUnlockModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setShowUnlockModal(null)} />
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="relative w-full max-w-sm bg-[#221e28] border border-white/10 rounded-3xl p-6 shadow-2xl z-10 text-center"
            >
              <div className="w-16 h-16 rounded-full bg-primary-container/20 border border-primary/30 flex items-center justify-center mx-auto mb-4 text-primary">
                <Lock size={28} />
              </div>
              <h3 className="font-bold text-lg mb-2 text-white">إلغاء قفل الفصل الأسطوري</h3>
              <p className="text-sm text-outline-variant mb-4">
                يتطلب الفصل {showUnlockModal.number} ({showUnlockModal.title}) <span className="font-bold text-[#ffb784]">30 عملة</span> لإلغاء القفل والاستمتاع بالقراءة الكاملة.
              </p>
              
              <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-3 mb-6 flex justify-around text-xs">
                <div>
                  <span className="text-outline block">رصيدك الحالي</span>
                  <span className="font-bold font-mono text-white">{userCoins} عملة</span>
                </div>
                <div className="w-[1px] bg-white/10" />
                <div>
                  <span className="text-outline block">بعد الخصم</span>
                  <span className="font-bold font-mono text-primary">{userCoins - 30} عملة</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button 
                  onClick={() => confirmUnlockChapter(showUnlockModal)}
                  className="flex-1 py-3 bg-primary text-on-primary rounded-xl text-sm font-semibold hover:opacity-90 active-press"
                >
                  تأكيد وشراء
                </button>
                <button 
                  onClick={() => setShowUnlockModal(null)}
                  className="flex-1 py-3 bg-white/5 text-on-surface-variant rounded-xl text-sm font-semibold hover:bg-white/10"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FLOATING READER INTERACTIVE SETTINGS MODAL */}
      <AnimatePresence>
        {showSettingsModal && (
          <div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
            <div className="absolute inset-0" onClick={() => setShowSettingsModal(false)} />
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25 }}
              className="relative w-full max-w-md bg-[#221e28] rounded-t-3xl rounded-b-xl p-6 shadow-2xl z-10"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-lg text-white flex items-center gap-2">
                  <SettingsIcon size={20} className="text-primary" />
                  خيارات القراءة والراحة الليلية
                </h3>
                <button onClick={() => setShowSettingsModal(false)} className="text-on-surface-variant p-1 rounded-full hover:bg-white/5">
                  <X size={18} />
                </button>
              </div>

              {/* Scrolling direction modes */}
              <div className="space-y-4 mb-6">
                <span className="text-xs font-semibold text-[#bca5ff] tracking-wider uppercase">اتجاه القراءة المتقدم</span>
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={() => setReaderSettings(prev => ({ ...prev, direction: 'vertical' }))}
                    className={`flex flex-col items-center gap-2.5 p-4 rounded-2xl border transition-all ${
                      readerSettings.direction === 'vertical' 
                        ? 'bg-primary text-on-primary border-primary shadow-lg shadow-primary/20' 
                        : 'bg-white/5 border-white/5 text-outline-variant hover:bg-white/10'
                    }`}
                  >
                    <BookOpen size={18} />
                    <span className="text-xs">طولي مستمر (Webtoon)</span>
                  </button>
                  <button 
                    onClick={() => setReaderSettings(prev => ({ ...prev, direction: 'horizontal' }))}
                    className={`flex flex-col items-center gap-2.5 p-4 rounded-2xl border transition-all ${
                      readerSettings.direction === 'horizontal' 
                        ? 'bg-primary text-on-primary border-primary shadow-lg shadow-primary/20' 
                        : 'bg-white/5 border-white/5 text-outline-variant hover:bg-white/10'
                    }`}
                  >
                    <ChevronLeft size={18} />
                    <span className="text-xs">أفقي تقليدي (Manga)</span>
                  </button>
                </div>
              </div>

              {/* Eye Comfort Warm Light Filter Slider */}
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-outline">مرشح حماية العين</span>
                  <span className="text-primary font-mono">{readerSettings.comfortLevel}% دافئ</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="40" 
                  value={readerSettings.comfortLevel}
                  onChange={(e) => setReaderSettings(prev => ({ ...prev, comfortLevel: parseInt(e.target.value, 10) }))}
                  className="w-full accent-primary bg-white/10 rounded-lg appearance-none h-1 cursor-pointer" 
                />
              </div>

              {/* Custom toggles */}
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.02] border border-white/5">
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">عدسات التكبير الذكية (Smart Zoom)</span>
                    <span className="text-xs text-outline">تكبير وتمركز تلقائي للفريمات</span>
                  </div>
                  <button 
                    onClick={() => setReaderSettings(prev => ({ ...prev, smartZoom: !prev.smartZoom }))}
                    className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 ${
                      readerSettings.smartZoom ? 'bg-primary flex justify-end' : 'bg-white/15 flex justify-start'
                    }`}
                  >
                    <span className="w-4 h-4 bg-white rounded-full shadow-md" />
                  </button>
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.02] border border-white/5">
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">التحميل والتدوير التلقائي</span>
                    <span className="text-xs text-outline font-body-sm">تحميل مستمر للفصول لحفظ الباقة</span>
                  </div>
                  <button 
                    onClick={() => setReaderSettings(prev => ({ ...prev, continuousScroll: !prev.continuousScroll }))}
                    className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 ${
                      readerSettings.continuousScroll ? 'bg-primary flex justify-end' : 'bg-white/15 flex justify-start'
                    }`}
                  >
                    <span className="w-4 h-4 bg-white rounded-full shadow-md" />
                  </button>
                </div>
              </div>

              <button 
                onClick={() => setShowSettingsModal(false)}
                className="w-full mt-6 py-4 bg-primary text-on-primary font-bold rounded-2xl text-sm active-press"
              >
                تطبيق التفضيلات الحالية
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DYNAMIC COMPANION CHAT PANEL Overlay */}
      <AnimatePresence>
        {isCompanionOpen && (
          <>
            <div className="fixed inset-0 z-[120] bg-black/40 backdrop-blur-xs" onClick={() => setIsCompanionOpen(false)} />
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', strokeWidth: 1.5, damping: 24 }}
              className="fixed bottom-0 inset-x-0 z-[130] max-h-[80vh] bg-[#1d1a24] border-t border-primary/20 rounded-t-3xl flex flex-col shadow-2xl overflow-hidden"
            >
              {/* Header */}
              <div className="bg-[#221e28] px-6 py-4 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary relative">
                    <Sparkles size={20} />
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-[#221e28]"></span>
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white flex items-center gap-1.5">
                      مرافق الذكاء الاصطناعي اجي 🔮
                    </h3>
                    <span className="text-xs text-outline">مساعدك التقني واللغوي الذكي</span>
                  </div>
                </div>
                <button 
                  onClick={() => setIsCompanionOpen(false)}
                  className="p-1 rounded-full text-outline hover:bg-white/5"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Chat Viewport */}
              <div className="flex-1 p-6 overflow-y-auto space-y-4 max-h-[50vh] min-h-[300px]">
                {companionMessages.map((m, idx) => (
                  <div key={idx} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div 
                      className={`max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed shadow-md ${
                        m.sender === 'user' 
                          ? 'bg-primary text-on-primary rounded-tr-none' 
                          : 'bg-[#221e28] text-white border border-white/5 rounded-tl-none'
                      }`}
                    >
                      <p>{m.text}</p>
                      <span className={`block text-[10px] mt-1.5 text-right ${m.sender === 'user' ? 'text-white/70' : 'text-outline'}`}>
                        {m.time}
                      </span>
                    </div>
                  </div>
                ))}
                
                {isCompanionLoading && (
                  <div className="flex justify-start">
                    <div className="bg-[#221e28] border border-white/5 rounded-2xl rounded-tl-none p-4 max-w-[80vw] flex items-center gap-2">
                      <RefreshCw size={14} className="animate-spin text-primary" />
                      <span className="text-xs text-outline">بث نبضات التفكير من Gemini...</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Input section */}
              <div className="p-4 bg-[#2c2833] border-t border-white/5 flex gap-2">
                <input 
                  type="text"
                  placeholder="اسأل رفيقك عن الشخصيات، أو النظريات، أو ترجمة فريم..."
                  value={companionInputText}
                  onChange={(e) => setCompanionInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') sendCompanionChatMessage();
                  }}
                  className="flex-1 bg-black/35 rounded-xl border border-white/5 px-4 text-xs font-body-sm text-white focus:outline-none focus:ring-1 focus:ring-primary h-12"
                />
                <button 
                  onClick={sendCompanionChatMessage}
                  disabled={!companionInputText.trim() || isCompanionLoading}
                  className="w-12 h-12 rounded-xl bg-primary text-on-primary flex items-center justify-center transition-all disabled:opacity-45 disabled:scale-100 active-press"
                >
                  <Send size={16} />
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ----------------------------------------------------
          APPLICATION BODY VIEW CONTAINER RENDER
         ---------------------------------------------------- */}

      {/* CHAPTER READER VIEW */}
      {selectedAzoraChapter ? (() => {
        const total = azoraPages.length;
        return (
          <div className="relative min-h-screen bg-[#100d16]">
            
            {/* Top glass interface sheet */}
            <header className={`fixed top-0 inset-x-0 z-50 h-16 px-4 bg-[#15121b]/95 backdrop-blur-xl border-b border-white/10 transition-transform flex items-center justify-between ${showReaderUI ? 'translate-y-0' : '-translate-y-full'}`}>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => {
                    setSelectedAzoraChapter(null);
                  }}
                  className="w-10 h-10 flex items-center justify-center rounded-full text-primary active-press cursor-pointer"
                >
                  <ChevronLeft size={24} />
                </button>
                <div className="flex flex-col text-right">
                  <span className="text-sm font-bold text-primary">{selectedAzoraPost?.postTitle || 'أزورا مانهوا'}</span>
                  {selectedAzoraPost?.chapters && selectedAzoraPost.chapters.length > 0 ? (
                    <select
                      value={(() => {
                        const activeChObj = selectedAzoraPost.chapters.find((c: any) => 
                          (selectedAzoraChapter.id && c.id === selectedAzoraChapter.id) ||
                          (selectedAzoraChapter.chapterSlug && c.slug === selectedAzoraChapter.chapterSlug)
                        );
                        return activeChObj ? (activeChObj.id || activeChObj.slug) : (selectedAzoraChapter.id || selectedAzoraChapter.chapterSlug || '');
                      })()}
                      onChange={(e) => {
                        const targetVal = e.target.value;
                        const found = selectedAzoraPost.chapters.find((c: any) => c.id === targetVal || c.slug === targetVal);
                        if (found) {
                          if (found.isLocked && !unlockedChapters.has(found.id)) {
                            const cost = 30;
                            if (userCoins >= cost) {
                              if (confirm(`هذا الفصل المميز مغلق. هل تود فك قفله بتكلفة ${cost} عملات؟`)) {
                                setUserCoins(prev => prev - cost);
                                setUnlockedChapters(prev => {
                                  const s = new Set(prev);
                                  s.add(found.id);
                                  return s;
                                });
                              } else {
                                return;
                              }
                            } else {
                              alert('⚠️ رصيدك غير كافٍ لفتح هذا الفصل المميز.');
                              return;
                            }
                          }

                          if (unlockedChapters.has(found.id)) {
                            found.isLocked = false;
                          }

                          if (found.isAccessible === false) {
                            alert('⚠️ عذراً، هذا الفصل المطور غير متوفر للقراءة حالياً.');
                            return;
                          }

                          // WIPE continuous page scroll caches to enforce fresh, direct chapter reloading
                          setAzoraPages([]);
                          setLoadedChapters([]);
                          setReaderCurrentPage(1);
                          setReaderTotalPages(1);
                          if (readerScrollRef.current) {
                            readerScrollRef.current.scrollTop = 0;
                          }

                          const num = found.number !== undefined ? Number(found.number) : parseFloat(found.slug?.replace(/[^0-9.]/g, '') || '1');
                          setSelectedAzoraChapter({
                            seriesSlug: selectedAzoraPost.slug,
                            chapterSlug: found.slug,
                            chapterNumber: num,
                            title: found.chapterName || `الفصل ${num}`,
                            isLocked: found.isLocked === true,
                            id: found.id
                          });
                        }
                      }}
                      className="bg-black/40 text-[10px] text-outline border border-white/10 px-2 py-0.5 rounded-lg outline-none max-w-[150px] md:max-w-[200px] text-right font-medium cursor-pointer"
                      style={{ direction: 'rtl' }}
                    >
                      {selectedAzoraPost.chapters.map((chap: any, idx: number) => (
                        <option key={`${chap.id || chap.slug || 'chap'}-${idx}`} value={chap.id || chap.slug} className="bg-[#15121b] text-white">
                          {chap.chapterName || `الفصل ${chap.number}`} {chap.isLocked && !unlockedChapters.has(chap.id) ? ' 🔒' : ''} {chap.isAccessible === false ? ' 🚫' : ''}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-xs text-outline font-medium">{selectedAzoraChapter.title}</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 text-on-surface-variant font-mono">
                <button onClick={() => setShowSettingsModal(true)} className="p-2 rounded-full hover:bg-white/5 cursor-pointer">
                  <SettingsIcon size={20} className="text-primary" />
                </button>
                <button onClick={() => setIsCompanionOpen(true)} className="p-2 text-primary rounded-full hover:bg-white/5 flex items-center gap-1 cursor-pointer">
                  <Sparkles size={18} className="animate-pulse" />
                </button>
              </div>
            </header>

            {/* Core Webtoon Content Scroll Viewport with Lazy, Prefetch and Retry */}
            {readerSettings.direction === 'horizontal' ? (
              <main 
                className="w-full h-screen pt-16 pb-24 flex items-center justify-center bg-black relative"
              >
                {loadingPages ? (
                  <div className="flex flex-col items-center justify-center py-40 space-y-4">
                    <RefreshCw size={36} className="animate-spin text-primary" />
                    <p className="text-sm text-outline font-body-sm">جاري تفكيك صفحات الفصل واستخراج الصور الآمنة...</p>
                  </div>
                ) : pagesError ? (
                  <div className="text-center py-32 px-6 space-y-4">
                    <p className="text-sm text-red-400 font-bold">⚠️ {pagesError}</p>
                    <button 
                      onClick={() => {
                        const temp = selectedAzoraChapter;
                        setSelectedAzoraChapter(null);
                        setTimeout(() => setSelectedAzoraChapter(temp), 100);
                      }}
                      className="px-6 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold active-press"
                    >
                      إعادة المحاولة الفورية
                    </button>
                  </div>
                ) : azoraPages.length > 0 ? (() => {
                  const idx = Math.max(0, Math.min(azoraPages.length - 1, readerCurrentPage - 1));
                  const pageUrl = azoraPages[idx];
                  const retryCount = imageRetries[pageUrl] || 0;
                  return (
                    <div 
                      className="w-full h-full flex items-center justify-center relative select-none animate-fade-in"
                    >
                      {/* Left Half of screen - Next Page hotspot (RTL increases page) */}
                      <div 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNextPageAzora();
                        }}
                        className="absolute left-0 inset-y-0 w-[42%] z-10 cursor-alias flex items-center justify-start pl-4 group"
                        title="الصفحة التالية"
                      >
                        <div className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-primary border border-white/10 shadow-lg">
                          <ChevronLeft className="rotate-180" size={24} />
                        </div>
                      </div>

                      {/* Right Half of screen - Previous Page hotspot (RTL decreases page) */}
                      <div 
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePrevPageAzora();
                        }}
                        className="absolute right-0 inset-y-0 w-[42%] z-10 cursor-alias flex items-center justify-end pr-4 group"
                        title="الصفحة السابقة"
                      >
                        <div className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-primary border border-white/10 shadow-lg">
                          <ChevronLeft size={24} />
                        </div>
                      </div>

                      {/* Middle Hotspot to toggle Header/Footer Controls */}
                      <div 
                        onClick={() => setShowReaderUI(prev => !prev)}
                        className="absolute inset-y-0 left-[42%] right-[42%] z-20 cursor-pointer"
                        title="تبديل الخيارات"
                      />

                      {/* Image Viewer Frame */}
                      <div className="relative max-w-full max-h-[84vh] flex items-center justify-center p-2">
                        <img 
                          src={pageUrl} 
                          alt={`Manga Page ${idx + 1}`} 
                          className="max-w-full max-h-[82vh] object-contain select-none shadow-2xl rounded-sm border border-white/5 transition-all duration-300"
                          referrerPolicy="no-referrer"
                          loading="eager"
                          onError={(e) => {
                            if (retryCount < 3) {
                              setTimeout(() => {
                                setImageRetries(prev => ({ ...prev, [pageUrl]: retryCount + 1 }));
                                e.currentTarget.src = pageUrl + (pageUrl.includes('?') ? '&' : '?') + 'retry=' + (retryCount + 1);
                              }, 1000 * (retryCount + 1));
                            }
                          }}
                        />

                        {/* Top-Right Floating info overlay */}
                        <div className="absolute top-4 right-4 bg-black/85 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-full text-xs text-[#d0bcff] font-bold shadow-lg flex items-center gap-1.5">
                          <span>الصفحة</span>
                          <span className="font-mono text-primary text-sm">{idx + 1}</span>
                          <span className="text-outline">/</span>
                          <span className="font-mono text-outline">{azoraPages.length}</span>
                        </div>
                        
                        {retryCount > 0 && (
                          <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center p-4 rounded-lg">
                            <RefreshCw size={24} className="animate-spin text-primary mb-2" />
                            <p className="text-xs text-outline font-body-sm">فشلت الصورة. محاولة استعادة {retryCount}/3...</p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })() : null}
              </main>
            ) : (
              <main 
                ref={readerScrollRef}
                onScroll={(e) => {
                  const target = e.currentTarget;
                  const scrollTop = target.scrollTop;
                  const scrollHeight = target.scrollHeight;
                  const clientHeight = target.clientHeight;
                  const maxScroll = scrollHeight - clientHeight;
                  if (maxScroll <= 0) return;
                  
                  // Compute overall scroll percentage smoothly from 0 to 100
                  const percentage = Math.min(100, Math.max(0, Math.round((scrollTop / maxScroll) * 100)));
                  
                  // Coordinate-based page element detection inside the scrolling viewport
                  const containerTop = target.getBoundingClientRect().top;
                  let foundPageIdx = -1;
                  let foundCh = null;
                  let detectionSuccess = false;
                  
                  for (let chIdx = 0; chIdx < loadedChapters.length; chIdx++) {
                    const ch = loadedChapters[chIdx];
                    for (let pIdx = 0; pIdx < ch.pages.length; pIdx++) {
                      const el = document.getElementById(`page-${ch.id || ch.chapterSlug}-${pIdx}`);
                      if (el) {
                        const rect = el.getBoundingClientRect();
                        // Top of page is near or above viewport focal line, and bottom of page is still in view
                        if (rect.top - containerTop <= 250 && rect.bottom - containerTop >= 50) {
                          foundPageIdx = pIdx;
                          foundCh = ch;
                          detectionSuccess = true;
                          break;
                        }
                      }
                    }
                    if (detectionSuccess) break;
                  }

                  if (detectionSuccess && foundCh) {
                    const localPage = foundPageIdx + 1;
                    const totalOfCh = foundCh.pages.length;
                    
                    if (localPage !== readerCurrentPage) {
                      setReaderCurrentPage(localPage);
                    }
                    if (totalOfCh !== readerTotalPages) {
                      setReaderTotalPages(totalOfCh);
                    }
                    
                    // Compute chapter progress relative to current chapter
                    const innerPercent = Math.min(100, Math.round((foundPageIdx / Math.max(1, totalOfCh - 1)) * 100));
                    setReaderProgressPercent(innerPercent);
                    
                    if (foundCh.chapterSlug !== selectedAzoraChapter.chapterSlug) {
                      setSelectedAzoraChapter({
                        seriesSlug: selectedAzoraPost.slug,
                        chapterSlug: foundCh.chapterSlug,
                        chapterNumber: foundCh.chapterNumber,
                        title: foundCh.title,
                        isLocked: foundCh.isLocked,
                        id: foundCh.id
                      });
                    }
                  } else {
                    // Fallback to standard scroll calculation
                    setReaderProgressPercent(percentage);
                    const totalPages = loadedChapters.reduce((acc, ch) => acc + ch.pages.length, 0);
                    const globalPageGuessed = Math.max(1, Math.min(totalPages, Math.ceil((percentage / 100) * totalPages)));
                    
                    let cumulative = 0;
                    let activeCh = loadedChapters[0];
                    let localChapterPage = 1;
                    
                    for (const ch of loadedChapters) {
                      if (globalPageGuessed > cumulative && globalPageGuessed <= cumulative + ch.pages.length) {
                        activeCh = ch;
                        localChapterPage = globalPageGuessed - cumulative;
                        break;
                      }
                      cumulative += ch.pages.length;
                    }
                    
                    if (activeCh) {
                      if (localChapterPage !== readerCurrentPage) {
                        setReaderCurrentPage(localChapterPage);
                        setReaderTotalPages(activeCh.pages.length);
                      }
                      
                      if (activeCh.chapterSlug !== selectedAzoraChapter.chapterSlug) {
                        setSelectedAzoraChapter({
                          seriesSlug: selectedAzoraPost.slug,
                          chapterSlug: activeCh.chapterSlug,
                          chapterNumber: activeCh.chapterNumber,
                          title: activeCh.title,
                          isLocked: activeCh.isLocked,
                          id: activeCh.id
                        });
                      }
                    }
                  }

                  // Auto prefetch and append next chapter when getting close to bottom (35px buffer)
                  const totalPages = loadedChapters.reduce((acc, ch) => acc + ch.pages.length, 0);
                  const isAtBottom = scrollTop + clientHeight >= scrollHeight - 35;
                  if (isAtBottom && !loadingNextChapter && totalPages > 0) {
                    appendNextAzoraChapter();
                  }
                }}
                className="w-full h-screen overflow-y-auto pt-16 pb-24 flex flex-col items-center gap-0 bg-black hide-scrollbar"
                onClick={() => setShowReaderUI(prev => !prev)}
              >
                {loadingPages ? (
                  <div className="flex flex-col items-center justify-center py-40 space-y-4">
                    <RefreshCw size={36} className="animate-spin text-primary" />
                    <p className="text-sm text-outline font-body-sm">جاري تفكيك صفحات الفصل واستخراج الصور الآمنة...</p>
                  </div>
                ) : pagesError ? (
                  <div className="text-center py-32 px-6 space-y-4">
                    <p className="text-sm text-red-400 font-bold">⚠️ {pagesError}</p>
                    <button 
                      onClick={() => {
                        const temp = selectedAzoraChapter;
                        setSelectedAzoraChapter(null);
                        setTimeout(() => setSelectedAzoraChapter(temp), 100);
                      }}
                      className="px-6 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold active-press"
                    >
                      إعادة المحاولة الفورية
                    </button>
                  </div>
                ) : (
                  loadedChapters.map((ch, chIdx) => (
                    <div 
                      key={ch.chapterSlug || chIdx} 
                      className={`w-full flex flex-col items-center ${
                        readerSettings.webtoonGap === 'none' ? 'gap-0' :
                        readerSettings.webtoonGap === 'medium' ? 'gap-3' : 'gap-6'
                      }`}
                    >
                      {/* Chapter Heading separator line */}
                      {loadedChapters.length > 1 && (
                        <div className="w-full max-w-[800px] my-6 py-6 px-4 bg-[#1b1723] rounded-2xl border border-white/5 flex flex-col items-center justify-center text-center shadow-lg animate-fade-in">
                          <span className="text-primary font-bold text-[10px] tracking-widest uppercase mb-1 font-mono">السيناريو المستمر</span>
                          <h4 className="text-white text-md font-extrabold font-body">{ch.title}</h4>
                          <span className="text-[10px] text-outline mt-1 font-body-sm">تم فتح صفحات الفصل تلقائياً</span>
                        </div>
                      )}
                      
                      {ch.pages.map((pageUrl, idx) => {
                        const retryCount = imageRetries[pageUrl] || 0;
                        return (
                          <div 
                            id={`page-${ch.id || ch.chapterSlug}-${idx}`}
                            key={idx} 
                            className={`w-full relative min-h-[400px] bg-neutral-900 flex items-center justify-center transition-all ${
                              readerSettings.fullWidthImages ? 'max-w-full' : 'max-w-[800px]'
                            } ${
                              readerSettings.webtoonGap === 'none' 
                                ? 'border-none' 
                                : readerSettings.webtoonGap === 'medium' ? 'border-b-2 border-black/80 pb-3' : 'border-b-4 border-black pb-6'
                            }`}
                            style={{ contentVisibility: 'auto' }}
                          >
                            <img 
                              src={pageUrl} 
                              alt={`${ch.title} - Page ${idx + 1}`} 
                              className="w-full h-auto object-contain select-none"
                              referrerPolicy="no-referrer"
                              loading={chIdx === 0 && idx < 3 ? 'eager' : 'lazy'}
                              onError={(e) => {
                                if (retryCount < 3) {
                                  setTimeout(() => {
                                    setImageRetries(prev => ({ ...prev, [pageUrl]: retryCount + 1 }));
                                    e.currentTarget.src = pageUrl + (pageUrl.includes('?') ? '&' : '?') + 'retry=' + (retryCount + 1);
                                  }, 1000 * (retryCount + 1));
                                }
                              }}
                            />
                            
                            {/* CSS status indicator */}
                            <div className="absolute top-2 right-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-[10px] text-white z-10">
                              {ch.title} - صفحة {idx + 1} / {ch.pages.length}
                            </div>

                            {retryCount > 0 && (
                              <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center p-4">
                                <p className="text-[10px] text-outline">فشلت الصورة. محاولة استعادة {retryCount}/3...</p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))
                )}
                
                {/* Visual loader for appended chapters */}
                {loadingNextChapter && (
                  <div className="w-full max-w-[800px] py-12 flex flex-col items-center justify-center gap-3 bg-[#131119] border-t border-white/5">
                    <RefreshCw className="animate-spin text-primary" size={24} />
                    <p className="text-xs text-outline font-mono">جاري تحميل وتأمين صور الفصل التالي تلقائياً...</p>
                  </div>
                )}
                
                {/* Premium lock block barrier printed directly inside scroll feed */}
                {(() => {
                  if (loadedChapters.length === 0) return null;
                  const chapters = (selectedAzoraPost?.chapters || []).filter((c: any) => c.isAccessible === true);
                  const lastChapter = loadedChapters[loadedChapters.length - 1];
                  const currentIdx = chapters.findIndex((c: any) => c.slug === lastChapter.chapterSlug);
                  const targetIdx = currentIdx + 1;
                  
                  if (targetIdx >= 0 && targetIdx < chapters.length) {
                    const nextChapter = chapters[targetIdx];
                    if (nextChapter.isLocked && !unlockedChapters.has(nextChapter.id)) {
                      return (
                        <div className="w-full max-w-[800px] my-8 p-8 bg-[#1f1624] border border-red-500/20 rounded-2xl flex flex-col items-center justify-center text-center space-y-4 shadow-xl animate-fade-in">
                          <div className="w-12 h-12 bg-red-500/10 text-red-400 rounded-full flex items-center justify-center">
                            <Lock size={24} />
                          </div>
                          <div className="space-y-1">
                            <h4 className="text-white text-md font-bold font-body">{nextChapter.chapterName || `الفصل ${nextChapter.number}`} مغلق لقراء العضوية المميزة</h4>
                            <p className="text-xs text-outline max-w-sm">للاستمتاع بقرأة هذا الفصل من مانهوا {selectedAzoraPost?.postTitle}، قم بفك القفل والمتابعة.</p>
                          </div>
                          <button
                            onClick={() => {
                              const cost = 30;
                              if (userCoins >= cost) {
                                if (confirm(`هل تود فك قفل هذا الفصل المميز بتكلفة ${cost} عملات؟`)) {
                                  setUserCoins(prev => prev - cost);
                                  setUnlockedChapters(prev => {
                                    const s = new Set(prev);
                                    s.add(nextChapter.id);
                                    return s;
                                  });
                                  setTimeout(() => appendNextAzoraChapter(), 200);
                                }
                              } else {
                                alert('⚠️ رصيدك عملاتك المجانية غير كافٍ لفك القفل! قم بالدخول للإعدادات لشحن رصيدك مجاناً.');
                              }
                            }}
                            className="px-6 py-2.5 bg-primary text-on-primary rounded-xl text-xs font-bold active-press cursor-pointer flex items-center gap-2"
                          >
                            <Sparkles size={14} />
                            <span>استهلاك 30 عملة لفك القفل والمتابعة</span>
                          </button>
                        </div>
                      );
                    }
                  }
                  return null;
                })()}
              </main>
            )}

            {/* Bottom Controls interface sheet */}
            <nav className={`fixed bottom-0 inset-x-0 z-50 bg-[#1d1a24]/90 backdrop-blur-3xl border-t border-white/10 px-6 pb-6 pt-4 flex flex-col gap-4 shadow-xl transition-transform ${showReaderUI ? 'translate-y-0' : 'translate-y-full'}`}>
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center px-1">
                  <span className="text-xs text-outline-variant font-semibold">صفحة {readerCurrentPage} / {readerTotalPages}</span>
                  <span className="text-xs text-primary font-bold">تمت قراءة {readerProgressPercent}%</span>
                </div>
                <div className="relative w-full h-1 bg-white/10 rounded-full overflow-hidden">
                  <div className="absolute left-0 top-0 h-full bg-primary font-mono" style={{ width: `${readerProgressPercent}%` }}></div>
                </div>
              </div>

              <div className="flex justify-between items-center h-14 font-mono">
                <button 
                  onClick={() => navigateAzoraChapter('next')}
                  className="flex flex-col items-center justify-center text-outline-variant hover:text-white cursor-pointer"
                >
                  <ChevronLeft className="text-xs" size={20} />
                  <span className="text-[10px] uppercase font-bold text-outline">الفصل التالي</span>
                </button>

                <div className="flex items-center gap-4 bg-white/5 rounded-full px-5 h-11">
                  <button onClick={() => setShowSettingsModal(true)} className="text-on-surface-variant p-1 cursor-pointer">
                    <Sun size={18} />
                  </button>
                  <div className="w-[1px] h-4 bg-white/10" />
                  <button 
                    onClick={() => {
                      setReaderSettings(prev => ({ ...prev, comfortLevel: prev.comfortLevel > 0 ? 0 : 35 }));
                    }}
                    className={`p-1 cursor-pointer ${readerSettings.comfortLevel > 0 ? 'text-primary' : 'text-on-surface-variant'}`}
                  >
                    <Eye size={18} />
                  </button>
                  <div className="w-[1px] h-4 bg-white/10" />
                  <button onClick={() => setIsCompanionOpen(true)} className="text-primary flex items-center gap-1 font-bold cursor-pointer">
                    <Sparkles size={16} />
                    <span className="text-[10px]">مرافق اجي</span>
                  </button>
                </div>

                <button 
                  onClick={() => navigateAzoraChapter('prev')}
                  className="flex flex-col items-center justify-center text-outline-variant hover:text-white cursor-pointer"
                >
                  <ChevronLeft className="rotate-180" size={20} />
                  <span className="text-[10px] uppercase font-bold text-outline">الفصل السابق</span>
                </button>
              </div>
            </nav>
          </div>
        );
      })() : selectedChapterId ? (() => {
        const chapter = INITIAL_CHAPTERS.find(c => c.id === selectedChapterId);
        const parentManga = MANGA_DATABASE.find(m => m.id === (chapter?.mangaId || 'solo-leveling')) || MANGA_DATABASE[0];
        
        return (
          <div className="relative min-h-screen bg-[#100d16]">
            
            {/* Top glass interface sheet */}
            <header className={`fixed top-0 inset-x-0 z-50 h-16 px-4 bg-surface/40 backdrop-blur-xl border-b border-white/10 transition-transform flex items-center justify-between ${showReaderUI ? 'translate-y-0' : '-translate-y-full'}`}>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => {
                    setSelectedChapterId(null);
                    setSelectedMangaId((chapter && chapter.mangaId) || 'solo-leveling');
                  }}
                  className="w-10 h-10 flex items-center justify-center rounded-full text-primary active-press"
                >
                  <ChevronLeft size={24} />
                </button>
                <div className="flex flex-col text-right">
                  <span className="text-sm font-bold text-primary">{parentManga.titleEn}</span>
                  <span className="text-xs text-outline font-medium">الفصل {chapter?.number} • {chapter?.title}</span>
                </div>
              </div>

              <div className="flex items-center gap-1 text-on-surface-variant">
                <button onClick={() => setShowSettingsModal(true)} className="p-2 rounded-full hover:bg-white/5">
                  <SettingsIcon size={20} className="text-primary" />
                </button>
                <button onClick={() => setIsCompanionOpen(true)} className="p-2 text-primary rounded-full hover:bg-white/5 flex items-center gap-1">
                  <Sparkles size={18} className="animate-pulse" />
                </button>
              </div>
            </header>

            {/* Core Webtoon Content Scroll Viewport */}
            {readerSettings.direction === 'horizontal' ? (
              <main 
                className="w-full h-screen pt-16 pb-24 flex items-center justify-center bg-black relative"
              >
                {chapter && chapter.pages.length > 0 ? (() => {
                  const idx = Math.max(0, Math.min(chapter.pages.length - 1, readerCurrentPage - 1));
                  const pageUrl = chapter.pages[idx];
                  return (
                    <div 
                      className="w-full h-full flex items-center justify-center relative select-none animate-fade-in"
                    >
                      {/* Left Half of screen - Next Page hotspot (RTL increases page) */}
                      <div 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNextPageLocal(chapter.pages.length);
                        }}
                        className="absolute left-0 inset-y-0 w-[42%] z-10 cursor-alias flex items-center justify-start pl-4 group"
                        title="الصفحة التالية"
                      >
                        <div className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-primary border border-white/10 shadow-lg">
                          <ChevronLeft size={24} />
                        </div>
                      </div>

                      {/* Right Half of screen - Previous Page hotspot (RTL decreases page) */}
                      <div 
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePrevPageLocal(chapter.pages.length);
                        }}
                        className="absolute right-0 inset-y-0 w-[42%] z-10 cursor-alias flex items-center justify-end pr-4 group"
                        title="الصفحة السابقة"
                      >
                        <div className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-primary border border-white/10 shadow-lg">
                          <ChevronLeft className="rotate-180" size={24} />
                        </div>
                      </div>

                      {/* Middle Hotspot to toggle Header/Footer Controls */}
                      <div 
                        onClick={() => setShowReaderUI(prev => !prev)}
                        className="absolute inset-y-0 left-[42%] right-[42%] z-20 cursor-pointer"
                        title="تبديل الخيارات"
                      />

                      {/* Image Viewer Frame */}
                      <div className="relative max-w-full max-h-[84vh] flex items-center justify-center p-2">
                        <img 
                          src={pageUrl} 
                          alt={`Manga Page ${idx + 1}`} 
                          className="max-w-full max-h-[82vh] object-contain select-none shadow-2xl rounded-sm border border-white/5 transition-all duration-300"
                          referrerPolicy="no-referrer"
                          loading="eager"
                        />

                        {/* Top-Right Absolute floating info */}
                        <div className="absolute top-4 right-4 bg-black/85 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-full text-xs text-[#d0bcff] font-bold shadow-lg flex items-center gap-1.5">
                          <span>الصفحة</span>
                          <span className="font-mono text-primary text-sm">{idx + 1}</span>
                          <span className="text-outline">/</span>
                          <span className="font-mono text-outline">{chapter.pages.length}</span>
                        </div>
                      </div>
                    </div>
                  );
                })() : null}
              </main>
            ) : (
              <main 
                ref={readerScrollRef}
                onScroll={handleScrollProgress}
                className="w-full h-screen overflow-y-auto pt-16 pb-24 flex flex-col items-center gap-0 bg-[#000000] hide-scrollbar"
                onClick={() => setShowReaderUI(prev => !prev)}
              >
                {chapter?.pages.map((p, idx) => (
                  <div key={idx} className="w-full max-w-[800px] relative aspect-auto hover:opacity-95 transition-opacity" style={{ contentVisibility: 'auto' }}>
                    <img 
                      src={p} 
                      alt={`manga page ${idx + 1}`} 
                      className="w-full h-auto object-contain select-none"
                      referrerPolicy="no-referrer"
                      loading={idx > 1 ? 'lazy' : 'eager'}
                    />
                    
                    {/* Overlay page indicators */}
                    <div className="absolute top-2 right-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-[10px] text-white">
                      {idx + 1} / {chapter.pages.length}
                    </div>
                  </div>
                ))}
              </main>
            )}

            {/* Bottom Controls interface sheet */}
            <nav className={`fixed bottom-0 inset-x-0 z-50 bg-[#1d1a24]/85 backdrop-blur-3xl border-t border-white/10 px-6 pb-6 pt-4 flex flex-col gap-4 shadow-xl transition-transform ${showReaderUI ? 'translate-y-0' : 'translate-y-full'}`}>
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center px-1">
                  <span className="text-xs text-outline-variant font-semibold">صفحة {readerCurrentPage} / {readerTotalPages}</span>
                  <span className="text-xs text-primary font-bold">تمت قراءة {readerProgressPercent}%</span>
                </div>
                <div className="relative w-full h-1 bg-white/10 rounded-full overflow-hidden">
                  <div className="absolute left-0 top-0 h-full bg-primary" style={{ width: `${readerProgressPercent}%` }}></div>
                </div>
              </div>

              <div className="flex justify-between items-center h-14">
                <button 
                  onClick={() => navigateLocalChapter('next')}
                  className="flex flex-col items-center justify-center text-outline-variant hover:text-white cursor-pointer"
                >
                  <ChevronLeft className="text-xs" size={20} />
                  <span className="text-[10px] uppercase font-bold text-outline">الفصل التالي</span>
                </button>

                <div className="flex items-center gap-4 bg-white/5 rounded-full px-5 h-11">
                  <button onClick={() => setShowSettingsModal(true)} className="text-on-surface-variant p-1">
                    <Sun size={18} />
                  </button>
                  <div className="w-[1px] h-4 bg-white/10" />
                  <button 
                    onClick={() => {
                      setReaderSettings(prev => ({ ...prev, comfortLevel: prev.comfortLevel > 0 ? 0 : 35 }));
                    }}
                    className={`p-1 ${readerSettings.comfortLevel > 0 ? 'text-primary' : 'text-on-surface-variant'}`}
                  >
                    <Eye size={18} />
                  </button>
                  <div className="w-[1px] h-4 bg-white/10" />
                  <button onClick={() => setIsCompanionOpen(true)} className="text-primary flex items-center gap-1 font-bold">
                    <Sparkles size={16} />
                    <span className="text-[10px]">مرافق اجي</span>
                  </button>
                </div>

                <button 
                  onClick={() => navigateLocalChapter('prev')}
                  className="flex flex-col items-center justify-center text-outline-variant hover:text-white cursor-pointer"
                >
                  <ChevronLeft className="rotate-180" size={20} />
                  <span className="text-[10px] uppercase font-bold text-outline">الفصل السابق</span>
                </button>
              </div>
            </nav>
          </div>
        );
      })() : 

      /* DETAILS MANGA MODAL OR SHEET */
      selectedAzoraPost ? (() => {
        const post = selectedAzoraPost;
        const genresList = (Array.isArray(post.genres) ? post.genres : (post.genres || '').split(','))
          .map((g: any) => typeof g === 'object' ? g?.name : g)
          .filter(Boolean);
        const chapters = post.chapters || [];
        
        return (
          <div className="relative min-h-screen bg-[#15121b] text-right">
            <header className="absolute top-0 inset-x-0 z-50 h-16 px-4 flex items-center justify-between">
              <button 
                onClick={() => setSelectedAzoraPost(null)}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-black/60 backdrop-blur-md text-white border border-white/5 active-press shadow-md cursor-pointer animate-fade-in"
              >
                <ArrowLeft size={20} className="rotate-180 text-primary" />
              </button>
              <h1 className="font-bold text-xs text-primary bg-[#221e28]/85 px-4 py-1.5 rounded-full border border-white/5 tracking-wider">سلسلة AZORA MOON 🌙</h1>
              <div className="w-9 h-9" />
            </header>

            {/* Banner details cover backdrop panel */}
            <section className="relative w-full h-[320px] md:h-[400px] overflow-hidden">
              <img 
                src={post.banner || post.featuredImage} 
                alt="banner backdrop" 
                className="w-full h-full object-cover scale-110 blur-xl brightness-[0.25]"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 details-hero-gradient" />
              
              <div className="absolute bottom-0 inset-x-0 p-6 max-w-4xl mx-auto flex gap-5 items-end justify-end flex-row-reverse text-right">
                <img 
                  src={post.featuredImage} 
                  alt="cover poster" 
                  className="w-24 md:w-36 aspect-[2/3] rounded-2xl shadow-2xl border border-white/10 object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="flex-1 pb-2">
                  <span className="bg-primary/20 border border-primary/40 text-primary px-3 py-0.5 rounded-full text-[9px] font-bold font-mono">
                    {post.seriesStatus || 'ONGOING'}
                  </span>
                  <h2 className="font-bold text-base md:text-2xl text-white leading-tight mt-2 mb-2 font-headline-lg">{post.postTitle}</h2>
                  <div className="flex flex-wrap gap-1 items-center justify-end">
                    {genresList.map((c: any, i: number) => (
                      <span key={i} className="bg-[#221e28] border border-white/5 text-[#d0bcff] px-2.5 py-0.5 rounded-full text-[9px] font-semibold">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Main content body grid layout details */}
            <main className="max-w-4xl mx-auto px-4 py-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Left Column info panel */}
              <div className="md:col-span-1 space-y-6">
                
                {/* 1. Description Synopsis */}
                <div className="bg-[#1c1824] border border-white/5 p-4 rounded-2xl space-y-3 text-right">
                  <h3 className="font-bold text-xs text-white pb-2 border-b border-white/5 flex items-center gap-1.5 justify-end">
                    <span>قصة ووصف السلسلة</span>
                    <Sparkles size={14} className="text-primary animate-pulse" />
                  </h3>
                  <p className="text-xs text-outline leading-relaxed font-body-sm whitespace-pre-line">
                    {post.postContent ? stripHtml(post.postContent) : 'لا يوجد وصف متاح لهذا العمل حالياً.'}
                  </p>
                </div>

                {/* 2. Advanced Statistics Box */}
                <div className="bg-[#1c1824] border border-white/5 p-4 rounded-2xl space-y-4 text-right">
                  <h3 className="font-bold text-xs text-white pb-2 border-b border-white/5 flex items-center gap-1.5 justify-end">
                    <span>مواصفات وإحصائيات العمل</span>
                    <Sparkles size={14} className="text-primary" />
                  </h3>

                  <div className="grid grid-cols-2 gap-3 text-center">
                    <div className="bg-[#221e28] p-3 rounded-xl border border-white/5">
                      <span className="text-[10px] text-outline block mb-1">المشاهدات</span>
                      <span className="text-xs font-bold text-amber-400 font-mono">👁️ {getStableViews(post).toLocaleString()}</span>
                    </div>
                    <div className="bg-[#221e28] p-3 rounded-xl border border-white/5">
                      <span className="text-[10px] text-outline block mb-1">التقييمات</span>
                      <span className="text-xs font-bold text-emerald-400 font-mono">⭐ {post.averageRating || '4.8'} ({post._count?.ratings || 0})</span>
                    </div>
                    <div className="bg-[#221e28] p-3 rounded-xl border border-white/5">
                      <span className="text-[10px] text-outline block mb-1">المفضلة</span>
                      <span className="text-xs font-bold text-rose-400 font-mono">❤️ {post._count?.bookmarks || 0}</span>
                    </div>
                    <div className="bg-[#221e28] p-3 rounded-xl border border-white/5">
                      <span className="text-[10px] text-outline block mb-1">إجمالي الفصول</span>
                      <span className="text-xs font-bold text-primary font-mono">📚 {post.totalChapterCount || post._count?.chapters || chapters.length}</span>
                    </div>
                  </div>

                  {/* First and Last chapter indicators */}
                  <div className="space-y-2 pt-2 border-t border-white/5 text-xs text-right">
                    {post.firstChapter && (
                      <div className="flex justify-between items-center text-[11px] bg-[#221e28]/50 p-2 rounded-lg">
                        <span className="text-[#ce9cff] font-bold">{post.firstChapter.chapterName || `الفصل ${post.firstChapter.number || 1}`}</span>
                        <span className="text-outline">أول فصل صدر:</span>
                      </div>
                    )}
                    {post.lastChapter && (
                      <div className="flex justify-between items-center text-[11px] bg-[#221e28]/50 p-2 rounded-lg">
                        <span className="text-[#ce9cff] font-bold">{post.lastChapter.chapterName || `الفصل ${post.lastChapter.number || 'الأخير'}`}</span>
                        <span className="text-outline">آخر فصل صدر:</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* INTERACTIVE ACTION CENTER FOR FAVORITE HEART & STATUS SELECT CHOICE WITH DIRECT LIBRARY REDIRECTION */}
                <div className="bg-[#1c1824] border border-white/5 p-4 rounded-2xl space-y-4 text-right">
                  <h3 className="font-bold text-xs text-white pb-2 border-b border-white/5 flex items-center gap-1.5 justify-end">
                    <span>تفاعل وإدارة القراءة ⚡</span>
                    <Heart size={14} className="text-red-500 fill-red-500 animate-pulse" />
                  </h3>

                  {/* Red Heart Toggle Button */}
                  {(() => {
                    const mKey = post.id || post.slug;
                    const isFav = favorites.has(mKey);
                    return (
                      <button
                        onClick={() => {
                          toggleFavorite(mKey, post);
                        }}
                        className={`w-full py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border transition-all active-press cursor-pointer relative z-10 ${
                          isFav 
                            ? 'bg-red-500/10 border-red-500/30 text-red-500 shadow-md shadow-red-500/5'
                            : 'bg-[#221e28] border-white/5 text-outline-variant hover:text-white hover:bg-white/5'
                        }`}
                      >
                        <Heart size={16} className={isFav ? 'fill-red-500 text-red-500 animate-bounce-slow' : 'text-outline-variant'} />
                        {isFav ? 'مضاف للمفضلة ❤️' : 'أضف لعناوينك المفضلة 🤍'}
                      </button>
                    );
                  })()}

                  {/* Status Selection Choice with Auto Library Redirection */}
                  <div className="space-y-2">
                    <span className="text-[10px] text-outline block">حالتك الحالية لقراءة هذا العمل:</span>
                    <div className="grid grid-cols-1 gap-2 text-xs font-bold">
                      {[
                        { key: 'reading', label: 'أقرأها حالياً 📖', color: 'bg-primary/10 border-primary/20 text-primary' },
                        { key: 'want', label: 'أرغب في قراءتها 📌', color: 'bg-purple-500/15 border-purple-500/20 text-[#ce9cff]' },
                        { key: 'read', label: 'تمت قراءتها ✓', color: 'bg-emerald-500/15 border-emerald-500/20 text-emerald-400' }
                      ].map((item) => {
                        const mKey = post.id || post.slug;
                        const isActive = mangaStatuses[mKey] === item.key;
                        
                        return (
                          <button
                            key={item.key}
                            onClick={() => {
                              if (isActive) {
                                // Remove status when clicking again
                                setMangaStatuses(prev => {
                                  const next = { ...prev };
                                  delete next[mKey];
                                  localStorage.setItem('manga_statuses', JSON.stringify(next));
                                  return next;
                                });
                              } else {
                                // Set/update status
                                setMangaStatuses(prev => {
                                  const next = { ...prev, [mKey]: item.key as any };
                                  localStorage.setItem('manga_statuses', JSON.stringify(next));
                                  return next;
                                });

                                // Ensure metadata is saved so it registers successfully in favorites list
                                setFavoritesMetadata(prev => {
                                  const next = {
                                    ...prev,
                                    [mKey]: {
                                      id: post.id || post.slug,
                                      slug: post.slug,
                                      postTitle: post.postTitle || post.title,
                                      featuredImage: post.featuredImage || post.cover,
                                      genres: post.genres || '',
                                      seriesStatus: post.seriesStatus || 'ONGOING'
                                    }
                                  };
                                  localStorage.setItem('favorites_metadata', JSON.stringify(next));
                                  return next;
                                });

                                // Add to favorites set if not already present
                                if (!favorites.has(mKey)) {
                                  setFavorites(prev => {
                                    const next = new Set(prev);
                                    next.add(mKey);
                                    localStorage.setItem('favorite_manga', JSON.stringify(Array.from(next)));
                                    return next;
                                  });
                                }
                              }
                            }}
                            className={`w-full py-2.5 px-3 rounded-xl border text-right transition-all active-press flex justify-between items-center cursor-pointer relative z-10 ${
                              isActive 
                                ? `${item.color} shadow-md` 
                                : 'bg-[#221e28] border-white/5 text-outline hover:bg-white/5'
                            }`}
                          >
                            <span>{item.label}</span>
                            {isActive && <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Real-time Reactions Summary widget container */}
                <div className="bg-[#1c1824] border border-white/5 p-4 rounded-2xl space-y-4">
                  <h4 className="font-bold text-xs text-white flex items-center gap-1.5 justify-end">
                    <span>تفاعلات القراء الفورية</span>
                    <Flame size={14} className="text-[#ffdcc6]" />
                  </h4>
                  {loadingComments ? (
                    <div className="text-center py-4 text-xs text-outline">جاري حساب الإحصائيات...</div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-red-500/10 border border-red-500/20 p-2.5 rounded-xl text-center active-press">
                        <span className="text-lg block mb-0.5">❤️</span>
                        <span className="text-[10px] text-white font-bold font-mono">{getReactionValue('love')}</span>
                      </div>
                      <div className="bg-primary/10 border border-primary/20 p-2.5 rounded-xl text-center active-press">
                        <span className="text-lg block mb-0.5 font-bold">👍</span>
                        <span className="text-[10px] text-white font-bold font-mono">{getReactionValue('like')}</span>
                      </div>
                      <div className="bg-yellow-500/10 border border-yellow-500/20 p-2.5 rounded-xl text-center active-press">
                        <span className="text-lg block mb-0.5">😂</span>
                        <span className="text-[10px] text-white font-bold font-mono">{getReactionValue('laugh')}</span>
                      </div>
                      <div className="bg-purple-500/10 border border-purple-500/20 p-2.5 rounded-xl text-center active-press">
                        <span className="text-lg block mb-0.5">😮</span>
                        <span className="text-[10px] text-white font-bold font-mono">{getReactionValue('wow')}</span>
                      </div>
                      <div className="bg-blue-500/10 border border-blue-500/20 p-2.5 rounded-xl text-center active-press">
                        <span className="text-lg block mb-0.5">😢</span>
                        <span className="text-[10px] text-white font-bold font-mono">{getReactionValue('sad')}</span>
                      </div>
                      <div className="bg-orange-500/10 border border-orange-500/20 p-2.5 rounded-xl text-center active-press">
                        <span className="text-lg block mb-0.5">😡</span>
                        <span className="text-[10px] text-white font-bold font-mono">{getReactionValue('angry')}</span>
                      </div>
                    </div>
                  )}
                </div>

              </div>

              {/* Right/Main Column chapters & reviews panel list */}
              <div className="md:col-span-2 space-y-6">
                
                {/* Chapters list Container */}
                <div className="bg-[#1c1824] border border-white/5 p-4 rounded-2xl space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-white/5">
                    <span className="text-[10px] text-outline font-semibold font-mono">تحميل حركي كامل</span>
                    <h3 className="font-bold text-xs text-white flex items-center gap-1.5">
                      <span>فصول العمل المتوفرة</span>
                      <span className="text-primary text-[10px] bg-primary/10 px-2 py-0.5 rounded-full font-mono">{chapters.length} فصلاً</span>
                    </h3>
                  </div>

                  <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                    {loadingChapters ? (
                      <div className="text-center py-12 space-y-3 bg-[#221e28]/40 border border-white/5 rounded-2xl">
                      <RefreshCw className="animate-spin text-primary mx-auto" size={24} />
                        <p className="text-xs text-outline block">جاري تحميل وثائق كافة فصول المانجا ديناميكياً...</p>
                      </div>
                    ) : chapters.length > 0 ? (
                      (() => {
                        return chapters.map((chapter: any, idx: number) => {
                          const chapterNumber = chapter.number !== undefined ? Number(chapter.number) : Number(chapter.chapterName?.replace(/[^0-9.]/g, '') || (chapters.length - idx));
                          const isLocked = chapter.isLocked === true;
                          const isPurchased = chapter.chapterPurchased === true;
                          const isAccessible = chapter.isAccessible !== false;
                          const isReadEnabled = isAccessible && (isPurchased || !isLocked || unlockedChapters.has(chapter.id || `chapter-${post.slug}-${chapterNumber}`));

                          return (
                            <div 
                              key={`${chapter.id || chapter.slug || 'chap'}-${idx}`}
                              onClick={() => {
                                if (!isAccessible) {
                                  alert('⚠️ عذراً، هذا الفصل غير متاح للقراءة حالياً بناءً على سياسة المطور أو حقوق الناشر.');
                                  return;
                                }

                                // Clear prior scroll layouts
                                setAzoraPages([]);
                                setLoadedChapters([]);
                                setReaderCurrentPage(1);
                                setReaderTotalPages(1);

                                if (!isReadEnabled) {
                                  const cost = 30;
                                  if (userCoins >= cost) {
                                    if (confirm(`هذا الفصل مغلق للزوار المميزين. هل تود استهلاك ${cost} من عملاتك المجانية لفتحه وقراءته؟`)) {
                                      setUserCoins(prev => prev - cost);
                                      setUnlockedChapters(prev => {
                                        const s = new Set(prev);
                                        s.add(chapter.id || `chapter-${post.slug}-${chapterNumber}`);
                                        return s;
                                      });
                                      setSelectedAzoraChapter({
                                        seriesSlug: post.slug,
                                        chapterSlug: chapter.slug,
                                        chapterNumber: chapterNumber,
                                        title: chapter.chapterName || `الفصل ${chapterNumber}`,
                                        isLocked: isLocked,
                                        id: chapter.id
                                      });
                                    }
                                  } else {
                                    alert('⚠️ هذا الفصل مغلق ومحمي بطلب الاشتراك! ليس لديك ما يكفي من العملات لفك القفل مجاناً. قم بشحن رصيدك من صفحة الإعدادات.');
                                  }
                                } else {
                                  setSelectedAzoraChapter({
                                    seriesSlug: post.slug,
                                    chapterSlug: chapter.slug,
                                    chapterNumber: chapterNumber,
                                    title: chapter.chapterName || `الفصل ${chapterNumber}`,
                                    isLocked: isLocked,
                                    id: chapter.id
                                  });
                                }
                              }}
                              className={`border rounded-xl p-3 flex justify-between items-center transition-all ${
                                !isAccessible
                                  ? 'bg-[#15121b] border-red-500/10 opacity-50 cursor-not-allowed'
                                  : isReadEnabled 
                                    ? 'bg-[#221e28] border-white/5 hover:border-primary/40 cursor-pointer active-press' 
                                    : 'bg-[#1b1720] border-white/5 opacity-70 cursor-not-allowed'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                {/* CHAPTER DOWNLOAD MANAGER ACTION BUTTON */}
                                {isAccessible && (() => {
                                  const cId = chapter.id || `chapter-${post.slug}-${chapterNumber}`;
                                  const progress = downloadProgress[cId];
                                  const isDownloaded = downloadedChapters.some((item: any) => item.id === cId);

                                  return (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation(); // Stop navigation click propagation!
                                        if (isDownloaded) {
                                          if (confirm('📥 هذا الفصل محمل مسبقاً. هل ترغب في حذفه نهائياً من التحميلات لتحرير حيز التخزين؟')) {
                                            setDownloadedChapters(prev => {
                                              const next = prev.filter(item => item.id !== cId);
                                              localStorage.setItem('downloaded_chapters', JSON.stringify(next));
                                              return next;
                                            });
                                            setDownloadProgress(prev => {
                                              const next = { ...prev };
                                              delete next[cId];
                                              return next;
                                            });
                                          }
                                          return;
                                        }
                                        downloadChapter(post, chapter);
                                      }}
                                      className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                                        isDownloaded 
                                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                                          : progress !== undefined 
                                            ? 'bg-primary/20 border-primary/40 text-primary animate-pulse'
                                            : 'bg-white/5 border-white/5 text-outline hover:bg-white/10 hover:text-white font-bold'
                                      }`}
                                      title={isDownloaded ? "محمل" : "تحميل الفصل للقراءة دون إنترنت"}
                                    >
                                      {isDownloaded ? (
                                        <CheckCircle2 size={14} className="text-emerald-400" />
                                      ) : progress !== undefined ? (
                                        <span className="text-[10px] font-extrabold font-mono">{progress}%</span>
                                      ) : (
                                        <Download size={13} />
                                      )}
                                    </button>
                                  );
                                })()}

                                {isPurchased && (
                                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-green-500/10 text-green-400 border border-green-500/20 font-bold flex items-center gap-1">
                                    <span>✓ تم شراؤه</span>
                                  </span>
                                )}
                                {!isAccessible ? (
                                  <span className="bg-red-500/10 border border-red-500/20 text-red-500 px-2 py-0.5 rounded-md text-[10px] font-bold">
                                    <span>🚫 غير متاح</span>
                                  </span>
                                ) : isLocked ? (
                                  <span className="bg-amber-500/10 border border-amber-500/20 text-amber-500 px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1">
                                    <span>مغلق 🔒</span>
                                  </span>
                                ) : (
                                  !isPurchased && (
                                    <span className="text-primary text-[10px] px-2 py-0.5 rounded-md bg-primary/10 font-bold">✓ متاح للقراءة</span>
                                  )
                                )}
                                <span className="text-[10px] text-outline font-medium font-mono">
                                  {chapter.releaseDate || 'مؤخراً'}
                                </span>
                              </div>

                              <div className="flex flex-col text-right">
                                <span className="text-xs font-bold text-white group-hover:text-primary transition-colors">
                                  {chapter.chapterName || `الفصل ${chapterNumber}`}
                                </span>
                              </div>
                            </div>
                          );
                        });
                      })()
                    ) : (
                      <div className="text-center py-8 text-xs text-outline">لا توجد فصول متوفرة أو معلنة حالياً.</div>
                    )}
                  </div>
                </div>

                {/* Azora Moon Recommendations Box Container */}
                <div className="bg-[#1c1824] border border-white/5 p-4 rounded-2xl space-y-4">
                  <h3 className="font-bold text-xs text-white flex items-center gap-1.5 justify-end">
                    <span>ترشيحات وأعمال مشابهة</span>
                    <Sparkles size={14} className="text-primary animate-pulse" />
                  </h3>

                  {loadingRecommendations ? (
                    <div className="flex flex-col items-center justify-center py-10 space-y-2">
                      <RefreshCw size={20} className="animate-spin text-primary" />
                      <p className="text-[10px] text-outline">جاري سحب التوصيات والترشيحات...</p>
                    </div>
                  ) : azoraRecommendations.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {azoraRecommendations.slice(0, 6).map((item: any) => {
                        const recGenres = Array.isArray(item.genres)
                          ? item.genres.map((g: any) => typeof g === 'object' ? g.name : g).join(' • ')
                          : '';

                        return (
                          <div 
                            key={item.id || item.slug}
                            onClick={() => {
                              setSelectedAzoraPost({
                                id: item.id,
                                slug: item.slug,
                                postTitle: item.postTitle,
                                featuredImage: item.featuredImage,
                                genres: item.genres,
                                averageRating: item.averageRating?.toString() || '4.8',
                                seriesStatus: item.seriesStatus || 'ONGOING',
                                chapters: []
                              });

                              fetch(`/api/azora/search?query=${encodeURIComponent(item.postTitle)}`)
                                .then(r => r.json())
                                .then(d => {
                                  if (d && d.posts && d.posts.length > 0) {
                                    const found = d.posts.find((p: any) => p.slug === item.slug) || d.posts[0];
                                    setSelectedAzoraPost(found);
                                  }
                                })
                                .catch(err => console.error("Error updating recommendation details:", err));
                            }}
                            className="bg-[#221e28] border border-white/5 hover:border-primary/40 rounded-xl p-2.5 transition-all text-right cursor-pointer group hover:bg-white/[0.02]"
                          >
                            <div className="relative aspect-[3/4] rounded-lg overflow-hidden mb-2 border border-white/5 shadow-md">
                              <img 
                                src={item.featuredImage} 
                                alt={item.postTitle}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute top-1.5 left-1.5 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded text-[8px] text-amber-400 font-bold font-mono">
                                ⭐ {item.averageRating || '9.8'}
                              </div>
                              {item.seriesStatus && (
                                <div className="absolute top-1.5 right-1.5 bg-primary/80 backdrop-blur-md px-1.5 py-0.5 rounded text-[8px] text-white font-bold">
                                  {item.seriesStatus === 'ONGOING' ? 'مستمر' : 'مكتمل'}
                                </div>
                              )}
                            </div>
                            <h4 className="font-bold text-[11px] text-white truncate group-hover:text-primary transition-colors">
                              {item.postTitle}
                            </h4>
                            {recGenres && (
                              <p className="text-[9px] text-outline truncate mt-0.5">
                                {recGenres}
                              </p>
                            )}
                            <div className="flex justify-between items-center text-[8px] text-outline-variant mt-1 font-mono">
                              {item._count?.chapters !== undefined ? (
                                <span>{item._count.chapters} فصلاً</span>
                              ) : (
                                <span>-</span>
                              )}
                              {item.seriesType && (
                                <span className="bg-white/5 px-1 py-0.25 rounded text-[8px]">{item.seriesType}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-6 text-xs text-outline">لا تتوفر ترشيحات إضافية لهذا العمل حالياً.</div>
                  )}
                </div>

                {/* Real-time Comments Box Container */}
                <div className="bg-[#1c1824] border border-white/5 p-4 rounded-2xl space-y-4">
                  <h3 className="font-bold text-xs text-white flex items-center gap-1.5 justify-end">
                    <span>مناقشات القراء</span>
                    <Sparkles size={14} className="text-primary" />
                  </h3>

                  {loadingComments ? (
                    <div className="flex flex-col items-center justify-center py-10 space-y-2">
                      <RefreshCw size={20} className="animate-spin text-primary" />
                      <p className="text-[10px] text-outline">تحميل التعليقات النشطة...</p>
                    </div>
                  ) : azoraComments.length > 0 ? (
                    <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                      {azoraComments.map((com: any) => (
                        <div key={com.id} className="bg-[#221e28] border border-white/5 rounded-2xl p-3.5 space-y-2.5">
                          <div className="flex justify-between items-center">
                            <span className="text-[9px] text-outline font-mono">{com.createdAt || 'مؤخراً'}</span>
                            <div className="flex items-center gap-2 flex-row-reverse">
                              <img 
                                className="w-6 h-6 rounded-full object-cover border border-white/10" 
                                src={com.authorAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'} 
                                alt={com.authorName} 
                              />
                              <span className="text-[10px] font-bold text-primary">{com.authorName}</span>
                            </div>
                          </div>
                          
                          <p className="text-right text-xs text-outline leading-relaxed whitespace-pre-line font-body-sm">
                            {stripHtml(com.content)}
                          </p>

                          {/* Dynamic Replies display if included */}
                          {com.replies && com.replies.length > 0 && (
                            <div className="bg-black/25 rounded-xl p-2.5 border-r-2 border-primary space-y-2 mt-2">
                              {com.replies.map((reply: any) => (
                                <div key={reply.id} className="space-y-1">
                                  <div className="flex justify-between items-center">
                                    <span className="text-[8px] text-outline">{reply.createdAt || 'مؤخراً'}</span>
                                    <span className="text-[9px] font-bold text-[#d0bcff]">{reply.authorName}</span>
                                  </div>
                                  <p className="text-right text-[10px] text-outline-variant">{stripHtml(reply.content)}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-10 text-xs text-outline">لا توجد مراجعات أو مناقشات لهذا العمل بعد. كن أول من يكتب!</div>
                  )}
                </div>

              </div>
            </main>
          </div>
        );
      })() : 

      /* DETAILS MANGA MODAL OR SHEET */
      selectedMangaId ? (() => {
        const manga = MANGA_DATABASE.find(m => m.id === selectedMangaId);
        if (!manga) return null;
        
        // Filter chapters belonging to this manga
        const chapters = INITIAL_CHAPTERS.filter(c => c.mangaId === selectedMangaId);
        
        return (
          <div className="relative min-h-screen bg-[#15121b]">
            <header className="absolute top-0 inset-x-0 z-50 h-16 px-4 flex items-center justify-between">
              <button 
                onClick={() => setSelectedMangaId(null)}
                className="w-9 h-9 flex items-center justify-center rounded-full bg-black/60 backdrop-blur-md text-white border border-white/5 active-press shadow-md"
              >
                <ArrowLeft size={20} className="rotate-180" />
              </button>
              <h1 className="font-bold text-base text-primary font-display-lg bg-black/35 px-4 py-1 rounded-full border border-white/5">أجي مانجا</h1>
              <button className="w-9 h-9 flex items-center justify-center rounded-full bg-black/60 backdrop-blur-md text-white border border-white/5 active-press shadow-md">
                <MoreVertical size={20} />
              </button>
            </header>

            {/* Immersive Blurred key art background */}
            <section className="relative w-full h-[360px] md:h-[450px] overflow-hidden">
              <img 
                src={manga.banner} 
                alt="banner backdrop" 
                className="w-full h-full object-cover scale-110 blur-xl brightness-[0.3]"
              />
              <div className="absolute inset-0 details-hero-gradient" />
              
              <div className="absolute bottom-0 inset-x-0 p-6 max-w-4xl mx-auto flex gap-5 items-end">
                <img 
                  src={manga.cover} 
                  alt="cover poster" 
                  className="w-28 md:w-40 aspect-[2/3] rounded-2xl shadow-2xl border border-white/10 object-cover transform rotate-1"
                />
                <div className="flex-1 pb-2">
                  <h2 className="font-bold text-lg md:text-2xl text-on-surface leading-tight mb-2 tracking-wide font-headline-lg">{manga.title}</h2>
                  <div className="flex flex-wrap gap-1.5">
                    {manga.categories.map((c, i) => (
                      <span key={i} className="bg-primary/25 border border-primary/20 text-primary px-3 py-0.5 rounded-full text-[10px] font-semibold">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Stats, Actions, Synopsis, and Interactive Lists */}
            <main className="px-6 max-w-4xl mx-auto -mt-3 relative z-10 space-y-6 pb-32">
              <div className="glass-panel rounded-3xl p-5 flex flex-col gap-6">
                
                {/* Stats Row */}
                <div className="grid grid-cols-3 divide-x divide-x-reverse divide-white/10 text-center">
                  <div className="flex flex-col">
                    <span className="text-[#ffb784] font-bold text-sm flex items-center justify-center gap-1.5">
                      <Star size={14} fill="#ffb784" />
                      {manga.rating}
                    </span>
                    <span className="text-[10px] text-outline mt-0.5">التقييم</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-primary font-bold text-sm">{manga.status}</span>
                    <span className="text-[10px] text-outline mt-0.5">الحالة</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[#adc6ff] font-bold text-sm font-mono">{manga.chaptersCount}</span>
                    <span className="text-[10px] text-outline mt-0.5">الفصول</span>
                  </div>
                </div>

                {/* Primary Interaction Board */}
                <div className="flex gap-2.5">
                  <button 
                    onClick={() => {
                      // Navigate directly to reading the first chapter
                      if (chapters.length > 0) {
                        const targetChapter = chapters[chapters.length - 1]; // Oldest first
                        setSelectedChapterId(targetChapter.id);
                        setSelectedMangaId(null);
                      } else {
                        alert("لا توجد فصول متوفرة لهذه المانجا بعد.");
                      }
                    }}
                    className="flex-1 bg-primary text-on-primary py-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 active-press"
                  >
                    <BookOpen size={16} />
                    ابدأ القراءة الآن
                  </button>
                  <button 
                    onClick={() => toggleFavorite(manga.id)}
                    className={`p-3.5 rounded-xl border flex items-center justify-center transition-all duration-300 active-press ${
                      favorites.has(manga.id) 
                        ? 'bg-red-500/20 text-red-400 border-red-500/40' 
                        : 'border-[#958da1]/20 text-[#e8dfee] glass-panel'
                    }`}
                  >
                    <Heart size={18} fill={favorites.has(manga.id) ? "currentColor" : "none"} />
                  </button>
                  <button 
                    onClick={() => alert("⬇️ تم بدء التحميل في الخلفية. ستجده متاحاً للرؤية أوف لاين!")}
                    className="p-3.5 rounded-xl border border-white/5 text-outline glass-panel flex items-center justify-center active-press"
                  >
                    <Download size={18} />
                  </button>
                </div>

                {/* Synopsis Board with dynamic fold */}
                <div className="space-y-2">
                  <h3 className="font-bold text-sm text-white flex items-center gap-1.5">
                    <BookOpen size={16} className="text-primary" />
                    القصة والسيناريو
                  </h3>
                  <p className="text-xs text-outline leading-relaxed text-right md:text-justify max-w-3xl">
                    {manga.synopsis}
                  </p>
                </div>
              </div>

              {/* Chapters list section */}
              <section className="space-y-3">
                <div className="flex justify-between items-center px-1">
                  <h3 className="font-bold text-sm text-white flex items-center gap-1.5">
                    <Flame size={16} className="text-primary" />
                    قائمة الفصول المتاحة
                  </h3>
                  <span className="text-[10px] text-outline font-medium">محدث منذ ساعتين</span>
                </div>

                <div className="flex flex-col gap-2">
                  {chapters.length > 0 ? chapters.map((c) => {
                    const isLocked = c.isPremiumLocked && !unlockedChapters.has(c.id);
                    return (
                      <div 
                        key={c.id}
                        onClick={() => {
                          if (isLocked) {
                            setShowUnlockModal(c);
                          } else {
                            setSelectedChapterId(c.id);
                            setSelectedMangaId(null);
                          }
                        }}
                        className="glass-panel p-4 rounded-2xl flex items-center justify-between hover:bg-white/[0.04] transition-colors cursor-pointer group active-press"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl bg-[#221e28] border border-white/5 flex items-center justify-center font-bold font-mono text-primary group-hover:text-[#ffdcc6] transition-colors">
                            {c.number}
                          </div>
                          <div className="flex flex-col text-right">
                            <span className="text-xs font-bold text-white group-hover:text-primary transition-colors">{c.title}</span>
                            <span className="text-[9px] text-[#ccc3d8]/60 mt-0.5">{c.timeAgo}</span>
                          </div>
                        </div>

                        {isLocked ? (
                          <div className="flex items-center gap-1 bg-[#ffdcc6]/10 text-[#ffb784] px-3 py-1 rounded-full text-[10px] font-semibold border border-[#ffdcc6]/20">
                            <Lock size={12} />
                            <span>مغلق بريميوم</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 text-outline text-[10px]">
                            <CheckCircle2 size={14} className="text-[#adc6ff]" />
                            <span>جاهز</span>
                          </div>
                        )}
                      </div>
                    );
                  }) : (
                    <div className="text-center p-8 text-xs text-outline bg-white/[0.01] rounded-2xl border border-white/5">
                      لا يوجد فصول معلنة حالياً لهذه المانجا.
                    </div>
                  )}
                </div>
              </section>

              {/* Comments Section */}
              <section className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <h3 className="font-semibold text-sm text-white">التعليقات والمناقشات</h3>
                  <button 
                    disabled={isGeneratingAiComment}
                    onClick={triggerAiReview}
                    className="flex items-center gap-1 px-3 py-1 bg-primary/20 text-primary border border-primary/30 rounded-full text-[10px] font-bold active-press disabled:opacity-50"
                  >
                    <Sparkles size={11} className={isGeneratingAiComment ? 'animate-spin' : ''} />
                    {isGeneratingAiComment ? 'مراجعة AI...' : 'توليد رأي ونقد بالذكاء الاصطناعي 🔮'}
                  </button>
                </div>

                <div className="flex flex-col gap-3">
                  {commentsList.map((comment) => (
                    <div 
                      key={comment.id}
                      className={`flex gap-3 items-start p-4 rounded-2xl border ${
                        comment.isAiResponse 
                          ? 'bg-[#1e1430]/35 border-primary/30' 
                          : 'bg-white/[0.02] border-white/5'
                      }`}
                    >
                      <img 
                        src={comment.authorAvatar} 
                        alt={comment.authorName} 
                        className="w-10 h-10 rounded-full border border-primary/20"
                      />
                      <div className="flex-1 font-body-sm space-y-2 text-right">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-primary block">{comment.authorName}</span>
                          <span className="text-[9px] text-outline font-mono">{comment.timeAgo}</span>
                        </div>
                        <p className="text-xs text-on-surface-variant leading-relaxed font-body-sm">{comment.content}</p>
                        
                        <div className="flex gap-3 justify-end pt-1">
                          <button 
                            onClick={() => {
                              // Simulate custom interaction counts
                              alert("شكراً على تفاعلك مع قارئي المانجا!");
                            }}
                            className="flex items-center gap-1 text-[10px] text-outline hover:text-primary transition-colors"
                          >
                            ❤️ {comment.loves + (comment.likes || 0)}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Submitting custom comments */}
                <div className="sticky bottom-4 glass-panel p-3 rounded-2xl flex items-center gap-2 border border-primary/25 shadow-lg">
                  <input 
                    type="text" 
                    placeholder="اكتب أفكارك أو توقعاتك حول هذا الفصل..."
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') submitComment();
                    }}
                    className="flex-1 bg-transparent border-none text-xs text-white placeholder:text-outline focus:outline-none placeholder:font-body-sm font-body-sm h-10"
                  />
                  <button 
                    onClick={submitComment}
                    disabled={!newCommentText.trim()}
                    className="p-2.5 rounded-full bg-primary text-on-primary hover:opacity-90 disabled:opacity-40 active-press transition-all"
                  >
                    <Send size={14} />
                  </button>
                </div>
              </section>
            </main>
          </div>
        );
      })() : (

      /* MAIN APP WINDOW CONTAINER */
      <div className="pb-24">
        
        {/* Top AppBar */}
        <header className="bg-[#15121b]/80 backdrop-blur-xl sticky top-0 z-40 border-b border-white/10 shadow-lg flex justify-between items-center px-4 h-16 w-full">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowProfileDrawer(true)}
              className="text-primary hover:opacity-80 transition-opacity p-1.5 rounded-full hover:bg-white/5 active-press"
            >
              <Menu size={22} className="text-primary" />
            </button>
            <h1 className="font-semibold text-lg text-primary tracking-tighter flex items-center gap-2">
              <Sparkles size={18} className="text-primary animate-pulse" />
              AjiManga
            </h1>
          </div>

          {/* Centered Source Selector Tab Pill */}
          <div className="flex bg-[#221e28] p-1 rounded-full border border-white/5 shadow-inner">
            <button 
              onClick={() => setAzoraSource('azora')}
              className={`relative px-3 py-1 rounded-full text-[10px] md:text-xs font-bold transition-colors cursor-pointer z-10 ${
                azoraSource === 'azora' ? 'text-on-primary' : 'text-outline hover:text-white'
              }`}
            >
              {azoraSource === 'azora' && (
                <motion.div
                  layoutId="sourceTabActive"
                  className="absolute inset-0 bg-primary rounded-full shadow-md -z-10"
                  transition={{ type: "spring", stiffness: 300, damping: 25 }}
                />
              )}
              أزورا مون 🌙
            </button>
            <button 
              onClick={() => setAzoraSource('local')}
              className={`relative px-3 py-1 rounded-full text-[10px] md:text-xs font-bold transition-colors cursor-pointer z-10 ${
                azoraSource === 'local' ? 'text-on-primary' : 'text-outline hover:text-white'
              }`}
            >
              {azoraSource === 'local' && (
                <motion.div
                  layoutId="sourceTabActive"
                  className="absolute inset-0 bg-primary rounded-full shadow-md -z-10"
                  transition={{ type: "spring", stiffness: 300, damping: 25 }}
                />
              )}
              المحلية 🔮
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => {
                setShowNotificationPopup(!showNotificationPopup);
              }} 
              className="text-primary hover:opacity-80 p-1.5 rounded-full hover:bg-white/5 relative active-press flex items-center gap-1.5 bg-[#221e28]/60 border border-white/5 px-3 py-1.5"
            >
              <Bell size={18} className="text-primary" />
              <span className="text-[10px] font-extrabold text-red-400 font-mono">(3)</span>
            </button>

            {/* Notification Dropdown Panel */}
            <AnimatePresence>
              {showNotificationPopup && (
                <motion.div 
                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.95 }}
                  className="absolute left-4 top-14 bg-[#1c1824] border border-white/10 rounded-2xl p-4 shadow-2xl z-50 w-[320px] text-right text-white space-y-3"
                >
                  <div className="flex justify-between items-center pb-2 border-b border-white/5">
                    <span className="text-[10px] text-outline font-bold bg-[#2a2435] px-2 py-0.5 rounded-full">آخر 3 تحديثات</span>
                    <h4 className="font-bold text-xs text-white flex items-center gap-1">
                      <Bell size={12} className="text-primary animate-pulse" />
                      <span>الإشعارات الفورية</span>
                    </h4>
                  </div>

                  <div className="space-y-2.5 max-h-[300px] overflow-y-auto">
                    {latestPosts.slice(0, 3).length > 0 ? (
                      latestPosts.slice(0, 3).map((item: any) => {
                        const description = item.postContent 
                          ? stripHtml(item.postContent) 
                          : 'مغامرات وفصول جديدة رائعة بانتظارك من فريق الترجمة الفوري لـ أجورامون.';
                        const truncatedDesc = description.length > 70 ? description.slice(0, 70) + '...' : description;

                        return (
                          <div 
                            key={item.id || item.slug}
                            onClick={() => {
                              setSelectedAzoraPost({
                                id: item.id,
                                slug: item.slug,
                                postTitle: item.postTitle,
                                featuredImage: item.featuredImage,
                                genres: item.genres,
                                averageRating: item.averageRating?.toString() || '4.8',
                                seriesStatus: item.seriesStatus || 'ONGOING',
                                chapters: []
                              });
                              setShowNotificationPopup(false);
                            }}
                            className="flex items-center gap-3 p-2 bg-[#251f2f]/60 hover:bg-[#2c2438] rounded-xl transition-all border border-white/5 cursor-pointer group text-right"
                          >
                            <img 
                              src={item.featuredImage} 
                              alt={item.postTitle}
                              className="w-11 h-15 object-cover rounded-lg border border-white/5 flex-shrink-0 group-hover:scale-[1.03] transition-transform"
                              referrerPolicy="no-referrer"
                            />
                            <div className="flex-1 min-w-0 flex flex-col justify-center">
                              <h5 className="font-extrabold text-xs text-on-surface truncate line-clamp-1 group-hover:text-primary transition-colors">
                                {item.postTitle}
                              </h5>
                              <p className="text-[10px] text-outline line-clamp-2 mt-1 leading-snug">
                                {truncatedDesc}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="text-center py-6 text-xs text-outline space-y-2">
                        <RefreshCw size={16} className="animate-spin text-primary mx-auto" />
                        <p>جاري مزامنة الإشعارات الإخباريّة...</p>
                      </div>
                    )}
                  </div>

                  {latestPosts.length > 0 && (
                    <button 
                      onClick={() => {
                        setShowAllNotificationsPage(true);
                        setShowNotificationPopup(false);
                      }}
                      className="w-full bg-primary/10 hover:bg-primary/20 text-primary py-2 rounded-xl text-[11px] font-extrabold transition-colors flex items-center justify-center gap-1 active-press animate-pulse"
                    >
                      <span>عرض جميع الإشعارات والتحديثات</span>
                      <ChevronLeft size={12} />
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <div 
              onClick={() => setShowProfileDrawer(true)}
              className="w-9 h-9 rounded-full bg-primary-container flex items-center justify-center overflow-hidden border border-primary/20 cursor-pointer hover:border-primary active-press"
            >
              <img 
                className="w-full h-full object-cover" 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuD_leDDWosfZagjtQWJyNpmtfQwCK2WcnByCuMnzxyALimZX_gQvDmc_8o0dGEa9cACsKe4C-_ZK12eTKMkx-igW_I7fzfegWnrxwwSQu_so8IhdaNM3biEKjwx2PuSF4MljpVLvAABiyWA_WFq7x591hM7jQiPPevT-TOPIYwUDY_pUwX7qJDZAAQrGdcYLs9c0P5HNDE-aLhU4NHAWQyip9dgmUJBtK_MEP3NyPCIQwQabRINtZrwUrxPZRUCTDFqafjRDOJL1ge4" 
                alt="Profile Avatar" 
              />
            </div>
          </div>
        </header>

        <AnimatePresence mode="wait">
        {/* ----------------------------------------------------
            TAB 1: HOME SCREEN
           ---------------------------------------------------- */}
        {currentTab === 'home' && (
          <motion.div 
            key="home"
            initial={{ opacity: 0, y: 15 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: -15 }} 
            transition={{ type: 'spring', stiffness: 260, damping: 20 }} 
            className="space-y-8"
          >
            
            {/* Dynamic Recommended Hero Banner from Azora API */}
            {(() => {
              const bannerManga = homeRecommendations.length > 0 ? homeRecommendations[currentBannerIdx] : null;

              if (bannerManga) {
                const title = bannerManga.postTitle || bannerManga.title || '';
                const bannerCover = bannerManga.banner || bannerManga.featuredImage || bannerManga.cover || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1024';
                const genresValue = Array.isArray(bannerManga.genres)
                  ? bannerManga.genres.map((g: any) => typeof g === 'object' ? g.name : g).slice(0, 3).join(' • ')
                  : (bannerManga.genres || '').split(',').slice(0, 3).join(' • ');
                const synopsis = bannerManga.postContent ? stripHtml(bannerManga.postContent) : 'توصية ترشيحية من مانهوات أزورا الرائجة والمتاحة للقراءة الفورية.';

                return (
                  <section className="relative w-full aspect-[21/11] md:aspect-[21/8] overflow-hidden group rounded-3xl border border-white/5 shadow-xl bg-[#131119]">
                    <motion.div
                      key={currentBannerIdx}
                      initial={{ opacity: 0, scale: 1.02 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className="absolute inset-0 w-full h-full"
                    >
                      <img 
                        className="w-full h-full object-cover object-[center_20%] transform scale-100 group-hover:scale-[1.02] transition-transform duration-700 brightness-[0.5]" 
                        src={bannerCover} 
                        alt={title} 
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 hero-gradient flex flex-col justify-end p-5 md:p-10 gap-2.5">
                        <div className="flex items-center gap-2">
                          <span className="bg-primary text-on-primary px-2.5 py-0.5 rounded-lg text-[10px] font-bold">ترشيح ذكي دائم التغيير 🌟</span>
                          {genresValue && <span className="text-primary font-bold text-[10px]">{genresValue}</span>}
                        </div>
                        <h2 className="font-bold text-lg md:text-3xl text-on-surface leading-tight font-headline-lg-mobile md:font-display-lg">
                          {title}
                        </h2>
                        <p className="text-on-surface-variant font-body-sm text-[11px] max-w-xl line-clamp-2 md:block hidden leading-relaxed">
                          {synopsis}
                        </p>
                        
                        <div className="flex gap-2.5 mt-2 z-10">
                          <button 
                            onClick={() => {
                              setSelectedAzoraPost(bannerManga);
                              setLoadingChapters(true);
                              // Clear prior scroll layouts
                              setAzoraPages([]);
                              setLoadedChapters([]);
                              setReaderCurrentPage(1);
                              setReaderTotalPages(1);

                              // Load chapters dynamically for this recommendation
                              fetch(`/api/azora/post?postSlug=${encodeURIComponent(bannerManga.slug)}`)
                                .then(r => r.json())
                                .then(data => {
                                  const finalPost = data.post || data;
                                  if (finalPost && finalPost.id) {
                                    setSelectedAzoraPost(finalPost);
                                    const chList = (finalPost.chapters || []).filter((c: any) => c.isAccessible !== false);
                                    if (chList.length > 0) {
                                      // Sort ascending to get chapter 1 (the earliest chapter)
                                      const sortedChaps = [...chList].sort((a: any, b: any) => {
                                        const numA = a.number !== undefined ? Number(a.number) : parseFloat(a.slug?.replace(/[^0-9.]/g, '') || '0');
                                        const numB = b.number !== undefined ? Number(b.number) : parseFloat(b.slug?.replace(/[^0-9.]/g, '') || '0');
                                        return numA - numB;
                                      });
                                      
                                      const firstCh = sortedChaps[0];
                                      const num = firstCh.number !== undefined ? Number(firstCh.number) : parseFloat(firstCh.slug?.replace(/[^0-9.]/g, '') || '1');
                                      
                                      setSelectedAzoraChapter({
                                        seriesSlug: finalPost.slug,
                                        chapterSlug: firstCh.slug,
                                        chapterNumber: num,
                                        title: firstCh.chapterName || `الفصل ${num}`,
                                        isLocked: firstCh.isLocked === true,
                                        id: firstCh.id
                                      });
                                    }
                                  }
                                })
                                .catch(err => console.error("Error fetching recommendation first chapter:", err))
                                .finally(() => setLoadingChapters(false));
                            }}
                            className="bg-primary text-on-primary font-semibold text-xs px-6 py-2.5 rounded-xl active-press flex items-center gap-1.5 transition-shadow hover:shadow-lg hover:shadow-primary/20 cursor-pointer"
                          >
                            <BookOpen size={14} />
                            اقرأ الآن
                          </button>
                          <button 
                            onClick={() => {
                              setSelectedAzoraPost(bannerManga);
                              setLoadingChapters(true);
                              fetch(`/api/azora/post?postSlug=${encodeURIComponent(bannerManga.slug)}`)
                                .then(r => r.json())
                                .then(data => {
                                  const finalPost = data.post || data;
                                  if (finalPost && finalPost.id) {
                                    setSelectedAzoraPost(finalPost);
                                  }
                                })
                                .catch(err => console.error("Error pulling recommendation chapters details:", err))
                                .finally(() => setLoadingChapters(false));
                            }}
                            className="bg-white/10 backdrop-blur-md border border-white/20 text-on-surface font-semibold text-xs px-5 py-2.5 rounded-xl active-press cursor-pointer"
                          >
                            التفاصيل
                          </button>
                        </div>
                      </div>
                    </motion.div>

                    {/* Left/Right Browser controls for the user */}
                    <div className="absolute top-1/2 left-3 -translate-y-1/2 z-10">
                      <button 
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          setCurrentBannerIdx(prev => (prev - 1 + homeRecommendations.length) % homeRecommendations.length); 
                        }} 
                        className="w-10 h-10 flex items-center justify-center rounded-full bg-black/60 text-white border border-white/10 active-press hover:bg-black/80 transition-colors pointer-events-auto cursor-pointer"
                      >
                        <ChevronLeft size={20} />
                      </button>
                    </div>
                    <div className="absolute top-1/2 right-3 -translate-y-1/2 z-10">
                      <button 
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          setCurrentBannerIdx(prev => (prev + 1) % homeRecommendations.length); 
                        }} 
                        className="w-10 h-10 flex items-center justify-center rounded-full bg-black/60 text-white border border-white/10 active-press hover:bg-[#1a1523]/90 transition-colors pointer-events-auto cursor-pointer"
                      >
                        <ChevronLeft size={20} className="rotate-180" />
                      </button>
                    </div>

                    {/* Dot indicators at the bottom */}
                    <div className="absolute bottom-3 inset-x-0 flex justify-center gap-1.5 z-10">
                      {homeRecommendations.map((_, dotIdx) => (
                        <button 
                          key={dotIdx}
                          onClick={(e) => {
                            e.stopPropagation();
                            setCurrentBannerIdx(dotIdx);
                          }}
                          className={`w-2 h-2 rounded-full transition-all duration-300 cursor-pointer ${dotIdx === currentBannerIdx ? 'bg-primary w-4' : 'bg-white/30 hover:bg-white/50'}`}
                        />
                      ))}
                    </div>
                  </section>
                );
              }

              // Fallback
              return (
                <section className="relative w-full aspect-[21/11] md:aspect-[21/8] overflow-hidden group rounded-3xl border border-white/5 shadow-xl">
                  <div className="w-full h-full bg-[#131119] flex items-center justify-center">
                    <RefreshCw className="animate-spin text-primary" size={24} />
                  </div>
                </section>
              );
            })()}

            {/* Section: Recently Read / Continue Reading */}
            <section className="px-4 space-y-4">
              <div className="flex justify-between items-end">
                <h3 className="font-bold text-base text-white flex items-center gap-2">
                  <BookOpen size={18} className="text-primary" />
                  متابعة القراءة
                </h3>
                <button onClick={() => setCurrentTab('library')} className="text-primary text-xs font-semibold hover:underline">عرض الكل</button>
              </div>

              {/* Slider list */}
              <div className="flex overflow-x-auto gap-4 pb-3 hide-scrollbar">
                
                {readingProgress.filter(p => p.mangaId.startsWith('azora-')).map((prog, idx) => {
                  const isAzora = prog.mangaId.startsWith('azora-');
                  const correlated = MANGA_DATABASE.find(m => m.id === prog.mangaId) || {
                    banner: prog.banner || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500',
                    cover: prog.cover || 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=350',
                    title: prog.mangaTitle,
                    id: prog.mangaId
                  };
                  return (
                    <div 
                      key={idx}
                      onClick={() => {
                        if (isAzora) {
                          const seriesSlug = prog.postSlug || prog.mangaId.replace('azora-', '');
                          const parentTitle = prog.mangaTitle;
                          const chapSlug = prog.chapterSlug || `chapter-${prog.chapterNumber}`;
                          const chapId = prog.chapterId || '';

                          // Instantly set temporary post meta to avoid UI blank-outs
                          setSelectedAzoraPost({
                            id: prog.postId || '',
                            slug: seriesSlug,
                            postTitle: parentTitle,
                            featuredImage: prog.cover || correlated.cover,
                            banner: prog.banner || correlated.banner,
                            genres: '',
                            averageRating: '4.8',
                            seriesStatus: 'ONGOING',
                            chapters: []
                          });

                          // Instantly launch reader view at exact saved chapter and startPage
                          setSelectedAzoraChapter({
                            seriesSlug: seriesSlug,
                            chapterSlug: chapSlug,
                            chapterNumber: prog.chapterNumber,
                            title: prog.lastChapterName || `الفصل ${prog.chapterNumber}`,
                            id: chapId,
                            startPage: prog.currentPage || 1 // EXACT SAVED USER POINT!
                          });

                          // Quietly load full meta in background to populate select list etc.
                          fetch(`/api/azora/post?postSlug=${encodeURIComponent(seriesSlug)}`)
                            .then(r => r.json())
                            .then(data => {
                              const finalPost = data.post || data;
                              if (finalPost && finalPost.id) {
                                setSelectedAzoraPost(finalPost);
                              }
                            })
                            .catch(err => console.warn('Silent background metadata fetch failing:', err));
                        } else {
                          // Local mock manga handler
                          const matches = INITIAL_CHAPTERS.filter(c => c.mangaId === prog.mangaId);
                          const exactChapter = matches.find(c => c.number === prog.chapterNumber) || matches[0];
                          if (exactChapter) {
                            setSelectedChapterId(exactChapter.id);
                          } else {
                            setSelectedMangaId(prog.mangaId);
                          }
                        }
                      }}
                      className="flex-shrink-0 w-64 group cursor-pointer bg-white/[0.01] border border-white/5 rounded-2xl p-2 hover:bg-white/[0.04] transition-all"
                    >
                      <div className="relative aspect-video rounded-xl overflow-hidden mb-3 border border-white/5 shadow-md group-hover:scale-[1.01] transition-transform duration-300">
                        <img 
                          className="w-full h-full object-cover" 
                          src={prog.banner || correlated.banner} 
                          alt={prog.mangaTitle} 
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute bottom-0 inset-x-0 h-1 bg-[#37333e]">
                          <div 
                            className="h-full bg-primary" 
                            style={{ width: `${prog.progressPercent}%` }}
                          />
                        </div>
                        <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-lg text-[9px] text-[#ffdcc6]">
                          تمت قراءة {prog.progressPercent}%
                        </div>
                      </div>
                      <h4 className="font-bold text-xs text-on-surface truncate pr-1 text-right">{prog.mangaTitle}</h4>
                      <div className="flex justify-between items-center text-[10px] text-outline px-1 mt-1 font-mono">
                        <span>{prog.lastChapterName || `الفصل ${prog.chapterNumber}`}</span>
                        <span>• {prog.lastUpdated}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {azoraSource === 'azora' ? (
              <div className="space-y-8 pb-12">
                {/* 1. 🔥 الرائج */}
                <section className="px-4 space-y-4">
                  <div className="flex items-center gap-2 justify-start">
                    <Flame size={20} className="text-[#ffd0b4] animate-pulse" />
                    <h3 className="font-extrabold text-[#ffd9c6] text-base">🔥 الرائج</h3>
                  </div>

                  {loadingTrending ? (
                    <div className="flex gap-4 overflow-x-auto pb-3 hide-scrollbar">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <CardSkeleton key={i} />
                      ))}
                    </div>
                  ) : trendingError ? (
                    <div className="text-center py-8 text-xs text-red-400 bg-[#221e28]/40 border border-white/5 rounded-2xl">
                      ⚠️ {trendingError}
                    </div>
                  ) : trendingPosts.length > 0 ? (
                    <div className="flex overflow-x-auto gap-4 pb-3 hide-scrollbar" style={{ dir: 'rtl' }}>
                      {trendingPosts.map((post: any) => {
                        const genresStr = Array.isArray(post.genres)
                          ? post.genres.map((g: any) => typeof g === 'object' ? g.name : g).join(' • ')
                          : '';
                        const latestChapterLabel = post.chapters && post.chapters.length > 0
                          ? post.chapters[0].chapterName
                          : post.latestChapter ? post.latestChapter.chapterName : `الفصل ${post.chaptersCount || 'الأخير'}`;

                        return (
                          <div 
                            key={post.id || post.slug}
                            onClick={() => {
                              setSelectedAzoraPost({
                                id: post.id,
                                slug: post.slug,
                                postTitle: post.postTitle,
                                featuredImage: post.featuredImage,
                                genres: post.genres,
                                averageRating: post.averageRating?.toString() || '4.8',
                                seriesStatus: post.seriesStatus || 'ONGOING',
                                chapters: []
                              });
                              fetch(`/api/azora/search?query=${encodeURIComponent(post.postTitle)}`)
                                .then(r => r.json())
                                .then(d => {
                                  if (d && d.posts && d.posts.length > 0) {
                                    const found = d.posts.find((p: any) => p.slug === post.slug) || d.posts[0];
                                    setSelectedAzoraPost(found);
                                  }
                                });
                            }}
                            className="flex-shrink-0 w-36 group cursor-pointer text-right transition-all transform hover:scale-[1.01]"
                          >
                            <div className="relative aspect-[2/3] rounded-2xl overflow-hidden mb-2 border border-white/5 shadow-md group-hover:scale-[1.03] transition-all duration-300">
                              <img 
                                className="w-full h-full object-cover" 
                                src={post.featuredImage} 
                                alt={post.postTitle} 
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded-lg text-[9px] text-[#ffb784] font-bold font-mono">
                                ⭐ {post.averageRating || '4.8'}
                              </div>
                              {post.seriesStatus && (
                                <div className="absolute top-2 right-2 bg-[#ce9cff] text-black px-1.5 py-0.5 rounded-lg text-[8px] font-extrabold font-mono">
                                  {post.seriesStatus === 'ONGOING' ? 'مستمر' : 'مكتمل'}
                                </div>
                              )}
                            </div>
                            <h4 className="font-extrabold text-xs text-white truncate px-1 group-hover:text-primary transition-colors text-right">
                              {post.postTitle}
                            </h4>
                            {genresStr && (
                              <span className="text-[10px] text-outline px-1 mt-0.5 text-right block truncate leading-none">
                                {genresStr}
                              </span>
                            )}
                            <span className="text-[10px] text-primary/80 px-1 font-mono text-right block font-semibold mt-1">
                              {latestChapterLabel || 'متاح لقراءة'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-xs text-outline">لا توجد أعمال رائجة حالياً.</div>
                  )}
                </section>

                {/* 2. 🆕 آخر الإضافات */}
                <section className="px-4 space-y-4">
                  <div className="flex justify-between items-center text-right">
                    <button 
                      onClick={() => {
                        setLatestMorePage(1);
                        setShowLatestMorePage(true);
                      }}
                      className="text-xs text-primary font-bold hover:underline cursor-pointer flex items-center gap-1 active-press"
                    >
                      <span>عرض المزيد</span>
                      <ChevronLeft size={14} />
                    </button>
                    <div className="flex items-center gap-2">
                      <Sparkles size={20} className="text-[#ce9cff] animate-pulse" />
                      <h3 className="font-extrabold text-[#e4caff] text-base">🆕 آخر الإضافات</h3>
                    </div>
                  </div>

                  {loadingLatest ? (
                    <div className="flex gap-4 overflow-x-auto pb-3 hide-scrollbar">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <CardSkeleton key={i} />
                      ))}
                    </div>
                  ) : latestError ? (
                    <div className="text-center py-8 text-xs text-red-400 bg-[#221e28]/40 border border-white/5 rounded-2xl">
                      ⚠️ {latestError}
                    </div>
                  ) : latestPosts.length > 0 ? (
                    <div className="flex overflow-x-auto gap-4 pb-3 hide-scrollbar" style={{ dir: 'rtl' }}>
                      {latestPosts.map((post: any) => {
                        const genresStr = Array.isArray(post.genres)
                          ? post.genres.map((g: any) => typeof g === 'object' ? g.name : g).join(' • ')
                          : '';
                        const latestChapterLabel = post.chapters && post.chapters.length > 0
                          ? post.chapters[0].chapterName
                          : post.latestChapter ? post.latestChapter.chapterName : `الفصل ${post.chaptersCount || 'الأخير'}`;

                        return (
                          <div 
                            key={post.id || post.slug}
                            onClick={() => {
                              setSelectedAzoraPost({
                                id: post.id,
                                slug: post.slug,
                                postTitle: post.postTitle,
                                featuredImage: post.featuredImage,
                                genres: post.genres,
                                averageRating: post.averageRating?.toString() || '4.8',
                                seriesStatus: post.seriesStatus || 'ONGOING',
                                chapters: []
                              });
                              fetch(`/api/azora/search?query=${encodeURIComponent(post.postTitle)}`)
                                .then(r => r.json())
                                .then(d => {
                                  if (d && d.posts && d.posts.length > 0) {
                                    const found = d.posts.find((p: any) => p.slug === post.slug) || d.posts[0];
                                    setSelectedAzoraPost(found);
                                  }
                                });
                            }}
                            className="flex-shrink-0 w-36 group cursor-pointer text-right transition-all transform hover:scale-[1.01]"
                          >
                            <div className="relative aspect-[2/3] rounded-2xl overflow-hidden mb-2 border border-white/5 shadow-md group-hover:scale-[1.03] transition-all duration-300">
                              <img 
                                className="w-full h-full object-cover" 
                                src={post.featuredImage} 
                                alt={post.postTitle} 
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded-lg text-[9px] text-[#ffb784] font-bold font-mono">
                                ⭐ {post.averageRating || '4.8'}
                              </div>
                              {post.seriesStatus && (
                                <div className="absolute top-2 right-2 bg-primary text-black px-1.5 py-0.5 rounded-lg text-[8px] font-extrabold font-mono">
                                  {post.seriesStatus === 'ONGOING' ? 'مستمر' : 'مكتمل'}
                                </div>
                              )}
                            </div>
                            <h4 className="font-extrabold text-xs text-white truncate px-1 group-hover:text-primary transition-colors text-right">
                              {post.postTitle}
                            </h4>
                            {genresStr && (
                              <span className="text-[10px] text-outline px-1 mt-0.5 text-right block truncate leading-none">
                                {genresStr}
                              </span>
                            )}
                            <span className="text-[10px] text-[#ce9cff] px-1 font-mono text-right block font-semibold mt-1">
                              {latestChapterLabel || 'متاح لقراءة'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-xs text-outline">لا توجد أعمال مضافة حديثاً.</div>
                  )}
                </section>

                {/* 2.5. 👁️ الأكثر مشاهدة */}
                <section className="px-4 space-y-4">
                  <div className="flex justify-between items-center text-right">
                    <button 
                      onClick={() => {
                        setMostViewedMorePage(1);
                        setShowMostViewedMorePage(true);
                      }}
                      className="text-xs text-primary font-bold hover:underline cursor-pointer flex items-center gap-1 active-press"
                    >
                      <span>عرض المزيد</span>
                      <ChevronLeft size={14} />
                    </button>
                    <div className="flex items-center gap-2">
                      <Flame size={20} className="text-amber-500 animate-pulse" />
                      <h3 className="font-extrabold text-[#ffd2bf] text-base">👁️ الأكثر مشاهدة</h3>
                    </div>
                  </div>

                  {loadingMostViewed ? (
                    <div className="flex gap-4 overflow-x-auto pb-3 hide-scrollbar">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <CardSkeleton key={i} />
                      ))}
                    </div>
                  ) : mostViewedError ? (
                    <div className="text-center py-8 text-xs text-red-400 bg-[#221e28]/40 border border-white/5 rounded-2xl">
                      ⚠️ {mostViewedError}
                    </div>
                  ) : mostViewedPosts.length > 0 ? (
                    <div className="flex overflow-x-auto gap-4 pb-3 hide-scrollbar" style={{ dir: 'rtl' }}>
                      {mostViewedPosts.map((post: any) => {
                        const genresStr = Array.isArray(post.genres)
                          ? post.genres.map((g: any) => typeof g === 'object' ? g.name : g).join(' • ')
                          : '';

                        return (
                          <div 
                            key={post.id || post.slug}
                            onClick={() => {
                              setSelectedAzoraPost({
                                id: post.id,
                                slug: post.slug,
                                postTitle: post.postTitle,
                                featuredImage: post.featuredImage,
                                genres: post.genres,
                                averageRating: post.averageRating?.toString() || '4.8',
                                seriesStatus: post.seriesStatus || 'ONGOING',
                                chapters: []
                              });
                              fetch(`/api/azora/search?query=${encodeURIComponent(post.postTitle)}`)
                                .then(r => r.json())
                                .then(d => {
                                  if (d && d.posts && d.posts.length > 0) {
                                    const found = d.posts.find((p: any) => p.slug === post.slug) || d.posts[0];
                                    setSelectedAzoraPost(found);
                                  }
                                });
                            }}
                            className="flex-shrink-0 w-36 group cursor-pointer text-right transition-all transform hover:scale-[1.01]"
                          >
                            <div className="relative aspect-[2/3] rounded-2xl overflow-hidden mb-2 border border-white/5 shadow-md group-hover:scale-[1.03] transition-all duration-300">
                              <img 
                                className="w-full h-full object-cover" 
                                src={post.featuredImage} 
                                referrerPolicy="no-referrer"
                                alt={post.postTitle} 
                              />
                              <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded-lg text-[9px] text-[#ffb784] font-bold font-mono">
                                ⭐ {post.averageRating || '4.8'}
                              </div>
                              {post.seriesStatus && (
                                <div className="absolute top-2 right-2 bg-primary text-black px-1.5 py-0.5 rounded-lg text-[8px] font-extrabold font-mono">
                                  {post.seriesStatus === 'ONGOING' ? 'مستمر' : 'مكتمل'}
                                </div>
                              )}
                            </div>
                            <h4 className="font-extrabold text-xs text-white truncate px-1 group-hover:text-primary transition-colors text-right">
                              {post.postTitle}
                            </h4>
                            {genresStr && (
                              <span className="text-[10px] text-outline px-1 mt-0.5 text-right block truncate leading-none">
                                {genresStr}
                              </span>
                            )}
                            <span className="text-[10px] text-amber-400 px-1 font-mono text-right block font-semibold mt-1 flex items-center justify-end gap-1">
                              <span>مشاهدة</span>
                              <span>{getStableViews(post).toLocaleString()}</span>
                              <Eye size={10} className="inline" />
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-xs text-outline">لا توجد أعمال لعرضها.</div>
                  )}
                </section>

                {/* 3. ⭐ موصى بها */}
                <section className="px-4 space-y-4">
                  <div className="flex justify-between items-center text-right">
                    <button 
                      onClick={() => {
                        fetchAzoraHomeData();
                      }}
                      className="text-xs text-primary font-bold hover:underline cursor-pointer flex items-center gap-1 active-press"
                    >
                      <RefreshCw size={12} className={loadingRecommended ? 'animate-spin' : ''} />
                      تحديث التوصيات
                    </button>
                    <div className="flex items-center gap-2">
                      <Star size={20} className="text-[#ffe376] animate-pulse" />
                      <h3 className="font-extrabold text-[#fff0b9] text-base">⭐ موصى بها</h3>
                    </div>
                  </div>

                  {loadingRecommended ? (
                    <div className="flex gap-4 overflow-x-auto pb-3 hide-scrollbar">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <CardSkeleton key={i} />
                      ))}
                    </div>
                  ) : recommendedError ? (
                    <div className="text-center py-8 text-xs text-red-400 bg-[#221e28]/40 border border-white/5 rounded-2xl">
                      ⚠️ {recommendedError}
                    </div>
                  ) : recommendedPosts.length > 0 ? (
                    <div className="flex overflow-x-auto gap-4 pb-3 hide-scrollbar" style={{ dir: 'rtl' }}>
                      {recommendedPosts.map((post: any) => {
                        const genresStr = Array.isArray(post.genres)
                          ? post.genres.map((g: any) => typeof g === 'object' ? g.name : g).join(' • ')
                          : '';
                        const latestChapterLabel = post.chapters && post.chapters.length > 0
                          ? post.chapters[0].chapterName
                          : post.latestChapter ? post.latestChapter.chapterName : `الفصل ${post.chaptersCount || 'الأخير'}`;

                        return (
                          <div 
                            key={post.id || post.slug}
                            onClick={() => {
                              setSelectedAzoraPost({
                                id: post.id,
                                slug: post.slug,
                                postTitle: post.postTitle,
                                featuredImage: post.featuredImage,
                                genres: post.genres,
                                averageRating: post.averageRating?.toString() || '4.8',
                                seriesStatus: post.seriesStatus || 'ONGOING',
                                chapters: []
                              });
                              fetch(`/api/azora/search?query=${encodeURIComponent(post.postTitle)}`)
                                .then(r => r.json())
                                .then(d => {
                                  if (d && d.posts && d.posts.length > 0) {
                                    const found = d.posts.find((p: any) => p.slug === post.slug) || d.posts[0];
                                    setSelectedAzoraPost(found);
                                  }
                                });
                            }}
                            className="flex-shrink-0 w-36 group cursor-pointer text-right transition-all transform hover:scale-[1.01]"
                          >
                            <div className="relative aspect-[2/3] rounded-2xl overflow-hidden mb-2 border border-white/5 shadow-md group-hover:scale-[1.03] transition-all duration-300">
                              <img 
                                className="w-full h-full object-cover" 
                                src={post.featuredImage} 
                                alt={post.postTitle} 
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded-lg text-[9px] text-[#ffb784] font-bold font-mono">
                                ⭐ {post.averageRating || '4.8'}
                              </div>
                              {post.seriesStatus && (
                                <div className="absolute top-2 right-2 bg-amber-500/80 text-black px-1.5 py-0.5 rounded-lg text-[8px] font-extrabold font-mono">
                                  {post.seriesStatus === 'ONGOING' ? 'مستمر' : 'مكتمل'}
                                </div>
                              )}
                            </div>
                            <h4 className="font-extrabold text-xs text-white truncate px-1 group-hover:text-primary transition-colors text-right">
                              {post.postTitle}
                            </h4>
                            {genresStr && (
                              <span className="text-[10px] text-outline px-1 mt-0.5 text-right block truncate leading-none">
                                {genresStr}
                              </span>
                            )}
                            {/* Removed Chapter Label as requested */}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-xs text-outline">لا توجد اقتراحات حالياً.</div>
                  )}
                </section>
              </div>
            ) : (
              /* Local Database View Grid - Replaced with a gorgeous Upcoming Update Panel as requested */
              <motion.section 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="px-4 pb-12"
              >
                <div className="glass-panel p-8 rounded-3xl border border-primary/25 bg-gradient-to-br from-[#1b1527] to-[#120e1c] text-center space-y-6 shadow-2xl relative overflow-hidden">
                  {/* Decorative background lights */}
                  <div className="absolute -top-10 -right-10 w-40 h-40 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
                  <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-secondary/10 rounded-full blur-3xl pointer-events-none" />

                  <div className="flex flex-col items-center justify-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shadow-lg">
                      <AnimatedIcon type="bounce">
                        <Sparkles size={32} className="text-primary" />
                      </AnimatedIcon>
                    </div>
                    <span className="text-[10px] font-bold text-primary bg-primary/10 border border-primary/20 px-3 py-1 rounded-full uppercase tracking-wider font-mono">
                      ترقية شاملة قيد التطوير ⚙️
                    </span>
                  </div>

                  <div className="space-y-2 max-w-md mx-auto">
                    <h3 className="text-base font-extrabold text-white">القسم المحلي غير متاح حالياً 🔮</h3>
                    <p className="text-xs text-outline leading-relaxed font-body-sm">
                      أهلاً بك يا بطل! نحن نعمل بجد ونشاط خلف الكواليس لإعادة بناء البنية التحتية للخوادم المحلية بالكامل لتجربة تصفح تفاعلية وبسرعة قياسية خارقة.
                    </p>
                    <p className="text-xs text-primary font-bold leading-relaxed pt-2">
                      ترقبوا التحديث القادم مع باقة مذهلة من المانجا والمانهوا المحلية الحصرية الفاخرة! ✨📲
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1.5 bg-white/[0.02] border border-white/5 rounded-2xl px-4 py-2 text-[10px] text-outline font-mono">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                    <span>تحديث النواة مبرمج: الإصدار 1.8.0 القادم</span>
                  </div>
                </div>
              </motion.section>
            )}



          </motion.div>
        )}

        {/* ----------------------------------------------------
            TAB 2: SEARCH SCREEN
           ---------------------------------------------------- */}
        {currentTab === 'search' && (
          <motion.div 
            key="search"
            initial={{ opacity: 0, y: 15 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: -15 }} 
            transition={{ type: 'spring', stiffness: 260, damping: 20 }} 
            className="px-4 py-4 space-y-6"
          >
            
            {/* Immersive Search input bar */}
            <div className="relative">
              <span className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-outline">
                <Search size={18} />
              </span>
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSearchSubmit(searchQuery);
                }}
                className="w-full h-14 pr-12 pl-12 bg-[#221e28] border border-white/5 rounded-2xl text-xs text-white placeholder:text-outline focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                placeholder="ابحث عن مانجا أو مانهوا أو كلمة مفتاحية..."
              />
              <button 
                onClick={runAiRecommendations}
                className="absolute inset-y-0 left-4 flex items-center text-primary active:scale-90 transition-transform p-1 rounded-full hover:bg-white/5"
              >
                <Sparkles size={20} className="text-primary animate-pulse" />
              </button>
            </div>

            {/* Category horizontal scroll selection chips */}
            <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
              {['الكل', 'أكشن', 'مغامرة', 'خيال', 'دراما', 'شونين', 'سينين', 'رياضة'].map((cat, idx) => (
                <button 
                  key={idx}
                  onClick={() => setCategoryFilter(cat)}
                  className={`whitespace-nowrap px-5 py-2 rounded-full text-xs font-semibold border transition-all active-press ${
                    categoryFilter === cat 
                      ? 'bg-primary text-on-primary border-primary shadow-md' 
                      : 'bg-[#221e28] text-outline border-transparent hover:bg-white/15'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* AI Recommendations panel box */}
            {isGeneratingAiRec || aiRecommendationText ? (
              <div className="p-5 rounded-3xl bg-[#1e1430]/35 border border-primary/20 space-y-3 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1.5 text-xs text-primary font-bold">
                    <Sparkles size={14} className="text-primary" />
                    توصيات رفيق ذكي (Gemini Power) 🔮
                  </div>
                  <button onClick={() => setAiRecommendationText('')} className="text-[10px] text-outline border border-white/5 bg-white/5 px-2 py-0.5 rounded-full">إغلاق</button>
                </div>

                {isGeneratingAiRec ? (
                  <div className="flex items-center gap-2 text-xs text-outline py-2">
                    <RefreshCw size={13} className="animate-spin text-primary" />
                    توليد توصيات مميزة من النواة...
                  </div>
                ) : (
                  <p className="text-xs text-outline leading-relaxed text-right whitespace-pre-line font-body-sm">{aiRecommendationText}</p>
                )}
              </div>
            ) : null}

            {/* Search results vs Trending default view */}
            {searchQuery.trim() === '' ? (
              <>
                {/* Popular searches grid replaced with authentic user last searches */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="font-bold text-sm text-white flex items-center gap-1.5">
                      <Flame size={16} className="text-tertiary animate-pulse" />
                      آخر سلاسل قمت بزيارتها
                    </h4>
                  </div>

                  {searchedMangas.length > 0 ? (
                    <div className="grid grid-cols-2 gap-4">
                      {searchedMangas.slice(0, 4).map((item, idx) => (
                        <div 
                          key={item.id || item.slug}
                          onClick={() => {
                            setSelectedAzoraPost({
                              id: item.id,
                              slug: item.slug,
                              postTitle: item.postTitle,
                              featuredImage: item.featuredImage,
                              genres: item.genres,
                              seriesStatus: item.seriesStatus,
                              chapters: []
                            });
                          }}
                          className="group relative aspect-[2/3] rounded-2xl overflow-hidden bg-white/[0.01] border border-white/5 active-press transition-all duration-300"
                        >
                          <img 
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                            src={item.featuredImage} 
                            alt={item.postTitle}
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 manga-card-gradient flex flex-col justify-end p-4">
                            <span className="text-primary text-[10px] font-bold mb-1 block">تصفح رقم #{idx + 1}</span>
                            <h3 className="font-bold text-xs text-white line-clamp-2 leading-tight text-right">{item.postTitle}</h3>
                            <div className="flex items-center gap-1.5 mt-2 justify-end">
                              <Star size={11} fill="#ffb784" className="text-[#ffb784]" />
                              <span className="text-[10px] text-[#ccc3d8] font-bold font-mono">{item.averageRating || '4.8'}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-10 bg-white/[0.01] border border-white/5 rounded-3xl">
                      <p className="text-xs text-outline font-body-sm">لم تقم بزيارة أي مانغا بعد. تاريخ تصفحك سيُعرض هنا مباشرة وبطريقة ديناميكية.</p>
                    </div>
                  )}
                </div>

                {/* History list */}
                <div className="space-y-3 pt-2">
                  <h4 className="font-bold text-xs text-outline tracking-wide">عمليات البحث الأخيرة</h4>
                  <div className="flex flex-wrap gap-2">
                    {searchHistory.map((item, idx) => (
                      <div 
                        key={idx}
                        onClick={() => {
                          setSearchQuery(item);
                          handleSearchSubmit(item);
                        }}
                        className="flex items-center gap-2 bg-[#221e28] border border-white/5 px-4 py-2 rounded-xl active-press hover:bg-white/[0.05] transition-colors cursor-pointer"
                      >
                        <span className="text-xs text-[#ccc3d8]">{item}</span>
                        <button 
                          onClick={(e) => deleteSearchHistoryItem(item, e)}
                          className="text-outline-variant hover:text-red-400 p-0.5 rounded-full"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              // Active search collection layout results
              <div className="space-y-4 text-right">
                {azoraSource === 'azora' ? (
                  <div className="flex justify-between items-center text-xs text-outline px-1">
                    <span>تم العثور على {azoraSearchResults.length} عناوين في Azora Moon</span>
                    <button onClick={() => setSearchQuery('')} className="text-primary">إلغاء وتفريغ</button>
                  </div>
                ) : (
                  <div className="flex justify-between items-center text-xs text-outline px-1">
                    <span>تم العثور على {getFilteredManga().length} عناوين مقترحة</span>
                    <button onClick={() => setSearchQuery('')} className="text-primary">إلغاء وتفريغ</button>
                  </div>
                )}

                {azoraSource === 'azora' ? (
                  azoraSearchLoading ? (
                    <div className="flex flex-col items-center justify-center py-16 space-y-3 bg-[#221e28] rounded-3xl border border-white/5">
                      <RefreshCw size={24} className="animate-spin text-primary" />
                      <p className="text-xs text-outline">جاري البحث في خوادم أزورا مون...</p>
                    </div>
                  ) : azoraSearchError ? (
                    <div className="text-center py-12 text-xs text-red-400 bg-[#221e28] rounded-3xl border border-white/5">
                      ⚠️ {azoraSearchError}
                    </div>
                  ) : azoraSearchResults.length > 0 ? (
                    <div className="grid grid-cols-2 gap-4">
                      {azoraSearchResults.filter(item => {
                        if (categoryFilter === 'الكل') return true;
                        const genresStr = Array.isArray(item.genres) 
                          ? item.genres.map((g: any) => typeof g === 'object' ? g.name : g).join(' ') 
                          : (item.genres || '');
                        return genresStr.toLowerCase().includes(categoryFilter.toLowerCase());
                      }).map((post) => (
                        <div 
                          key={post.id}
                          onClick={() => setSelectedAzoraPost(post)}
                          className="flex flex-col group cursor-pointer text-right"
                        >
                          <div className="relative aspect-[2/3] rounded-2xl overflow-hidden mb-2.5 border border-white/5 shadow-md group-hover:scale-[1.03] transition-all duration-300">
                            <img 
                              className="w-full h-full object-cover" 
                              src={post.featuredImage} 
                              alt={post.postTitle} 
                            />
                            {post.isPinned && (
                              <div className="absolute top-2 right-2 bg-primary/80 backdrop-blur-md text-white px-2 py-0.5 rounded-lg text-[9px] font-bold">
                                مثبت
                              </div>
                            )}
                            <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded-lg text-[9px] text-[#ffb784] font-bold font-mono">
                              ⭐ {post.averageRating || '4.8'}
                            </div>
                          </div>
                          <h4 className="font-bold text-xs truncate px-1 text-white group-hover:text-primary">{post.postTitle}</h4>
                          <span className="text-[9px] text-[#ffb784] px-1 mt-0.5 font-bold">{post.seriesStatus}</span>
                          <span className="text-[9px] text-outline px-1 truncate">
                            {(Array.isArray(post.genres) ? post.genres : (post.genres || '').split(',')).map((g: any) => typeof g === 'object' ? g.name : g).filter(Boolean).join(' • ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center p-12 bg-[#221e28] rounded-3xl border border-white/5 space-y-3">
                      <p className="text-xs text-outline">لم نجد أي مانهوا أو مانجا على خوادم أزورا تطابق هذا البحث.</p>
                      <button 
                        onClick={runAiRecommendations}
                        className="px-4 py-2 bg-primary/20 hover:bg-primary/30 text-primary rounded-xl text-xs font-bold font-body-sm flex items-center gap-1.5 mx-auto active-press"
                      >
                        <Sparkles size={12} />
                        اسأل الرفيق الذكي عن عناوين مشابهة
                      </button>
                    </div>
                  )
                ) : (
                  getFilteredManga().length > 0 ? (
                    <div className="grid grid-cols-2 gap-4">
                      {getFilteredManga().map((manga) => (
                        <div 
                          key={manga.id}
                          onClick={() => setSelectedMangaId(manga.id)}
                          className="flex flex-col group cursor-pointer text-right"
                        >
                          <div className="relative aspect-[2/3] rounded-2xl overflow-hidden mb-2.5 border border-white/5 shadow-md group-hover:scale-[1.03] transition-all duration-300">
                            <img 
                              className="w-full h-full object-cover" 
                              src={manga.cover} 
                              alt={manga.title} 
                            />
                            <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded-lg text-[9px] text-[#ffb784] font-bold font-mono">
                              ⭐ {manga.rating}
                            </div>
                          </div>
                          <h4 className="font-bold text-xs truncate px-1 text-white group-hover:text-primary">{manga.titleEn}</h4>
                          <span className="text-[9px] text-outline px-1 mt-0.5">{manga.categories.join(' • ')}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center p-12 bg-[#221e28] rounded-3xl border border-white/5 space-y-3">
                      <p className="text-xs text-outline">لا توجد مانجا تتطابق تماماً مع مرشح البحث الحالي.</p>
                      <button 
                        onClick={runAiRecommendations}
                        className="px-4 py-2 bg-primary/20 hover:bg-primary/30 text-primary rounded-xl text-xs font-bold font-body-sm flex items-center gap-1.5 mx-auto active-press"
                      >
                        <Sparkles size={12} />
                        اسأل الذكاء الاصطناعي عن توصيات من هذا القبيل
                      </button>
                    </div>
                  )
                )}
              </div>
            )}

          </motion.div>
        )}

        {/* ----------------------------------------------------
            TAB 3: LIBRARY SCREEN
           ---------------------------------------------------- */}
        {currentTab === 'library' && (() => {
          // Dynamic filtration based on user reading state indicators
          const filteredItems = Object.values(favoritesMetadata).filter((manga: any) => {
            const key = manga.id || manga.slug;
            if (libraryActiveFilter === 'all') {
              return favorites.has(key);
            }
            return mangaStatuses[key] === libraryActiveFilter;
          });

          return (
            <motion.div 
              key="library"
              initial={{ opacity: 0, y: 15 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -15 }} 
              transition={{ type: 'spring', stiffness: 260, damping: 20 }} 
              className="px-4 py-4 space-y-6"
            >
              <div className="flex justify-between items-center bg-[#15121b] p-4 rounded-2xl border border-white/5 shadow-md">
                <div className="flex flex-col">
                  <span className="text-xs text-outline">مكتبة القراءة الشخصية</span>
                  <span className="text-sm font-bold text-white">العناوين المفضلة والتصنيفات</span>
                </div>
                <Bookmark size={22} className="text-primary animate-pulse" />
              </div>

              {/* Library Tab Switcher */}
              <div className="flex bg-[#221e28] p-1 rounded-2xl border border-white/5 shadow-inner">
                <button 
                  onClick={() => setLibraryTab('favorites')}
                  className={`relative flex-1 py-2.5 rounded-xl text-xs font-bold transition-colors text-center cursor-pointer z-10 ${
                    libraryTab === 'favorites' ? 'text-on-primary' : 'text-outline hover:text-white'
                  }`}
                >
                  {libraryTab === 'favorites' && (
                    <motion.div
                      layoutId="libraryTabActive"
                      className="absolute inset-0 bg-primary rounded-xl shadow-md -z-10"
                      transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    />
                  )}
                  سلسلاتي المفضلة ❤️
                </button>
                <button 
                  onClick={() => setLibraryTab('downloads')}
                  className={`relative flex-1 py-2.5 rounded-xl text-xs font-bold transition-colors text-center cursor-pointer z-10 ${
                    libraryTab === 'downloads' ? 'text-on-primary' : 'text-outline hover:text-white'
                  }`}
                >
                  {libraryTab === 'downloads' && (
                    <motion.div
                      layoutId="libraryTabActive"
                      className="absolute inset-0 bg-primary rounded-xl shadow-md -z-10"
                      transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    />
                  )}
                  تحميلاتي الأوفلاين 📥 ({downloadedChapters.length})
                </button>
              </div>

              {libraryTab === 'favorites' ? (
                <>
                  {/* Advanced interactive state category tags */}
                  <div className="flex gap-2 pb-1 overflow-x-auto hide-scrollbar text-xs font-bold">
                    <button 
                      onClick={() => setLibraryActiveFilter('all')}
                      className={`py-2 px-4 rounded-xl border whitespace-nowrap transition-all ${
                        libraryActiveFilter === 'all'
                          ? 'bg-primary text-on-primary border-primary shadow-lg shadow-primary/20'
                          : 'bg-white/5 border-transparent text-outline-variant hover:bg-white/10'
                      }`}
                    >
                      الكل ({favorites.size})
                    </button>
                    <button 
                      onClick={() => setLibraryActiveFilter('reading')}
                      className={`py-2 px-4 rounded-xl border whitespace-nowrap transition-all ${
                        libraryActiveFilter === 'reading'
                          ? 'bg-primary text-on-primary border-primary shadow-lg shadow-primary/20'
                          : 'bg-white/5 border-transparent text-outline-variant hover:bg-white/10'
                      }`}
                    >
                      أقرأها حالياً ({Object.values(mangaStatuses).filter(s => s === 'reading').length}) 📖
                    </button>
                    <button 
                      onClick={() => setLibraryActiveFilter('want')}
                      className={`py-2 px-4 rounded-xl border whitespace-nowrap transition-all ${
                        libraryActiveFilter === 'want'
                          ? 'bg-purple-600/30 text-[#ce9cff] border-purple-500/40 shadow-lg shadow-purple-600/10'
                          : 'bg-white/5 border-transparent text-outline-variant hover:bg-white/10'
                      }`}
                    >
                      أرغب في قراءتها ({Object.values(mangaStatuses).filter(s => s === 'want').length}) 📌
                    </button>
                    <button 
                      onClick={() => setLibraryActiveFilter('read')}
                      className={`py-2 px-4 rounded-xl border whitespace-nowrap transition-all ${
                        libraryActiveFilter === 'read'
                          ? 'bg-emerald-600/30 text-emerald-400 border-emerald-500/40 shadow-lg shadow-emerald-600/10'
                          : 'bg-white/5 border-transparent text-outline-variant hover:bg-white/10'
                      }`}
                    >
                      تمت قراءتها ({Object.values(mangaStatuses).filter(s => s === 'read').length}) ✓
                    </button>
                  </div>

                  {/* Main Dynamic Library Grid */}
                  <div className="space-y-4">
                    <h4 className="font-bold text-sm text-white flex items-center gap-1.5 align-right justify-end">
                      <Star size={16} className="text-secondary fill-secondary" />
                      {libraryActiveFilter === 'all' && `كل السلسلات المفضلة (${filteredItems.length})`}
                      {libraryActiveFilter === 'reading' && `سلسلات تقرأها حالياً (${filteredItems.length})`}
                      {libraryActiveFilter === 'want' && `سلسلات ترغب في قراءتها (${filteredItems.length})`}
                      {libraryActiveFilter === 'read' && `سلسلات تمت قراءتها (${filteredItems.length})`}
                    </h4>

                    {filteredItems.length > 0 ? (
                      <div className="space-y-3" style={{ dir: 'rtl' }}>
                        {filteredItems.map((manga: any) => {
                          const mKey = manga.id || manga.slug;
                          const status = mangaStatuses[mKey];
                          return (
                            <div 
                              key={mKey}
                              onClick={() => {
                                setSelectedAzoraPost({
                                  id: manga.id,
                                  slug: manga.slug,
                                  postTitle: manga.postTitle,
                                  featuredImage: manga.featuredImage,
                                  genres: manga.genres,
                                  seriesStatus: manga.seriesStatus,
                                  chapters: []
                                });
                              }}
                              className="glass-panel rounded-3xl p-4 flex justify-between items-center transition-all cursor-pointer hover:bg-white/[0.04] group active-press"
                            >
                              {/* Left Side: Close button & Animated Status badge with Tooltip */}
                              <div className="flex items-center gap-3">
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleFavorite(mKey);
                                  }}
                                  className="bg-black/60 backdrop-blur-md p-2 rounded-full text-red-400 border border-white/10 active-press hover:bg-black/80 hover:text-red-500 cursor-pointer transition-colors"
                                  title="إزالة من القائمة"
                                >
                                  <X size={14} />
                                </button>

                                {/* Animated Status Badge with Tooltip */}
                                {status && (
                                  <div className="relative group/tooltip">
                                    <motion.div 
                                      initial={{ scale: 0, opacity: 0 }}
                                      animate={{ scale: 1, opacity: 1 }}
                                      transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.1 }}
                                      className={`px-3 py-1.5 rounded-xl text-[10px] font-bold shadow-md flex items-center gap-1.5 ${
                                        status === 'reading' ? 'bg-primary/20 text-primary border border-primary/30' :
                                        status === 'want' ? 'bg-purple-600/20 text-[#ce9cff] border border-purple-500/30' :
                                        'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                                      }`}
                                    >
                                      {status === 'reading' ? '📖 يقرأ حالياً' :
                                       status === 'want' ? '📌 أرغب في قراءته' :
                                       '✓ منجز ومقروء'}
                                    </motion.div>

                                    {/* Hover Tooltip Description */}
                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 text-[10px] text-white bg-black/90 backdrop-blur-md rounded-lg pointer-events-none opacity-0 group-hover/tooltip:opacity-100 transition-opacity duration-200 whitespace-nowrap z-30 shadow-xl border border-white/5 text-center transition-all">
                                      {status === 'reading' && "تتابع هذا العمل بانتظام وتقرأ فصوله الجديدة أولاً بأول"}
                                      {status === 'want' && "تمت إضافة العمل لقائمتك اللاحقة لقراءته في وقت لاحق"}
                                      {status === 'read' && "لقد أكملت قراءة هذا العمل بالكامل بنجاح"}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Right Side: Manga Metadata Info & Thumbnail Cover */}
                              <div className="flex items-center gap-4 text-right">
                                <div className="flex flex-col text-right">
                                  <h4 className="font-bold text-xs text-on-surface group-hover:text-primary transition-colors">{manga.postTitle}</h4>
                                  {manga.genres && (
                                    <span className="text-[9px] text-outline mt-1 block max-w-[150px] sm:max-w-[240px] truncate leading-none">
                                      {Array.isArray(manga.genres) ? manga.genres.map((g: any) => typeof g === 'object' ? g.name : g).join(' • ') : manga.genres}
                                    </span>
                                  )}
                                </div>
                                <div className="w-10 h-14 rounded-xl overflow-hidden border border-white/5 flex-shrink-0 shadow-md">
                                  <img 
                                    className="w-full h-full object-cover" 
                                    src={manga.featuredImage || manga.cover} 
                                    alt={manga.postTitle} 
                                    referrerPolicy="no-referrer"
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center p-12 bg-white/[0.01] rounded-3xl border border-white/5 space-y-3">
                        <p className="text-xs text-outline">
                          {libraryActiveFilter === 'all' && 'مكتبة المفضلة فارغة حالياً. انقر على رمز القلب في العناوين لإضافتها.'}
                          {libraryActiveFilter === 'reading' && 'لم تحدد أي مانغا بأنك تقرأها حالياً بعد.'}
                          {libraryActiveFilter === 'want' && 'لم تضف أي مانغا في قائمة رغبات القراءة بعد.'}
                          {libraryActiveFilter === 'read' && 'لم يتم تعليم أي سلسلة على أنها مقروءة بالكامل بعد.'}
                        </p>
                        <button 
                          onClick={() => setCurrentTab('home')}
                          className="px-5 py-2.5 bg-primary text-on-primary rounded-xl text-xs font-bold active-press mx-auto block cursor-pointer"
                        >
                          تصفح الصفحة الرئيسية
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                /* OFFLINE DESKTOP DOWNLOADS TAB */
                <div className="space-y-4">
                  <h4 className="font-bold text-sm text-white flex items-center gap-1.5 justify-end">
                    <span>الفصول المحملة للقراءة دون إنترنت ({downloadedChapters.length})</span>
                    <Download size={16} className="text-primary animate-pulse" />
                  </h4>

                  {downloadedChapters.length > 0 ? (
                    <div className="space-y-3">
                      {downloadedChapters.map((download: any) => {
                        return (
                          <div 
                            key={download.id}
                            onClick={() => {
                              // Trigger offline page session loading readers
                              launchOfflineReader(download);
                            }}
                            className="bg-[#1c1824] border border-white/5 rounded-2xl p-3.5 flex justify-between items-center cursor-pointer hover:border-primary/40 transition-all active-press"
                          >
                            <div className="flex items-center gap-3">
                              {/* Delete offlined files */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (confirm('هل أنت متأكد من رغبتك في حذف ملفات هذا الفصل نهائياً لتحرير حيز التخزين؟')) {
                                    setDownloadedChapters(prev => {
                                      const next = prev.filter(item => item.id !== download.id);
                                      localStorage.setItem('downloaded_chapters', JSON.stringify(next));
                                      return next;
                                    });
                                    // Remove active downloader tracking state
                                    setDownloadProgress(prev => {
                                      const next = { ...prev };
                                      delete next[download.id];
                                      return next;
                                    });
                                  }
                                }}
                                className="w-8 h-8 rounded-full flex items-center justify-center bg-red-500/10 text-red-500 border border-red-500/10 hover:bg-red-500/20 active-press cursor-pointer"
                                title="حذف الملفات"
                              >
                                <X size={14} />
                              </button>
                              
                              <div className="text-left">
                                <span className="bg-primary/25 border border-primary/40 text-primary text-[9px] font-bold px-2 py-0.5 rounded-full inline-block mb-1">
                                  جاهز للأوفلاين ⚡
                                </span>
                                <p className="text-[10px] text-outline text-right leading-none font-mono">{download.downloadedAt || 'مؤخراً'}</p>
                              </div>
                            </div>

                            <div className="flex gap-3 items-center text-right">
                              <div className="flex flex-col">
                                <span className="text-xs font-bold text-white leading-tight">
                                  {download.chapterTitle}
                                </span>
                                <span className="text-[10px] text-outline mt-1 block">
                                  {download.mangaTitle}
                                </span>
                                <span className="text-[9px] text-[#ffb784] font-bold block font-mono mt-0.5">
                                  {download.pages?.length || 0} صفحة مصورة
                                </span>
                              </div>

                              <img 
                                src={download.mangaCover} 
                                alt="cover" 
                                className="w-12 h-16 object-cover rounded-lg border border-white/5 shadow-md"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center p-12 bg-white/[0.01] rounded-3xl border border-white/5 space-y-4">
                      <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mx-auto text-outline">
                        <Download size={22} className="text-primary" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-white text-center">لا توجد تحميلات للعمل أوفلاين</p>
                        <p className="text-[11px] text-outline leading-normal max-w-xs mx-auto text-center">
                          تصفح فصول المانجا واضغط على زر التحميل لحفظ الصور في هاتفك وقراءتها في أي وقت وأي مكان دون إنترنت!
                        </p>
                      </div>
                      <button 
                        onClick={() => setCurrentTab('home')}
                        className="px-5 py-2.5 bg-primary text-on-primary rounded-xl text-xs font-bold active-press mx-auto block cursor-pointer"
                      >
                        ابدأ بتصفح المانجا الآن
                      </button>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          );
        })()}

        {/* ----------------------------------------------------
            TAB 4: CONFIGURATION & SETTINGS
           ---------------------------------------------------- */}
        {currentTab === 'settings' && (
          <motion.div 
            key="settings"
            initial={{ opacity: 0, y: 15 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: -15 }} 
            transition={{ type: 'spring', stiffness: 260, damping: 20 }} 
            className="px-4 py-4 space-y-6 font-body-md"
          >
            
            {/* Setting Title header */}
            <div className="flex items-center gap-3 p-4 rounded-xl bg-[#221e28] border border-white/5">
              <SettingsIcon size={22} className="text-primary" />
              <div>
                <h4 className="font-bold text-sm text-white leading-tight">الإعدادات والتفضيلات العامة</h4>
                <span className="text-[10px] text-outline">تحديث المظهر وخصائص الأمان وقيم المحاكاة</span>
              </div>
            </div>

            {/* Profile counters section */}
            <div className="glass-panel rounded-3xl p-5 space-y-4">
              <h4 className="font-bold text-sm text-white border-b border-white/5 pb-2.5">محفظة العملات (Premium Tokens)</h4>
              
              <div className="flex items-center justify-between p-4 rounded-2xl bg-black/30 border border-white/5">
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-outline">رصيدك الحالي</span>
                  <span className="text-lg font-bold text-[#ffdcc6] font-mono leading-none mt-1">{userCoins} عملة</span>
                </div>
                <button 
                  onClick={() => {
                    setUserCoins(prev => prev + 150);
                    alert("🪙 تم شحن 150 عملة بنجاح! يمكنك الآن إلغاء قفل الفصول المتقدمة.");
                  }}
                  className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold active-press"
                >
                  شحن عملات مجاناً
                </button>
              </div>

              <p className="text-[10px] text-outline leading-relaxed">
                * تُستخدم العملات لفتح الفصول المميزة (المغلقة) على المنصة مجاناً لتجربة تفاعلية رائعة.
              </p>
            </div>

            {/* Core Reader preferences toggles */}
            <div className="glass-panel rounded-3xl p-5 space-y-4">
              <h4 className="font-bold text-sm text-white">خيارات الواجهة والقراءة</h4>

              <div className="space-y-3">
                
                {/* Direction slider helper inside settings panel directly list */}
                <div className="flex items-center justify-between py-2 border-b border-white/[0.03]">
                  <span className="text-xs font-medium">نمط تصفح المانجا</span>
                  <select 
                    value={readerSettings.direction}
                    onChange={(e: any) => setReaderSettings(prev => ({ ...prev, direction: e.target.value }))}
                    className="bg-[#221e28] text-xs text-white border border-white/10 rounded-xl px-3 py-1 focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="vertical">طولي (الويب تون الكوري)</option>
                    <option value="horizontal">أفقي (المانجا اليابانية)</option>
                    <option value="amoled">اموليد مطفأ (AMOLED)</option>
                  </select>
                </div>

                {/* Simulated zoom toggle */}
                <div className="flex items-center justify-between py-2 border-b border-white/[0.03]">
                  <span className="text-xs font-medium">تكبير ذكي (Smart Zoom)</span>
                  <button 
                    onClick={() => setReaderSettings(prev => ({ ...prev, smartZoom: !prev.smartZoom }))}
                    className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 ${
                      readerSettings.smartZoom ? 'bg-primary flex justify-end' : 'bg-white/15 flex justify-start'
                    }`}
                  >
                    <span className="w-4 h-4 bg-white rounded-full" />
                  </button>
                </div>

                {/* Simulated continuous scroll toggle */}
                <div className="flex items-center justify-between py-2 border-b border-white/[0.03]">
                  <span className="text-xs font-medium">تحميل مسبق مستمر</span>
                  <button 
                    onClick={() => setReaderSettings(prev => ({ ...prev, continuousScroll: !prev.continuousScroll }))}
                    className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 ${
                      readerSettings.continuousScroll ? 'bg-primary flex justify-end' : 'bg-white/15 flex justify-start'
                    }`}
                  >
                    <span className="w-4 h-4 bg-white rounded-full" />
                  </button>
                </div>
              </div>
            </div>

            {/* Quick clean storage values button */}
            <button 
              onClick={() => {
                if(confirm("هل تريد بالتأكيد إعادة ضبط سجلات القراءة والعملات المكتسبة؟")) {
                  localStorage.clear();
                  setUserCoins(120);
                  setUnlockedChapters(new Set<string>());
                  setFavorites(new Set<string>(['solo-leveling']));
                  alert("تمت إعادة ضبط التخزين المحلي والبيانات بنجاح.");
                  window.location.reload();
                }
              }}
              className="w-full py-4 text-center border border-red-500/20 bg-red-500/10 hover:bg-red-500/15 rounded-2xl text-xs font-bold text-red-400 active-press transition-colors"
            >
              استعادة ضبط المصنع وتصفير المحتوى
            </button>
          </motion.div>
        )}
        </AnimatePresence>

        {/* ----------------------------------------------------
            BOTTOM APP NAVIGATION SHEET (GLASSMORPHIC CHROME)
           ---------------------------------------------------- */}
        <nav className="fixed bottom-0 inset-x-0 w-full z-40 bg-[#121212]/80 dark:bg-[#121212]/85 backdrop-blur-3xl border-t border-white/10 shadow-2xl flex justify-around items-center h-20 pb-safe px-2">
          
          <button 
            onClick={() => {
              setCurrentTab('home');
              setSelectedMangaId(null);
            }} 
            className={`flex flex-col items-center justify-center w-16 h-12 rounded-xl transition-all duration-300 active-press ${
              currentTab === 'home' && !selectedMangaId ? 'text-primary' : 'text-outline hover:text-white'
            }`}
          >
            <AnimatedIcon type="bounce" delay={0}>
              <BookOpen size={20} className={currentTab === 'home' && !selectedMangaId ? 'fill-primary text-primary' : ''} />
            </AnimatedIcon>
            <span className="text-[10px] font-bold mt-1">الرئيسية</span>
          </button>

          <button 
            onClick={() => {
              setCurrentTab('search');
              setSelectedMangaId(null);
            }} 
            className={`flex flex-col items-center justify-center w-16 h-12 rounded-xl transition-all duration-300 active-press ${
              currentTab === 'search' && !selectedMangaId ? 'text-primary' : 'text-outline hover:text-white'
            }`}
          >
            <AnimatedIcon type="pulse" delay={0.15}>
              <Search size={20} className={currentTab === 'search' && !selectedMangaId ? 'text-primary' : ''} />
            </AnimatedIcon>
            <span className="text-[10px] font-bold mt-1">البحث</span>
          </button>

          <button 
            onClick={() => {
              setCurrentTab('library');
              setSelectedMangaId(null);
            }} 
            className={`flex flex-col items-center justify-center w-16 h-12 rounded-xl transition-all duration-300 active-press ${
              currentTab === 'library' && !selectedMangaId ? 'text-primary' : 'text-outline hover:text-white'
            }`}
          >
            <AnimatedIcon type="bounce" delay={0.3}>
              <Bookmark size={20} className={currentTab === 'library' && !selectedMangaId ? 'fill-primary text-primary' : ''} />
            </AnimatedIcon>
            <span className="text-[10px] font-bold mt-1">المكتبة</span>
          </button>

          <button 
            onClick={() => {
              setCurrentTab('settings');
              setSelectedMangaId(null);
            }} 
            className={`flex flex-col items-center justify-center w-16 h-12 rounded-xl transition-all duration-300 active-press ${
              currentTab === 'settings' && !selectedMangaId ? 'text-primary' : 'text-outline hover:text-white'
            }`}
          >
            <AnimatedIcon type="spin">
              <SettingsIcon size={20} className={currentTab === 'settings' && !selectedMangaId ? 'text-primary' : ''} />
            </AnimatedIcon>
            <span className="text-[10px] font-bold mt-1">الإعدادات</span>
          </button>
        </nav>

        {/* Phone Exit Double Back toast confirmation popover overlay */}
        <AnimatePresence>
          {showExitToast && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 50 }}
              className="fixed bottom-24 inset-x-4 mx-auto max-w-sm z-[100] bg-[#1a1523]/95 backdrop-blur-xl border border-primary/40 text-white rounded-2xl p-4 shadow-3xl flex items-center justify-between gap-3 text-right"
              style={{ direction: 'rtl', willChange: 'transform, opacity' }}
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">📲</span>
                <p className="text-xs font-bold leading-relaxed">
                  اضغط مرة أخرى على زر الرجوع لتأكيد الخروج من تطبيق أجي مانجا!
                </p>
              </div>
              <div className="w-2 h-2 rounded-full bg-primary animate-ping block shrink-0" />
            </motion.div>
          )}
        </AnimatePresence>

      </div>
      )}

    </div>
  );
}
