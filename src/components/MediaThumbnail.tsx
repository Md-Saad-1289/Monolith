import {Disc3, ListMusic} from 'lucide-react';
import {useEffect, useState} from 'react';
import {MediaType} from '../types/music';

interface MediaThumbnailProps {
  src?: string;
  alt: string;
  type: MediaType;
  className?: string;
  iconSize?: number;
}

export function MediaThumbnail({
  src,
  alt,
  type,
  className = '',
  iconSize = 20,
}: MediaThumbnailProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-neutral-200 to-neutral-300 dark:from-[#1E1E26] dark:to-[#121217] text-neutral-500 dark:text-neutral-400 select-none ${className}`}
        aria-label={alt}
      >
        {type === 'playlist' ? (
          <ListMusic size={iconSize} strokeWidth={1.75} />
        ) : (
          <Disc3 size={iconSize} strokeWidth={1.75} />
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`object-cover bg-neutral-200 dark:bg-[#18181E] ${className}`}
      loading="lazy"
    />
  );
}
