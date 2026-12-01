import React from 'react';

export const Skeleton: React.FC<{ className?: string }> = ({ className = 'h-4 w-full' }) => (
  <div className={`animate-pulse rounded-md bg-slate-800/80 ${className}`} aria-hidden="true" />
);

export const BoardSkeleton: React.FC = () => (
  <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4" aria-label="Loading board">
    {Array.from({ length: 5 }).map((_, colIdx) => (
      <div
        key={colIdx}
        className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 space-y-3"
      >
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
      </div>
    ))}
  </div>
);
