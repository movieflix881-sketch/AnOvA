// @ts-nocheck
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Anime } from '../types';
import { HeroBanner } from '../components/HeroBanner';
import { EstimatedSchedule } from '../components/EstimatedSchedule';
import { Top10Ranked } from '../components/Top10Ranked';
import { AnimeCard } from '../components/AnimeCard';
import { api, fallbackAnimes, brokenAnimesSet } from '../lib/api';
import { db } from '../lib/firebase';
import { ref, onValue } from 'firebase/database';
import { useAppStore } from '../store';
import { Play, RotateCcw, ChevronLeft, ChevronRight, Grid, ArrowRight, Search as SearchIcon, X, Zap, Volume2, ShieldCheck, Film, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HeroBannerSkeleton, Top10RankedSkeleton } from '../components/Skeletons';

const mapAnime = (a: any) => ({
  ...a,
  id: String(a.id),
  poster: a.images?.poster || a.poster,
  banner: a.images?.banner || a.banner || a.images?.poster || a.poster,
  title: a.titles?.english || a.titles?.romaji || a.title
});

const isBrokenAnime = (anime: any) => {
  if (!anime) return true;
  const idStr = String(anime.id || '');
  if (idStr === 'yt-pl-PLxSscENEp7JgVHy1m2-yD5jbgOGDyqSLc' || idStr.includes('PLxSscENEp7JgVHy1m2-yD5jbgOGDyqSLc') || brokenAnimesSet.has(idStr)) {
    return true;
  }
  if (!anime.title || anime.title === 'Unknown Title' || !anime.poster) {
    return true;
  }
  return false;
};

// Configure cinema categories
const CATEGORIES_CONFIG = [
  { id: 'movies', title: '🎬 4K Movies', link: '/search?type=MOVIE', fetch: () => api.category('movies') },
  { id: 'trending', title: '🔥 Trending Now', link: '/search?sort=popularity', fetch: () => api.category('trending') },
  { id: 'tvseries', title: '🍿 TV Series', link: '/search?type=TV', fetch: () => api.category('ongoing') },
  { id: 'latest', title: '🌟 New Releases', link: '/search?sort=latest', fetch: () => api.category('latest') },
  { id: 'popular', title: '⭐ Popular Titles', link: '/search?sort=popularity', fetch: () => api.category('popular') },
  { id: 'anime', title: '⛩️ Anime Series', link: '/search?type=ANIME', fetch: () => api.category('featured') },
  { id: 'recentlyAdded', title: '🕒 Recently Added', link: '/search?sort=latest', fetch: () => api.category('recentlyAdded') },
  { id: 'topAiring', title: '🏆 Top Rated IMDb', link: '/search?sort=popularity', fetch: () => api.category('topAiring') },
  { id: 'hindi-dubbed', title: '🎙️ Hindi Dubbed', link: '/search?q=hindi', fetch: () => api.category('hindi-dubbed') },
  { id: 'action', title: '⚔ Action Blockbusters', link: '/search?genre=Action', fetch: () => api.category('action') },
  { id: 'adventure', title: '🧭 Adventure', link: '/search?genre=Adventure', fetch: () => api.category('adventure') },
  { id: 'comedy', title: '😂 Comedy Hits', link: '/search?genre=Comedy', fetch: () => api.category('comedy') },
  { id: 'scifi', title: '🚀 Sci-Fi & Fantasy', link: '/search?genre=Sci-Fi', fetch: () => api.category('scifi') },
  { id: 'horror', title: '👻 Horror & Thriller', link: '/search?genre=Horror', fetch: () => api.category('horror') },
  { id: 'romance', title: '🌸 Romance & Drama', link: '/search?genre=Romance', fetch: () => api.category('romance') },
];

