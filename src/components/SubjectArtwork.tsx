import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface SubjectArtworkProps {
  title: string;
  coverImage?: string;
  pattern: 'grid' | 'waves' | 'lattice' | 'compass';
  className?: string;
}

export function SubjectArtwork({
  title,
  coverImage,
  pattern,
  className = '',
}: SubjectArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (coverImage && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={coverImage}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  const bgByPattern = {
    grid: 'bg-slate-100 text-slate-700',
    waves: 'bg-stone-100 text-stone-700',
    lattice: 'bg-slate-100 text-blue-900',
    compass: 'bg-zinc-100 text-slate-800',
  }[pattern];

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${bgByPattern} ${className}`}
      aria-label={title}
    >
      <svg
        className="absolute inset-0 h-full w-full opacity-35"
        viewBox="0 0 400 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {pattern === 'waves' && (
          <g stroke="currentColor" strokeWidth="1.2">
            <path d="M-20 80 C 80 40, 180 120, 280 80 S 420 40, 440 80" />
            <path d="M-20 130 C 80 90, 180 170, 280 130 S 420 90, 440 130" />
            <path d="M-20 180 C 80 140, 180 220, 280 180 S 420 140, 440 180" />
            <path d="M-20 230 C 80 190, 180 270, 280 230 S 420 190, 440 230" />
          </g>
        )}
        {pattern === 'grid' && (
          <g stroke="currentColor" strokeWidth="1">
            <path d="M0 60 H400 M0 120 H400 M0 180 H400 M0 240 H400" />
            <path d="M80 0 V300 M160 0 V300 M240 0 V300 M320 0 V300" />
            <circle cx="240" cy="120" r="46" strokeWidth="1.5" />
            <circle cx="160" cy="180" r="24" strokeWidth="1.5" />
          </g>
        )}
        {pattern === 'lattice' && (
          <g stroke="currentColor" strokeWidth="1.1">
            <polygon points="200,35 280,150 200,265 120,150" />
            <polygon points="200,65 255,150 200,235 145,150" />
            <line x1="60" y1="150" x2="340" y2="150" />
            <line x1="200" y1="20" x2="200" y2="280" />
          </g>
        )}
        {pattern === 'compass' && (
          <g stroke="currentColor" strokeWidth="1.1">
            <circle cx="200" cy="150" r="90" />
            <circle cx="200" cy="150" r="55" />
            <line x1="80" y1="150" x2="320" y2="150" />
            <line x1="200" y1="30" x2="200" y2="270" />
          </g>
        )}
      </svg>
      <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-300/80 bg-white/90 text-slate-700 shadow-xs">
        <BookOpen className="h-5 w-5" />
      </div>
    </div>
  );
}
