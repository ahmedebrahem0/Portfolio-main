/**
 * Project screenshots are pre-optimized into /images/opt/<slug>-{480,960,1600}.webp.
 * Data files reference the 960w variant; this derives the full srcset from it.
 */
export function responsiveImage(src: string, sizes: string) {
  const match = src.match(/^(.*)-960\.webp$/);
  if (!match) return { src };
  const base = match[1];
  return {
    src,
    srcSet: `${base}-480.webp 480w, ${base}-960.webp 960w, ${base}-1600.webp 1600w`,
    sizes,
  };
}
