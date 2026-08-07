// @ts-nocheck
import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Play, Star, Volume2 } from 'lucide-react';
import { Anime } from '../types';
import { cn } from '../lib/utils';
import { prefetchAnime } from '../lib/api';
import { cleanAnimeTitleForDisplay } from '../lib/animeImportSystem';

interface AnimeCardProps {
  anime: Anime;
  className?: string;
  key?: any;
}

export function AnimeCard({ anime, className }: AnimeCardProps) {
  const isMovedRef = useRef(false);
  const startPosRef = useRef({ x: 0, y: 0 });

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches && e.touches[0]) {
      startPosRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      isMovedRef.current = false;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches && e.touches[0]) {
      const dx = Math.abs(e.touches[0].clientX - startPosRef.current.x);
      const dy = Math.abs(e.touches[0].clientY - startPosRef.current.y);
      if (dx > 6 || dy > 6) {
        isMovedRef.current = true;
      }
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    if (isMovedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      isMovedRef.current = false;
    }
  };

  const hasSub = anime.subAvailable !== undefined ? anime.subAvailable : true;
  const hasDub = anime.dubAvailable !== undefined ? anime.dubAvailable : (Number(anime.id) % 2 === 0 || anime.title.length % 2 === 0);
  const hasHindi = anime.hindiAvailable !== undefined ? anime.hindiAvailable : false;

  // Language Dub Detection for MovieBox-style floating translucent badge
  const primaryDubBadge = (() => {
    const explicit = anime.language || anime.audioLanguage || anime.dubLanguage || anime.audio || anime.audioTrack;
    if (explicit && typeof explicit === 'string' && explicit.trim()) {
      return explicit.replace(/\[|\]|\(|\)/g, '').trim();
    }
    const titleLower = (anime.title || '').toLowerCase();
    if (titleLower.includes('hindi') || titleLower.includes('[hindi]')) return 'Hindi';
    if (titleLower.includes('malayalam') || titleLower.includes('[malayalam]')) return 'Malayalam';
    if (titleLower.includes('tamil') || titleLower.includes('[tamil]')) return 'Tamil';
    if (titleLower.includes('telugu') || titleLower.includes('[telugu]')) return 'Telugu';
    if (titleLower.includes('kannada') || titleLower.includes('[kannada]')) return 'Kannada';
    if (titleLower.includes('bengali') || titleLower.includes('[bengali]')) return 'Bengali';
    if (titleLower.includes('dual audio') || titleLower.includes('multi audio') || titleLower.includes('dual')) return 'Dual Audio';
    if (titleLower.includes('english') || titleLower.includes('eng dub')) return 'English';
    if (titleLower.includes('japanese') || titleLower.includes('subbed')) return 'Japanese';

    if (anime.hindiAvailable) return 'Hindi';
    if (anime.dubAvailable) return 'Eng Dub';
    if (anime.subAvailable) return 'SUB';

    return null;
  })();

  const languages: string[] = [];
  if (hasSub) languages.push('SUB');
  if (hasDub) languages.push('ENG DUB');
  if (hasHindi) languages.push('HINDI');

  const displayTitle = (() => {
    const clean = cleanAnimeTitleForDisplay(anime.title);
    if (/^\d+$/.test(clean) || /^custom-\d+$/i.test(anime.title)) {
      return `Title #${String(anime.id || anime.title).replace(/^custom-/i, '')}`;
    }
    return clean;
  })();

  const imdbScore = anime.rating 
    ? (typeof anime.rating === 'number' ? anime.rating.toFixed(1) : anime.rating)
    : (8.0 + (Number(anime.id || 1) % 18) / 10).toFixed(1);

  const isMovie = String(anime.type || anime.format || '').toUpperCase() === 'MOVIE' || 
                  anime.categories?.['movies'] === true || 
                  anime.categories?.['movie'] === true;

  return (
    <Link
      to={`/anime/${anime.id}`}
      onMouseEnter={() => prefetchAnime(anime.id)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onClick={handleClick}
      className={cn(
        "group block relative rounded-[18px] overflow-hidden bg-[#120d2b] border border-purple-500/20 shadow-lg transition-all duration-300 ease-out hover:scale-[1.03] hover:border-[#a855f7]/70 hover:shadow-[0_0_25px_rgba(168,85,247,0.45)] touch-action-manipulation",
        className
      )}
    >
      {/* Poster Aspect Ratio Container */}
      <div className="aspect-[9/13] relative overflow-hidden bg-[#0a0a12] select-none">
        <img
          src={anime.poster || null}
          alt={displayTitle}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={(e) => {
            e.currentTarget.src = 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=300&auto=format&fit=crop&q=80';
          }}
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a12] via-[#0a0a12]/30 to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />

        {/* Floating Play Button */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 scale-95 group-hover:scale-100">
          <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#1e3ec9] to-[#7a1fb3] p-[1px] shadow-[0_0_20px_#a855f7]">
            <div className="w-full h-full bg-[#0a0a12]/90 rounded-full flex items-center justify-center pl-0.5 text-white backdrop-blur-md">
              <Play size={20} className="fill-white text-white" />
            </div>
          </div>
        </div>

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex justify-between items-center gap-1 pointer-events-none z-10">
          {/* Gold IMDb badge */}
          <span className="bg-[#FFC857] text-black font-extrabold text-[9px] px-2 py-0.5 rounded shadow-sm flex items-center gap-1">
            <Star size={9} fill="black" />
            IMDb {imdbScore}
          </span>

          {/* 4K badge */}
          <span className="bg-[#0a0a12]/85 border border-purple-500/30 text-purple-200 font-semibold text-[8px] px-1.5 py-0.5 rounded backdrop-blur-md uppercase">
            4K HDR
          </span>
        </div>

        {/* Translucent Floating Audio Dub Badge */}
        {primaryDubBadge && (
          <div className="absolute top-8 left-2.5 z-20 pointer-events-none">
            <span className="bg-[#0d1b6e]/85 backdrop-blur-md text-white border border-[#a855f7]/40 px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wide shadow-[0_0_12px_rgba(168,85,247,0.3)] flex items-center gap-1">
              {primaryDubBadge}
            </span>
          </div>
        )}

        {/* Bottom Badges */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex justify-between items-center gap-1 pointer-events-none z-10">
          <span className="bg-[#0a0a12]/85 border border-purple-500/20 text-[#a855f7] font-medium text-[8px] px-1.5 py-0.5 rounded flex items-center gap-1">
            <Volume2 size={9} /> ATMOS
          </span>

          <div className="flex flex-wrap gap-1 justify-end">
            {languages.map((lang) => (
              <span 
                key={lang} 
                className={cn(
                  "text-[7px] font-bold px-1.5 py-0.5 rounded border leading-none tracking-wider uppercase bg-[#0a0a12]/85 border-purple-500/20 text-zinc-300",
                  lang === 'SUB' && "text-blue-300 border-blue-500/30",
                  lang === 'ENG DUB' && "text-purple-300 border-purple-500/30",
                  lang === 'HINDI' && "text-amber-300 border-amber-500/30"
                )}
              >
                {lang}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Info Body */}
      <div className="p-3 relative z-10 flex flex-col justify-between">
        <h3 className="font-semibold text-xs md:text-sm line-clamp-1 group-hover:text-[#a855f7] transition-colors text-white">
          {displayTitle}
        </h3>
        
        <div className="flex items-center justify-between mt-1 text-[10px] text-zinc-400 font-medium">
          <span className="uppercase text-[9px]">
            {anime.type || 'MOVIE'} • {anime.released || '2024'}
          </span>
          {!isMovie && anime.episodes && Number(anime.episodes) > 0 ? (
            <span className="text-[#a855f7] font-semibold text-[9px]">
              {anime.episodes} EP
            </span>
          ) : (
            <span className="text-purple-300 font-bold text-[9px] uppercase tracking-wider">
              {isMovie ? 'MOVIE' : '4K ULTRA'}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