const STANDARD_SECTION_METADATA: Record<string, { title: string; link: string }> = {
  featured: { title: '⭐ Featured Cinema', link: '/search?sort=popularity' },
  movie: { title: '🎬 4K Movies', link: '/search?type=MOVIE' },
  movies: { title: '🎬 4K Movies', link: '/search?type=MOVIE' },
  trending: { title: '🔥 Trending Now', link: '/search?sort=popularity' },
  popular: { title: '⭐ Popular Titles', link: '/search?sort=popularity' },
  topAiring: { title: '🏆 Top Rated IMDb', link: '/search?sort=popularity' },
  recentlyAdded: { title: '🆕 Recently Added', link: '/search?sort=latest' },
  latest: { title: '🌟 New Releases', link: '/search?sort=latest' },
  favorite: { title: '💖 Fan Favorites', link: '/search?sort=popularity' },
  completed: { title: '✅ Completed Series', link: '/search?status=FINISHED' },
  upcoming: { title: '📅 Coming Soon', link: '/search?status=NOT_YET_RELEASED' },
  'hindi-dubbed': { title: '🎙️ Hindi Dubbed', link: '/search?q=hindi' },
};

export function LazyCategorySection({ id, title, link, fetchFn, initialData, alreadyShownIds, onDataLoaded }: any) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<Anime[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const hasNotifiedLoadedRef = useRef(false);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);
  const [isIntersecting, setIsIntersecting] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) {
          setIsIntersecting(entries[0].isIntersecting);
        }
      },
      { rootMargin: '300px' }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const loadData = async (forceRefetch = false) => {
    if (initialData && !forceRefetch) {
      const mapped = initialData.map(mapAnime).filter(a => !isBrokenAnime(a));
      const unique = Array.from(new Map(mapped.map((item: any) => [item.id, item])).values()) as Anime[];
      setData(unique.slice(0, 18));
      if (onDataLoaded && !hasNotifiedLoadedRef.current) {
        hasNotifiedLoadedRef.current = true;
        onDataLoaded(unique.map((a: Anime) => String(a.id)));
      }
      setLoaded(true);
      return;
    }

    setLoading(true);
    try {
      const res = await fetchFn();
      const items = Array.isArray(res) ? res : (res?.data || []);
      
      const mapped = items.map(mapAnime).filter(a => !isBrokenAnime(a));
      const unique = Array.from(new Map(mapped.map((item: any) => [item.id, item])).values()) as Anime[];
      
      setData(unique.slice(0, 18));
      if (onDataLoaded && !hasNotifiedLoadedRef.current) {
        hasNotifiedLoadedRef.current = true;
        onDataLoaded(unique.map((a: Anime) => String(a.id)));
      }
      setLoaded(true);
    } catch (e) {
      console.error(`Failed to load category section ${title}:`, e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isIntersecting && !loaded && !loading) {
      loadData();
    }
  }, [isIntersecting, loaded, loading]);

  useEffect(() => {
    if (initialData && !loaded) {
      const mapped = initialData.map(mapAnime).filter(a => !isBrokenAnime(a));
      const unique = Array.from(new Map(mapped.map((item: any) => [item.id, item])).values()) as Anime[];
      setData(unique.slice(0, 18));
      if (onDataLoaded && !hasNotifiedLoadedRef.current) {
        hasNotifiedLoadedRef.current = true;
        onDataLoaded(unique.map((a: Anime) => String(a.id)));
      }
      setLoaded(true);
    }
  }, [initialData, loaded]);

  useEffect(() => {
    const handleUpdate = () => {
      loadData(true);
    };
    window.addEventListener('anova_anime_updated', handleUpdate);
    window.addEventListener('anova_content_settings_changed', handleUpdate);
    return () => {
      window.removeEventListener('anova_anime_updated', handleUpdate);
      window.removeEventListener('anova_content_settings_changed', handleUpdate);
    };
  }, []);

  const handleScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setShowLeftArrow(scrollLeft > 10);
      setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const amount = clientWidth * 0.75;
      scrollRef.current.scrollTo({
        left: direction === 'left' ? scrollLeft - amount : scrollLeft + amount,
        behavior: 'smooth'
      });
    }
  };

  if (!loading && loaded && data.length === 0) {
    return (
      <div id={`cat-${id}`} ref={containerRef} className="py-5 border-b border-white/[0.06] relative group">
        <div className="flex items-center justify-between mb-4 px-1">
          <h2 className="text-base md:text-lg font-bold text-white tracking-tight flex items-center gap-2">
            {title}
          </h2>
          <Link 
            to={link}
            className="text-xs text-zinc-400 hover:text-white font-medium uppercase tracking-wider transition-colors flex items-center gap-1"
          >
            <span>See All</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="py-5 border-b border-white/[0.06] relative group">
      <div className="flex items-center justify-between mb-4 px-1">
        <h2 className="text-base md:text-lg font-bold text-white tracking-tight flex items-center gap-2">
          {title}
        </h2>
        <Link 
          to={link}
          className="text-xs text-[#a855f7] hover:text-white font-semibold uppercase tracking-wider transition-colors flex items-center gap-1"
        >
          <span>See All</span>
          <ArrowRight size={14} />
        </Link>
      </div>

      {loading ? (
        <div className="flex gap-4 pb-2 overflow-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <div 
              key={i} 
              className="w-[140px] sm:w-[170px] md:w-[190px] shrink-0 animate-pulse bg-[#181818] border border-white/[0.05] rounded-[18px] aspect-[9/13]" 
            />
          ))}
        </div>
      ) : (
        <div className="relative">
          {showLeftArrow && (
            <button
              onClick={() => scroll('left')}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-30 bg-[#111111]/90 hover:bg-[#181818] text-white p-2.5 rounded-full border border-white/10 opacity-0 group-hover:opacity-100 transition-all duration-300 shadow-xl cursor-pointer"
            >
              <ChevronLeft size={18} />
            </button>
          )}
          {showRightArrow && (
            <button
              onClick={() => scroll('right')}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-30 bg-[#111111]/90 hover:bg-[#181818] text-white p-2.5 rounded-full border border-white/10 opacity-0 group-hover:opacity-100 transition-all duration-300 shadow-xl cursor-pointer"
            >
              <ChevronRight size={18} />
            </button>
          )}

          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="flex gap-3.5 md:gap-4 overflow-x-auto scrollbar-none scroll-smooth pb-2 touch-pan-x"
          >
            {data.map((anime) => (
              <div
                key={anime.id}
                className="w-[140px] sm:w-[170px] md:w-[190px] shrink-0"
              >
                <AnimeCard anime={anime} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function Home() {
  const [loading, setLoading] = useState(true);
  const [trending, setTrending] = useState<Anime[]>([]);
  const [top10, setTop10] = useState<Anime[]>([]);
  const [alreadyShownIds, setAlreadyShownIds] = useState<Set<string>>(new Set());
  const [dbSections, setDbSections] = useState<any[]>([]);

  const isCwMovedRef = useRef(false);
  const cwStartPosRef = useRef({ x: 0, y: 0 });

  const handleCwTouchStart = (e: React.TouchEvent) => {
    if (e.touches && e.touches[0]) {
      cwStartPosRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      isCwMovedRef.current = false;
    }
  };

  const handleCwTouchMove = (e: React.TouchEvent) => {
    if (e.touches && e.touches[0]) {
      const dx = Math.abs(e.touches[0].clientX - cwStartPosRef.current.x);
      const dy = Math.abs(e.touches[0].clientY - cwStartPosRef.current.y);
      if (dx > 6 || dy > 6) {
        isCwMovedRef.current = true;
      }
    }
  };

  const handleCwClick = (e: React.MouseEvent) => {
    if (isCwMovedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      isCwMovedRef.current = false;
    }
  };

  // Infinite Catalog States
  const [catalogItems, setCatalogItems] = useState<Anime[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [hasMoreCatalog, setHasMoreCatalog] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [catalogSearch, setCatalogSearch] = useState('');

  const catalogPageRef = useRef(1);
  const isFetchingRef = useRef(false);
  const catalogShownIdsRef = useRef<Set<string>>(new Set());
  const consecutiveEmptyPagesRef = useRef(0);

  const sentinelRef = useRef<HTMLDivElement>(null);

  const { watchHistory } = useAppStore();
  const continueWatchingList = Object.values(watchHistory || {})
    .sort((a: any, b: any) => b.updatedAt - a.updatedAt)
    .slice(0, 6);

  const handleDataLoaded = useCallback((ids: string[]) => {
    if (!ids || ids.length === 0) return;
    setAlreadyShownIds(prev => {
      let hasNew = false;
      for (const id of ids) {
        if (!prev.has(id)) {
          hasNew = true;
          break;
        }
      }
      if (!hasNew) return prev;
      const next = new Set(prev);
      ids.forEach(id => next.add(id));
      return next;
    });
  }, []);

  useEffect(() => {
    let active = true;
    
    const loadHeroAndMeta = async () => {
      try {
        const homeData = await api.home(true);
        if (active && homeData) {
          const trendList = (homeData.data?.trending || []).map(mapAnime).filter(a => !isBrokenAnime(a));
          setTrending(trendList);

          const popular = (homeData.data?.mostPopular || []).map(mapAnime).filter(a => !isBrokenAnime(a));
          setTop10(popular.slice(0, 10));

          if (homeData.dynamicSections) {
            const activeDbSections = homeData.dynamicSections.filter(
              (sec: any) => sec.status === 'active' && sec.visible !== false
            );
            setDbSections(activeDbSections);
          }
        }
      } catch (e) {
        console.error("Failed to load hero banner spotlight:", e);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadHeroAndMeta();

    const sectionsRef = ref(db, 'homepageSections');
    const unsubSec = onValue(sectionsRef, (snap) => {
      if (active && snap.exists()) {
        const raw = Object.values(snap.val()) as any[];
        const activeDbSections = raw
          .filter((sec: any) => sec.status === 'active' && sec.visible !== false)
          .sort((a: any, b: any) => Number(a.displayOrder || 0) - Number(b.displayOrder || 0));
        setDbSections(activeDbSections);
      }
    });

    return () => { 
      active = false;
      unsubSec();
    };
  }, []);

  const loadNextCatalogPage = async () => {
    if (isFetchingRef.current || !hasMoreCatalog) return;
    isFetchingRef.current = true;
    setCatalogLoading(true);
    
    const pageToFetch = catalogPageRef.current;
    try {
      let keywordToSearch = catalogSearch.trim();
      let filterOpts: any = {};
      const normFilter = (activeFilter || '').toLowerCase().trim();
      if (['movie', 'movies', '4k movies'].includes(normFilter)) {
        filterOpts.type = 'MOVIE';
      } else if (['tv', 'series', 'tv series'].includes(normFilter)) {
        filterOpts.type = 'TV';
      } else if (activeFilter !== 'all') {
        keywordToSearch = activeFilter;
      }

      const res = await api.search(keywordToSearch, pageToFetch, filterOpts);
      if (res && res.data) {
        const mapped = res.data.map(mapAnime).filter(a => !isBrokenAnime(a));
        
        const uniqueIncoming = mapped.filter((item: Anime) => {
          const idStr = String(item.id);
          if (catalogShownIdsRef.current.has(idStr)) return false;
          return true;
        });

        if (uniqueIncoming.length > 0) {
          uniqueIncoming.forEach((x: Anime) => catalogShownIdsRef.current.add(String(x.id)));
          setCatalogItems(prev => [...prev, ...uniqueIncoming]);
          catalogPageRef.current = pageToFetch + 1;
          consecutiveEmptyPagesRef.current = 0;
        } else if (mapped.length === 0) {
          setHasMoreCatalog(false);
        } else {
          consecutiveEmptyPagesRef.current += 1;
          if (consecutiveEmptyPagesRef.current >= 3) {
            setHasMoreCatalog(false);
          } else {
            catalogPageRef.current = pageToFetch + 1;
            setTimeout(() => {
              loadNextCatalogPage();
            }, 100);
          }
        }
      } else {
        setHasMoreCatalog(false);
      }
    } catch (e) {
      console.error("Failed to fetch next catalog page:", e);
    } finally {
      isFetchingRef.current = false;
      setCatalogLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const delayDebounceFn = setTimeout(() => {
      if (!active) return;
      
      setCatalogItems([]);
      setHasMoreCatalog(true);
      catalogPageRef.current = 1;
      catalogShownIdsRef.current = new Set();
      consecutiveEmptyPagesRef.current = 0;
      isFetchingRef.current = false;
      
      const fetchPageOne = async () => {
        isFetchingRef.current = true;
        setCatalogLoading(true);
        try {
          let keywordToSearch = catalogSearch.trim();
          let filterOpts: any = {};
          const normFilter = (activeFilter || '').toLowerCase().trim();
          if (['movie', 'movies', '4k movies'].includes(normFilter)) {
            filterOpts.type = 'MOVIE';
          } else if (['tv', 'series', 'tv series'].includes(normFilter)) {
            filterOpts.type = 'TV';
          } else if (activeFilter !== 'all') {
            keywordToSearch = activeFilter;
          }
          
          let res = await api.search(keywordToSearch, 1, filterOpts);

          let retries = 3;
          const isDefaultParams = (!keywordToSearch || keywordToSearch.toLowerCase() === 'all' || keywordToSearch === '') && !filterOpts.type;
          while ((!res || !res.data || res.data.length === 0) && isDefaultParams && retries > 0) {
            await new Promise(r => setTimeout(r, 200));
            res = await api.search(keywordToSearch, 1, filterOpts);
            retries--;
          }

          if (active && res && res.data) {
            const mapped = res.data.map(mapAnime).filter(a => !isBrokenAnime(a));
            const uniqueIncoming = mapped.filter((item: Anime) => {
              const idStr = String(item.id);
              if (catalogShownIdsRef.current.has(idStr)) return false;
              return true;
            });
            
            uniqueIncoming.forEach((x: Anime) => catalogShownIdsRef.current.add(String(x.id)));
            setCatalogItems(uniqueIncoming);
            catalogPageRef.current = 2;
            setHasMoreCatalog(true);
          } else if (active) {
            setHasMoreCatalog(false);
          }
        } catch (e) {
          console.error("Failed to fetch initial catalog page:", e);
        } finally {
          if (active) {
            isFetchingRef.current = false;
            setCatalogLoading(false);
          }
        }
      };
      
      fetchPageOne();
    }, 400);

    return () => {
      active = false;
      clearTimeout(delayDebounceFn);
    };
  }, [activeFilter, catalogSearch]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !isFetchingRef.current && hasMoreCatalog) {
        loadNextCatalogPage();
      }
    }, { rootMargin: '400px' });

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMoreCatalog, activeFilter, catalogSearch, catalogItems.length]);

  if (loading && trending.length === 0) {
    return (
      <div className="pb-24 min-h-screen bg-[#050505]">
        <HeroBannerSkeleton />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 mt-4">
          <Top10RankedSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="pb-24 min-h-screen bg-[#0a0a12]">
      {/* Hero Banner */}
      <HeroBanner trending={trending.length > 0 ? trending : top10} />
      
      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 mt-6 relative z-10">
        
        {/* CONTINUE WATCHING */}
        {continueWatchingList.length > 0 && (
          <div className="py-4 border-b border-purple-500/20">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base md:text-lg font-bold text-white tracking-tight flex items-center gap-2 uppercase">
                <RotateCcw size={16} className="text-[#a855f7]" />
                <span>Continue Watching</span>
              </h2>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {continueWatchingList.map((item: any) => (
                <Link 
                  key={item.animeId} 
                  to={`/watch/${item.animeId}?ep=${item.episode}`}
                  onTouchStart={handleCwTouchStart}
                  onTouchMove={handleCwTouchMove}
                  onClick={handleCwClick}
                  className="flex gap-3.5 bg-[#120d2b] p-2.5 rounded-2xl border border-purple-500/20 hover:border-[#a855f7]/60 hover:shadow-[0_0_20px_rgba(168,85,247,0.35)] transition-all duration-300 group touch-action-manipulation shadow-md"
                >
                  <div className="w-16 h-20 relative overflow-hidden rounded-xl shrink-0 bg-[#0a0a12]">
                    <img 
                      src={item.animePoster || null} 
                      alt={item.animeTitle} 
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play fill="white" size={14} className="text-white" />
                    </div>
                  </div>
                  <div className="flex-1 flex flex-col justify-between py-1">
                    <div>
                      <h3 className="font-semibold text-xs sm:text-sm text-white line-clamp-1 group-hover:text-[#a855f7] transition-colors">{item.animeTitle}</h3>
                      <p className="text-[11px] text-zinc-400 mt-0.5">Episode {item.episode}</p>
                    </div>
                    <div className="w-full bg-[#0a0a12] rounded-full h-1">
                      <div 
                        className="bg-gradient-to-r from-[#1e3ec9] to-[#a855f7] h-1 rounded-full shadow-[0_0_8px_#a855f7]" 
                        style={{ width: item.duration > 0 ? `${(item.time / item.duration) * 100}%` : '40%' }}
                      />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* TOP 10 MOVIES TODAY */}
        <Top10Ranked animes={top10} />

        {/* DYNAMIC & CATEGORY TRACKS */}
        <div className="space-y-2">
          {dbSections.map((sec) => {
            const meta = STANDARD_SECTION_METADATA[sec.slug] || STANDARD_SECTION_METADATA[sec.id];
            const title = meta ? meta.title : `✨ ${sec.name}`;
            const link = meta ? meta.link : `/search?genre=${encodeURIComponent(sec.name)}`;
            const secSlug = sec.slug || sec.id;
            return (
              <LazyCategorySection
                key={secSlug}
                id={secSlug}
                title={title}
                link={link}
                initialData={sec.animes && sec.animes.length > 0 ? sec.animes : undefined}
                fetchFn={async () => {
                  const catAnimes = await api.category(secSlug, sec.name);
                  const explicitAnimes = sec.animes || [];
                  const combined = [...catAnimes, ...explicitAnimes];
                  return Array.from(new Map(combined.map(item => [String(item.id), item])).values());
                }}
                alreadyShownIds={alreadyShownIds}
                onDataLoaded={handleDataLoaded}
              />
            );
          })}

          {CATEGORIES_CONFIG.filter((cat) => {
            const dbSlugs = new Set(
              dbSections.map((sec) => (sec.slug || sec.id || sec.name || '').toLowerCase().replace(/[^a-z0-9]/g, ''))
            );
            const normCat = cat.id.toLowerCase().replace(/[^a-z0-9]/g, '');
            if (dbSlugs.has(normCat)) return false;
            return true;
          }).map((cat) => (
            <LazyCategorySection
              key={cat.id}
              id={cat.id}
              title={cat.title}
              link={cat.link}
              fetchFn={cat.fetch}
              alreadyShownIds={alreadyShownIds}
              onDataLoaded={handleDataLoaded}
            />
          ))}
        </div>

        {/* LUXURY FEATURES SECTION */}
        <div className="pt-12 pb-6 border-t border-purple-500/20">
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-xl md:text-2xl font-bold text-white tracking-wide uppercase flex items-center justify-center gap-2">
              <Film className="text-[#a855f7]" size={22} /> Why Choose <span className="text-white">AnOva Cinema</span>
            </h2>
            <p className="text-xs md:text-sm text-zinc-400 mt-2">
              Apple TV+ level luxury streaming experience with pristine audio and fast playback.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="p-6 rounded-2xl bg-[#120d2b] border border-purple-500/20 hover:border-[#a855f7]/50 hover:shadow-[0_0_20px_rgba(168,85,247,0.3)] transition-all duration-300 shadow-md">
              <div className="w-10 h-10 rounded-xl bg-[#0a0a12] border border-purple-500/30 flex items-center justify-center text-[#a855f7] mb-4 shadow-sm">
                <Zap size={20} />
              </div>
              <h3 className="font-semibold text-sm text-white">Ultra HD 4K Quality</h3>
              <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                Crystal clear high bitrate servers with zero buffering.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#120d2b] border border-purple-500/20 hover:border-[#a855f7]/50 hover:shadow-[0_0_20px_rgba(168,85,247,0.3)] transition-all duration-300 shadow-md">
              <div className="w-10 h-10 rounded-xl bg-[#0a0a12] border border-purple-500/30 flex items-center justify-center text-blue-400 mb-4 shadow-sm">
                <Volume2 size={20} />
              </div>
              <h3 className="font-semibold text-sm text-white">Spatial Dolby Audio</h3>
              <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                Immersive surround sound audio compatibility.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#120d2b] border border-purple-500/20 hover:border-[#a855f7]/50 hover:shadow-[0_0_20px_rgba(168,85,247,0.3)] transition-all duration-300 shadow-md">
              <div className="w-10 h-10 rounded-xl bg-[#0a0a12] border border-purple-500/30 flex items-center justify-center text-amber-300 mb-4 shadow-sm">
                <Star size={20} />
              </div>
              <h3 className="font-semibold text-sm text-white">Dual & Hindi Audio</h3>
              <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                Select between English Dub, Hindi Dub, and Original Sub.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#120d2b] border border-purple-500/20 hover:border-[#a855f7]/50 hover:shadow-[0_0_20px_rgba(168,85,247,0.3)] transition-all duration-300 shadow-md">
              <div className="w-10 h-10 rounded-xl bg-[#0a0a12] border border-purple-500/30 flex items-center justify-center text-[#a855f7] mb-4 shadow-sm">
                <ShieldCheck size={20} />
              </div>
              <h3 className="font-semibold text-sm text-white">Cross-Device Watchlist</h3>
              <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                Seamlessly resume playback across mobile and desktop.
              </p>
            </div>
          </div>
        </div>

        {/* ESTIMATED BROADCAST SCHEDULE */}
        <div className="pt-4 border-t border-purple-500/20">
          <EstimatedSchedule />
        </div>

        {/* MAIN CATALOG GRID */}
        <div id="explore-all-anime" className="pt-10 border-t border-purple-500/20 relative">
          <div className="relative z-10">
            <div className="mb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 px-1">
              <div>
                <h2 className="text-lg md:text-xl font-bold text-white tracking-tight flex items-center gap-2 uppercase">
                  <Grid size={18} className="text-[#a855f7]" />
                  Explore Catalog
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Complete collection of movies, series, and anime titles
                </p>
              </div>

              {/* Integrated search input */}
              <div className="relative w-full md:w-72 flex items-center">
                <SearchIcon className="absolute left-3.5 text-zinc-400" size={15} />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Filter catalog..."
                  className="w-full bg-[#120d2b] border border-purple-500/20 focus:border-[#a855f7] rounded-xl py-2 pl-9 pr-8 text-xs text-white placeholder:text-zinc-500 focus:outline-none transition-colors"
                />
                {catalogSearch && (
                  <button
                    onClick={() => setCatalogSearch('')}
                    className="absolute right-3 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Filter Pills */}
            <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
              {[
                { id: 'all', label: 'All Catalog' },
                { id: 'Movie', label: 'Movies' },
                { id: 'TV', label: 'TV Series' },
                { id: 'Action', label: 'Action' },
                { id: 'Adventure', label: 'Adventure' },
                { id: 'Romance', label: 'Romance' },
                { id: 'Comedy', label: 'Comedy' },
                { id: 'Fantasy', label: 'Sci-Fi & Fantasy' },
                { id: 'Horror', label: 'Horror' }
              ].map((pill) => {
                const isActive = activeFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    onClick={() => setActiveFilter(pill.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider border whitespace-nowrap transition-all cursor-pointer ${
                      isActive
                        ? 'btn-primary text-white shadow-lg shadow-purple-950/40'
                        : 'bg-[#120d2b] hover:bg-[#1e1347] text-zinc-400 hover:text-white border-purple-500/20'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            {/* High-density grid */}
            {catalogItems.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {catalogItems.map((anime) => (
                  <AnimeCard key={anime.id} anime={anime} />
                ))}
              </div>
            ) : (
              !catalogLoading && (
                <div className="text-center py-12 bg-[#120d2b] border border-purple-500/20 rounded-2xl max-w-md mx-auto p-6">
                  <p className="text-sm text-white font-medium mb-1">No matching titles found</p>
                  <p className="text-xs text-zinc-400">Try searching another keyword or clearing filters.</p>
                </div>
              )
            )}

            {/* Loading sentinel and indicators */}
            <div ref={sentinelRef} className="pt-8 pb-4 flex flex-col items-center justify-center gap-3">
              {catalogLoading && (
                <div className="flex flex-col items-center justify-center py-4 gap-2">
                  <div className="w-6 h-6 rounded-full border-2 border-white/20 border-t-[#a855f7] animate-spin" />
                  <p className="text-zinc-400 text-xs font-medium uppercase tracking-widest animate-pulse">Loading...</p>
                </div>
              )}

              {!hasMoreCatalog && catalogItems.length > 0 && (
                <div className="flex items-center gap-2 text-zinc-400 text-xs font-medium uppercase tracking-widest mt-2 bg-[#120d2b] border border-purple-500/20 px-4 py-2 rounded-xl">
                  ✓ Entire catalog loaded
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
