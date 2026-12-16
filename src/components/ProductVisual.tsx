import { useState } from 'react';
import { VisualVariant } from '../types/store';

interface ProductVisualProps {
  name: string;
  brand: string;
  imageUrl?: string;
  visualVariant?: VisualVariant;
  className?: string;
}

function EditorialStudioSvg({ variant }: { variant?: VisualVariant }) {
  switch (variant) {
    case 'watch':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="stoneBg1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F5F3EE" />
              <stop offset="100%" stopColor="#E6E1D8" />
            </linearGradient>
          </defs>
          <rect width="320" height="240" fill="url(#stoneBg1)" />
          <ellipse cx="160" cy="204" rx="70" ry="12" fill="rgba(17,17,19,0.12)" />
          <rect x="136" y="28" width="48" height="44" rx="6" fill="#27272A" />
          <rect x="136" y="168" width="48" height="40" rx="6" fill="#27272A" />
          <circle cx="160" cy="120" r="56" fill="#18181B" stroke="#D4D4D8" strokeWidth="5" />
          <circle cx="160" cy="120" r="45" fill="#111113" />
          <circle cx="144" cy="120" r="11" fill="none" stroke="#52525B" strokeWidth="1.5" />
          <circle cx="176" cy="120" r="11" fill="none" stroke="#52525B" strokeWidth="1.5" />
          <line x1="160" y1="120" x2="160" y2="86" stroke="#FAFAFA" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="160" y1="120" x2="186" y2="132" stroke="#FF4D1C" strokeWidth="2" strokeLinecap="round" />
          <circle cx="160" cy="120" r="3.5" fill="#FF4D1C" />
          <rect x="216" y="112" width="8" height="16" rx="2" fill="#A1A1AA" />
        </svg>
      );
    case 'serum':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F3EFE8" />
          <rect x="64" y="178" width="192" height="32" rx="3" fill="#E3DDD1" />
          <ellipse cx="160" cy="178" rx="42" ry="7" fill="rgba(17,17,19,0.12)" />
          <rect x="132" y="96" width="56" height="82" rx="10" fill="#92400E" />
          <rect x="139" y="112" width="42" height="50" rx="2" fill="#FAFAFA" />
          <rect x="146" y="124" width="28" height="3" fill="#111113" />
          <rect x="146" y="133" width="20" height="2.5" fill="#FF4D1C" />
          <rect x="148" y="76" width="24" height="22" rx="2" fill="#18181B" />
          <rect x="152" y="50" width="16" height="28" rx="8" fill="#111113" />
        </svg>
      );
    case 'blazer':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#EFECE6" />
          <path d="M98 62 L134 44 L160 66 L186 44 L222 62 L240 162 L212 168 L202 108 L202 198 L118 198 L118 108 L108 168 L80 162 Z" fill="#18181B" />
          <path d="M134 44 L160 116 L186 44 L170 40 L160 68 L150 40 Z" fill="#27272A" />
          <circle cx="160" cy="136" r="3.5" fill="#FF4D1C" />
          <circle cx="160" cy="156" r="3.5" fill="#52525B" />
        </svg>
      );
    case 'jacket':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F2F0EB" />
          <path d="M104 58 L138 40 L182 40 L216 58 L244 154 L214 162 L198 106 L198 196 L122 196 L122 106 L106 162 L76 154 Z" fill="#FF4D1C" />
          <rect x="158" y="40" width="4" height="156" fill="#111113" />
          <rect x="134" y="114" width="16" height="3" fill="#111113" />
          <rect x="170" y="114" width="16" height="3" fill="#111113" />
        </svg>
      );
    case 'lamp':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F4F1EA" />
          <ellipse cx="160" cy="198" rx="56" ry="10" fill="rgba(17,17,19,0.1)" />
          <rect x="136" y="138" width="48" height="60" rx="4" fill="#D6CFC2" />
          <rect x="157" y="96" width="6" height="44" fill="#B48A4E" />
          <path d="M98 98 C98 58 222 58 222 98 Z" fill="#18181B" />
          <ellipse cx="160" cy="98" rx="62" ry="8" fill="#FDE68A" opacity="0.45" />
        </svg>
      );
    case 'sunglasses':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F3F0EA" />
          <ellipse cx="160" cy="176" rx="88" ry="10" fill="rgba(17,17,19,0.09)" />
          <rect x="74" y="92" width="74" height="54" rx="12" fill="#111113" />
          <rect x="172" y="92" width="74" height="54" rx="12" fill="#111113" />
          <rect x="82" y="99" width="58" height="40" rx="8" fill="#27272A" />
          <rect x="180" y="99" width="58" height="40" rx="8" fill="#27272A" />
          <rect x="146" y="106" width="28" height="8" rx="3" fill="#111113" />
          <line x1="88" y1="108" x2="108" y2="128" stroke="#FF4D1C" strokeWidth="2.5" opacity="0.7" />
          <line x1="186" y1="108" x2="206" y2="128" stroke="#FF4D1C" strokeWidth="2.5" opacity="0.7" />
        </svg>
      );
    case 'pendant':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#EFECE6" />
          <path d="M108 32 Q160 120 212 32" fill="none" stroke="#B45309" strokeWidth="3" />
          <circle cx="160" cy="96" r="5" fill="#D97706" />
          <rect x="142" y="104" width="36" height="62" rx="4" fill="#D97706" />
          <rect x="149" y="112" width="22" height="46" rx="2" fill="#F59E0B" opacity="0.55" />
          <circle cx="160" cy="135" r="4" fill="#111113" />
        </svg>
      );
    case 'keyboard':
    default:
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F1EFEA" />
          <rect x="52" y="84" width="216" height="84" rx="8" fill="#18181B" />
          <rect x="64" y="96" width="16" height="14" rx="2" fill="#FF4D1C" />
          <rect x="84" y="96" width="16" height="14" rx="2" fill="#3F3F46" />
          <rect x="104" y="96" width="16" height="14" rx="2" fill="#3F3F46" />
          <rect x="124" y="96" width="16" height="14" rx="2" fill="#3F3F46" />
          <rect x="144" y="96" width="16" height="14" rx="2" fill="#3F3F46" />
          <rect x="164" y="96" width="16" height="14" rx="2" fill="#3F3F46" />
          <rect x="184" y="96" width="16" height="14" rx="2" fill="#3F3F46" />
          <rect x="204" y="96" width="16" height="14" rx="2" fill="#3F3F46" />
          <rect x="224" y="96" width="32" height="14" rx="2" fill="#27272A" />
          <rect x="64" y="116" width="26" height="14" rx="2" fill="#27272A" />
          <rect x="94" y="116" width="124" height="14" rx="2" fill="#3F3F46" />
          <rect x="222" y="116" width="34" height="14" rx="2" fill="#27272A" />
          <rect x="64" y="136" width="42" height="14" rx="2" fill="#27272A" />
          <rect x="110" y="136" width="96" height="14" rx="2" fill="#D4D4D8" />
          <rect x="210" y="136" width="46" height="14" rx="2" fill="#27272A" />
        </svg>
      );
  }
}

export function ProductVisual({
  name,
  brand,
  imageUrl,
  visualVariant,
  className = '',
}: ProductVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (imageUrl && !imgError) {
    return (
      <img
        src={imageUrl}
        alt={`${brand} ${name}`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div className={`w-full h-full relative bg-[#F3F2EF] ${className}`}>
      <EditorialStudioSvg variant={visualVariant} />
    </div>
  );
}
