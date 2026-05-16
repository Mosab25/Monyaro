import { useState } from 'react';

export default function MonyaroLogo({ size = 'md' }) {
  const [failed, setFailed] = useState(false);
  const isLarge = size === 'lg';
  const dimensions = size === 'lg' ? 'h-20 w-20' : size === 'sm' ? 'h-10 w-10' : 'h-12 w-12';

  return (
    <span className={`monyaro-logo flex shrink-0 items-center justify-center ${dimensions}`}>
      {!failed ? (
        <img
          src="/logo.png"
          alt="Monyaro Logo"
          className={`monyaro-logo-image ${isLarge ? 'logo-large' : 'logo-compact'}`}
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="text-lg font-black text-white">M</span>
      )}
    </span>
  );
}
