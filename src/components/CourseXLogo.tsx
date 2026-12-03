import React from 'react';

export function CourseXLogo({ size = 32 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="coursexGrad" x1="4" y1="6" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="55%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#0B1124" stroke="url(#coursexGrad)" strokeWidth="1.75" />
        {/* Graduation cap top */}
        <path d="M20 7.5L30.5 12L20 16.5L9.5 12L20 7.5Z" fill="url(#coursexGrad)" />
        <path d="M11 13V17.5" stroke="#A855F7" strokeWidth="1.5" strokeLinecap="round" />
        {/* C arc & Play triangle */}
        <path
          d="M27.5 18.8C26.2 17.2 24.2 16.2 21.9 16.2C17.8 16.2 14.5 19.5 14.5 23.6C14.5 27.7 17.8 31 21.9 31C24.3 31 26.4 29.9 27.7 28.2"
          stroke="#F4F6FB"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path d="M20.2 20.5L26 23.6L20.2 26.7V20.5Z" fill="url(#coursexGrad)" />
      </svg>
      <span className="font-display text-lg font-extrabold tracking-tight text-white">
        Course<span className="bg-gradient-to-r from-[#38BDF8] to-[#A855F7] bg-clip-text text-transparent">X</span>
      </span>
    </span>
  );
}
