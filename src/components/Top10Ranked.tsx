// @ts-nocheck
import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Anime } from '../types';
import { Star, Flame } from 'lucide-react';

export function Top10Ranked({ animes }: { animes: Anime[] }) {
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

  if (!animes || animes.length === 0) return null;
  
  const top10 = animes.slice(0, 10);

  return (
    <div className="py-6 overflow-hidden">
      <div className="px-4 sm:px-6 lg:px-8 mb-5 flex items-center justify-between">
        <h2 className="text-lg md:text-xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <Flame size={20} className="text-[#7EC8FF]" />
          <span>TOP 10 TODAY</span>
        </h2>
      </div>

      <div className="w-full overflow-x-auto scrollbar-none flex gap-8 px-4 sm:px-6 lg:px-8 pb-4 pt-1">
        {top10.map((anime, index) => {
          const rank = index + 1;
          const imdbScore = anime.rating || (8.2 + (10 - index) * 0.15).toFixed(1);

          return (
            <div 
              key={anime.id} 
              className="flex items-end shrink-0 relative w-[160px] sm:w-[190px] md:w-[220px] group select-none"
            >
              {/* Refined Rank Stroke Number */}
              <div 
                className="absolute -left-4 sm:-left-6 bottom-1 z-10 font-extrabold select-none pointer-events-none tracking-tighter leading-none"
                style={{
                  fontSize: '110px',
                  fontFamily: 'Inter, sans-serif',
                  WebkitTextStroke: '1.5px rgba(255, 255, 255, 0.25)',
                  color: '#050505',
                }}
              >
                {rank}
              </div>

              {/* Poster Card overlapping number */}
              <Link 
                to={`/anime/${anime.id}`}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onClick={handleClick}
                className="flex-1 aspect-[2/3] relative rounded-[18px] overflow-hidden bg-[#181818] border border-white/[0.08] shadow-xl transition-all duration-300 hover:-translate-y-1.5 hover:border-white/20 ml-10 sm:ml-14 touch-action-manipulation"
              >
                <div className="w-full h-full relative">
                  <img 
                    src={anime.poster || null} 
                    alt={anime.title} 
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=300&auto=format&fit=crop&q=80';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/20 to-transparent" />
                  
                  {/* Rating Badge */}
                  <div className="absolute top-2.5 right-2.5 bg-[#FFC857] text-black px-2 py-0.5 rounded text-[9px] font-extrabold flex items-center gap-1 shadow-sm">
                    <Star size={9} fill="black" />
                    {imdbScore}
                  </div>

                  {/* Title & Type */}
                  <div className="absolute bottom-3 left-3 right-3">
                    <p className="text-xs md:text-sm font-semibold text-white truncate">
                      {anime.title}
                    </p>
                    <p className="text-[9px] text-[#7EC8FF] font-medium tracking-wider mt-0.5 uppercase">
                      {anime.type || 'MOVIE'} • 4K ULTRA
                    </p>
                  </div>
                </div>
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
