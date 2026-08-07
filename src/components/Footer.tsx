import React from 'react';
import { Film, Heart } from 'lucide-react';

export function Footer() {
  return (
    <footer className="relative w-full border-t border-purple-500/20 bg-[#0a0a12] pt-10 pb-10 px-4 z-10 text-center">
      <div className="max-w-5xl mx-auto flex flex-col items-center justify-center gap-5">
        
        {/* Brand Logo */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-[#120d2b] border border-purple-500/30 text-white shadow-[0_0_15px_rgba(168,85,247,0.2)]">
              <Film size={18} className="text-[#a855f7]" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-white">
              AnOva <span className="gradient-text">CINEMA</span>
            </span>
          </div>
          <p className="text-xs text-zinc-400 max-w-sm">
            Luxury streaming platform. Watch movies, series, and anime in 4K Ultra HD.
          </p>
        </div>

        {/* Links */}
        <div className="flex flex-wrap justify-center items-center gap-5 text-xs text-zinc-400 font-medium">
          <a href="/home" className="hover:text-[#a855f7] transition-colors">Home</a>
          <a href="/search?type=MOVIE" className="hover:text-[#a855f7] transition-colors">4K Movies</a>
          <a href="/search?type=TV" className="hover:text-[#a855f7] transition-colors">TV Series</a>
          <a href="/search?sort=popularity" className="hover:text-[#a855f7] transition-colors">Popular</a>
          <a href="/profile" className="hover:text-[#a855f7] transition-colors">Watchlist</a>
        </div>

        {/* Copyright */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 text-xs text-zinc-500 border-t border-purple-500/10 pt-5 w-full">
          <p>
            &copy; {new Date().getFullYear()} <span className="text-zinc-300 font-semibold">AnOva Cinema</span>. All rights reserved.
          </p>
          <span className="hidden sm:inline text-zinc-700">•</span>
          <p className="flex items-center gap-1 text-zinc-400">
            <span>Crafted for true cinema lovers</span>
            <Heart size={12} className="text-[#a855f7] fill-[#a855f7]" />
          </p>
        </div>

      </div>
    </footer>
  );
}

