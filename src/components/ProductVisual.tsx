import { useState } from 'react';

interface ProductVisualProps {
  imageUrl?: string | null;
  visualKey: string;
  alt: string;
  className?: string;
}

function StudioIllustration({ visualKey }: { visualKey: string }) {
  switch (visualKey) {
    case 'keyboard':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
          <rect width="400" height="300" fill="#EFF2F6" />
          <ellipse cx="200" cy="212" rx="145" ry="18" fill="#263B55" fillOpacity="0.09" />
          <g transform="translate(56, 108) rotate(-4 144 50)">
            <rect x="0" y="10" width="288" height="92" rx="12" fill="#1D2E43" />
            <rect x="0" y="0" width="288" height="88" rx="12" fill="#263B55" />
            <rect x="14" y="12" width="260" height="64" rx="6" fill="#E5E9EF" />
            {Array.from({ length: 12 }).map((_, i) => (
              <rect
                key={`r1-${i}`}
                x={20 + i * 21}
                y={18}
                width={17}
                height={14}
                rx={3}
                fill={i === 11 ? '#D4A373' : '#FFFFFF'}
              />
            ))}
            {Array.from({ length: 11 }).map((_, i) => (
              <rect
                key={`r2-${i}`}
                x={26 + i * 21.5}
                y={36}
                width={17}
                height={14}
                rx={3}
                fill={i === 0 ? '#52796F' : '#FFFFFF'}
              />
            ))}
            <rect x={22} y={54} width={44} height={14} rx={3} fill="#D9E0E8" />
            <rect x={72} y={54} width={126} height={14} rx={3} fill="#FFFFFF" />
            <rect x={204} y={54} width={64} height={14} rx={3} fill="#D4A373" />
          </g>
        </svg>
      );
    case 'charger':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
          <rect width="400" height="300" fill="#EFF2F6" />
          <ellipse cx="200" cy="238" rx="108" ry="16" fill="#263B55" fillOpacity="0.1" />
          <rect x="112" y="210" width="176" height="24" rx="12" fill="#263B55" />
          <rect x="122" y="204" width="156" height="12" rx="6" fill="#3A506D" />
          <path d="M188 206 L196 108 L210 108 L206 206 Z" fill="#C4CCD6" />
          <circle cx="200" cy="112" r="46" fill="#263B55" />
          <circle cx="200" cy="112" r="38" fill="#FFFFFF" fillOpacity="0.08" stroke="#D4A373" strokeWidth="3" />
          <circle cx="200" cy="112" r="14" fill="none" stroke="#D4A373" strokeWidth="2.5" />
          <rect x="234" y="196" width="38" height="10" rx="5" fill="#52796F" />
        </svg>
      );
    case 'earbuds':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
          <rect width="400" height="300" fill="#EEF1F5" />
          <ellipse cx="200" cy="230" rx="92" ry="14" fill="#263B55" fillOpacity="0.09" />
          <rect x="126" y="114" width="148" height="110" rx="46" fill="#263B55" />
          <path d="M126 154 H274" stroke="#1B2B40" strokeWidth="3" />
          <circle cx="200" cy="176" r="4" fill="#D4A373" />
          <circle cx="176" cy="106" r="24" fill="#FFFFFF" stroke="#D5DCE4" strokeWidth="2" />
          <rect x="169" y="118" width="14" height="34" rx="7" fill="#FFFFFF" stroke="#D5DCE4" strokeWidth="2" />
          <circle cx="224" cy="106" r="24" fill="#FFFFFF" stroke="#D5DCE4" strokeWidth="2" />
          <rect x="217" y="118" width="14" height="34" rx="7" fill="#FFFFFF" stroke="#D5DCE4" strokeWidth="2" />
          <circle cx="172" cy="104" r="6" fill="#263B55" fillOpacity="0.2" />
          <circle cx="228" cy="104" r="6" fill="#263B55" fillOpacity="0.2" />
        </svg>
      );
    case 'sweater':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
          <rect width="400" height="300" fill="#F0F2F5" />
          <ellipse cx="200" cy="240" rx="108" ry="14" fill="#263B55" fillOpacity="0.09" />
          <path
            d="M150 64 Q200 84 250 64 L318 112 L292 146 L262 128 L262 232 L138 232 L138 128 L108 146 L82 112 Z"
            fill="#263B55"
          />
          <path d="M156 64 Q200 94 244 64" fill="none" stroke="#1B2A3E" strokeWidth="9" strokeLinecap="round" />
          <rect x="138" y="218" width="124" height="14" rx="3" fill="#1D2E43" />
          <path d="M84 114 L108 146" stroke="#1D2E43" strokeWidth="6" />
          <path d="M316 114 L292 146" stroke="#1D2E43" strokeWidth="6" />
          <line x1="158" y1="110" x2="158" y2="210" stroke="#FFFFFF" strokeOpacity="0.07" strokeWidth="2" />
          <line x1="242" y1="110" x2="242" y2="210" stroke="#FFFFFF" strokeOpacity="0.07" strokeWidth="2" />
        </svg>
      );
    case 'overshirt':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
          <rect width="400" height="300" fill="#EFF2F3" />
          <ellipse cx="200" cy="242" rx="104" ry="14" fill="#263B55" fillOpacity="0.08" />
          <path
            d="M152 62 L200 78 L248 62 L314 108 L290 144 L258 124 L258 236 L142 236 L142 124 L110 144 L86 108 Z"
            fill="#52796F"
          />
          <path d="M152 62 L200 100 L176 112 L144 82 Z" fill="#43665D" />
          <path d="M248 62 L200 100 L224 112 L256 82 Z" fill="#43665D" />
          <line x1="200" y1="100" x2="200" y2="236" stroke="#3B5B53" strokeWidth="2" />
          {[122, 148, 174, 200].map((y) => (
            <circle key={y} cx="200" cy={y} r="3.5" fill="#D4A373" />
          ))}
          <rect x="155" y="132" width="32" height="34" rx="2" fill="#486B62" />
          <rect x="213" y="132" width="32" height="34" rx="2" fill="#486B62" />
        </svg>
      );
    case 'scarf':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
          <rect width="400" height="300" fill="#F2F0EC" />
          <ellipse cx="200" cy="240" rx="108" ry="14" fill="#263B55" fillOpacity="0.08" />
          <rect x="112" y="132" width="176" height="58" rx="16" fill="#D4A373" />
          <rect x="112" y="88" width="176" height="58" rx="16" fill="#C6925E" />
          <path d="M138 144 V228 H186 V144 Z" fill="#D4A373" />
          <path d="M220 144 V212 H268 V144 Z" fill="#B88350" />
          {[142, 152, 162, 172, 182].map((x) => (
            <line key={x} x1={x} y1="228" x2={x} y2="244" stroke="#C6925E" strokeWidth="2.5" strokeLinecap="round" />
          ))}
          {[126, 154, 182, 210, 238, 266].map((x) => (
            <line key={`f-${x}`} x1={x} y1="88" x2={x} y2="146" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1.5" />
          ))}
        </svg>
      );
    case 'vase':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
          <rect width="400" height="300" fill="#F1F3F6" />
          <ellipse cx="200" cy="236" rx="112" ry="15" fill="#263B55" fillOpacity="0.08" />
          <path
            d="M150 232 C126 232 118 190 132 152 C142 126 150 112 150 84 H182 C182 112 190 126 200 152 C214 190 206 232 182 232 Z"
            fill="#FFFFFF"
            stroke="#DCE2E9"
            strokeWidth="2"
          />
          <ellipse cx="166" cy="84" rx="16" ry="4" fill="#E3E7EC" />
          <path
            d="M226 232 C206 232 200 202 210 176 C218 158 224 146 224 128 H258 C258 146 264 158 272 176 C282 202 276 232 256 232 Z"
            fill="#52796F"
          />
          <ellipse cx="241" cy="128" rx="17" ry="4.5" fill="#3B5C54" />
        </svg>
      );
    case 'throw':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
          <rect width="400" height="300" fill="#EFF2F5" />
          <ellipse cx="200" cy="236" rx="118" ry="14" fill="#263B55" fillOpacity="0.09" />
          <rect x="92" y="168" width="216" height="58" rx="14" fill="#DCE2EA" />
          <rect x="102" y="124" width="196" height="54" rx="14" fill="#E8ECF2" />
          <rect x="114" y="84" width="172" height="48" rx="12" fill="#FFFFFF" />
          <rect x="92" y="180" width="216" height="8" fill="#52796F" fillOpacity="0.22" />
          <rect x="102" y="136" width="196" height="8" fill="#263B55" fillOpacity="0.16" />
          <rect x="114" y="96" width="172" height="8" fill="#D4A373" fillOpacity="0.4" />
        </svg>
      );
    case 'carafe':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
          <rect width="400" height="300" fill="#F0F2F5" />
          <ellipse cx="200" cy="238" rx="84" ry="14" fill="#263B55" fillOpacity="0.09" />
          <path d="M164 62 H236 L216 122 H184 Z" fill="#DDE5EC" fillOpacity="0.8" stroke="#9AA8B7" strokeWidth="2" />
          <path d="M180 122 H220 L256 218 C259 227 252 234 242 234 H158 C148 234 141 227 144 218 Z" fill="#FFFFFF" fillOpacity="0.85" stroke="#9AA8B7" strokeWidth="2" />
          <path d="M150 202 H250 L255 218 C258 226 251 233 242 233 H158 C149 233 142 226 145 218 Z" fill="#263B55" fillOpacity="0.85" />
          <rect x="171" y="122" width="58" height="28" rx="5" fill="#D4A373" />
          <line x1="171" y1="136" x2="229" y2="136" stroke="#263B55" strokeWidth="2" />
        </svg>
      );
    case 'tote':
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
          <rect width="400" height="300" fill="#F2F0EC" />
          <ellipse cx="200" cy="240" rx="92" ry="14" fill="#263B55" fillOpacity="0.1" />
          <path d="M160 118 C160 54 240 54 240 118" fill="none" stroke="#8C5D36" strokeWidth="11" strokeLinecap="round" />
          <path d="M118 110 H282 L268 234 H132 Z" fill="#D4A373" />
          <path d="M118 110 H282 L279 128 H121 Z" fill="#BA8756" />
          <circle cx="200" cy="144" r="5" fill="#263B55" />
          <line x1="138" y1="114" x2="148" y2="230" stroke="#A67647" strokeWidth="1.5" strokeDasharray="4 4" />
          <line x1="262" y1="114" x2="252" y2="230" stroke="#A67647" strokeWidth="1.5" strokeDasharray="4 4" />
        </svg>
      );
    case 'wallet':
    default:
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
          <rect width="400" height="300" fill="#EFF2F6" />
          <ellipse cx="200" cy="216" rx="108" ry="14" fill="#263B55" fillOpacity="0.1" />
          <g transform="translate(96, 98) rotate(-5 104 60)">
            <rect x="14" y="-8" width="176" height="90" rx="10" fill="#D4A373" />
            <rect x="0" y="10" width="208" height="106" rx="14" fill="#263B55" />
            <rect x="10" y="20" width="188" height="86" rx="10" fill="none" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="5 4" />
            <line x1="104" y1="10" x2="104" y2="116" stroke="#19283B" strokeWidth="2.5" />
          </g>
        </svg>
      );
  }
}

export function ProductVisual({ imageUrl, visualKey, alt, className = '' }: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div className={`w-full h-full flex items-center justify-center bg-[#EFF2F6] ${className}`}>
      <StudioIllustration visualKey={visualKey} />
    </div>
  );
}
