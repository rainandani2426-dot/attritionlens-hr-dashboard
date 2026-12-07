import React from 'react';

interface BrandMarkProps {
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'w-7 h-7' }) => {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="lensGradOuter" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2dd4bf" />
          <stop offset="50%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
        <linearGradient id="lensGradCore" x1="11" y1="11" x2="25" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5eead4" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#818cf8" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <rect
        x="2"
        y="2"
        width="32"
        height="32"
        rx="9"
        fill="rgba(15, 23, 42, 0.85)"
        stroke="url(#lensGradOuter)"
        strokeWidth="1.5"
      />
      <circle
        cx="18"
        cy="18"
        r="9.25"
        stroke="url(#lensGradOuter)"
        strokeWidth="1.5"
        strokeOpacity="0.8"
      />
      <path
        d="M18 8.75C23.1086 8.75 27.25 12.8914 27.25 18"
        stroke="#2dd4bf"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="18" cy="18" r="4.25" fill="url(#lensGradCore)" />
    </svg>
  );
};
