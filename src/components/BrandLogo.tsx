import React from 'react';

interface BrandLogoProps {
  variant?: 'dark' | 'light' | 'icon';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'dark',
  size = 'md',
  className = '',
}) => {
  const iconDim = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const titleSize = size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-xl' : 'text-base';
  const textColor = variant === 'light' ? 'text-[#101827]' : 'text-white';

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 select-none ${className}`}>
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDim} shrink-0`}
        aria-hidden="true"
      >
        <rect
          x="2"
          y="2"
          width="44"
          height="44"
          rx="10"
          fill={variant === 'light' ? '#101827' : '#172C49'}
          stroke="#C6A15B"
          strokeWidth="1.5"
        />
        {/* Scales of justice merged with minimal circuit nodes */}
        <path
          d="M24 10V36M16 36H32M13 17H35"
          stroke="#C6A15B"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M13 17L9 26H17L13 17ZM35 17L31 26H39L35 17Z"
          stroke="#C6A15B"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="10" r="2.2" fill="#E6C684" />
        <circle cx="13" cy="17" r="1.8" fill="#E6C684" />
        <circle cx="35" cy="17" r="1.8" fill="#E6C684" />
        <path
          d="M20 32H28"
          stroke="#E6C684"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>

      {variant !== 'icon' && (
        <span className={`font-display font-bold tracking-tight leading-none whitespace-nowrap ${titleSize} ${textColor}`}>
          JURÍDICO LEADS <span className="text-[#C6A15B]">AI</span>
        </span>
      )}
    </div>
  );
};
