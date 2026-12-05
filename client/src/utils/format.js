const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

export const formatPrice = (n) => inr.format(Number(n) || 0).replace(/\.00$/, '');

export const formatDate = (d, withTime = false) =>
  d
    ? new Date(d).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        ...(withTime && { hour: '2-digit', minute: '2-digit' }),
      })
    : '';

export const discountPercent = (price, mrp) => (mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0);

export const optionsLabel = (options = {}) =>
  Object.entries(options)
    .map(([k, v]) => `${k}: ${v}`)
    .join(' · ');

export const FALLBACK_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#eef2ff"/><path d="M150 170h100l-10 80a10 10 0 0 1-10 9h-60a10 10 0 0 1-10-9z" fill="#c7d2fe"/><path d="M175 170v-12a25 25 0 0 1 50 0v12" fill="none" stroke="#a5b4fc" stroke-width="8"/></svg>'
  );
