import { useState } from 'react';
import { FALLBACK_IMAGE } from '../../utils/format';

// <img> that swaps in a placeholder if the URL is broken (and recovers if src changes).
export default function SafeImage({ src, alt, className = '', ...rest }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const broken = !src || failedSrc === src;
  return (
    <img
      src={broken ? FALLBACK_IMAGE : src}
      alt={alt}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={className}
      {...rest}
    />
  );
}
