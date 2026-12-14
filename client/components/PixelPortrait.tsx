import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { useTranslation } from "@/i18n";

const SOURCE = "/images/opt/portrait-800.webp";
const SOURCE_SET = "/images/opt/portrait-560.webp 560w, /images/opt/portrait-800.webp 800w";
// Same 1254x1254 framing as SOURCE, revealed under the pointer as an "x-ray" spotlight.
// Head was scaled 0.9x and re-positioned so the eyes, glasses and mouth sit on SOURCE's.
const ROBOT_SOURCE = "/images/opt/portrait-robot-800.webp";
const ROBOT_SOURCE_SET = "/images/opt/portrait-robot-560.webp 560w, /images/opt/portrait-robot-800.webp 800w";
const PORTRAIT_SIZES = "(max-width: 799px) 400px, 530px";
const COLUMNS = 6;
const ROWS = 8;
const TILE_DURATION_MS = 720;
const tiles = Array.from({ length: COLUMNS * ROWS }, (_, index) => {
  const row = Math.floor(index / COLUMNS);
  const col = index % COLUMNS;
  // Reveal one column at a time from right to left, with only subtle vertical variation.
  const delay = (COLUMNS - 1 - col) * 295 + row * 18 + ((row * 7 + col * 11) % 5) * 6;
  return { index, row, col, delay };
});
const REVEAL_DURATION_MS = Math.max(...tiles.map(({ delay }) => delay)) + TILE_DURATION_MS;

type PixelPortraitProps = { motionDisabled: boolean };

export function PixelPortrait({ motionDisabled }: PixelPortraitProps) {
  const { locale } = useTranslation();
  const [phase, setPhase] = useState<"idle" | "revealing" | "done">("idle");
  const [imageLoaded, setImageLoaded] = useState(false);
  // Tiles reuse whichever srcset candidate the browser picked, so no second download.
  const [loadedSource, setLoadedSource] = useState(SOURCE);
  const [inView, setInView] = useState(false);
  const portraitRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!portraitRef.current) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const revealThreshold = window.matchMedia("(max-width: 799px)").matches ? 0.68 : 0.3;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= revealThreshold) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: revealThreshold },
    );
    observer.observe(portraitRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (motionDisabled) {
      setPhase("done");
      return;
    }
    if (!imageLoaded || !inView || phase !== "idle") return;
    setPhase("revealing");
  }, [motionDisabled, imageLoaded, inView, phase]);

  useEffect(() => {
    if (phase !== "revealing") return;
    const timer = setTimeout(() => setPhase("done"), REVEAL_DURATION_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  // X-ray reveal: only after the pixel intro finishes, so the two effects never overlap.
  const xrayEnabled = phase === "done";
  const frameRef = useRef(0);
  const pointRef = useRef({ x: 0, y: 0 });

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  const moveXray = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = portraitRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    pointRef.current = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    if (frameRef.current) return;
    // Write CSS variables directly (no React state) at most once per frame.
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0;
      el.style.setProperty("--pf-xray-x", `${pointRef.current.x}px`);
      el.style.setProperty("--pf-xray-y", `${pointRef.current.y}px`);
    });
  };

  const showXray = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!xrayEnabled) return;
    moveXray(event);
    portraitRef.current?.classList.add("is-xray");
  };

  const hideXray = () => portraitRef.current?.classList.remove("is-xray");

  return (
    <div
      ref={portraitRef}
      className={`pf-pixel-portrait${phase !== "done" && !motionDisabled ? " is-pixelating" : ""}${phase === "revealing" && !motionDisabled ? " is-revealing" : ""}`}
      onPointerEnter={(event) => event.pointerType === "mouse" && showXray(event)}
      onPointerDown={(event) => event.pointerType !== "mouse" && showXray(event)}
      onPointerMove={(event) => {
        if (!xrayEnabled) return;
        // Pointer may already be resting on the portrait when the intro finishes.
        if (event.pointerType === "mouse") showXray(event);
        else moveXray(event);
      }}
      onPointerLeave={hideXray}
      onPointerUp={(event) => event.pointerType !== "mouse" && hideXray()}
      onPointerCancel={hideXray}
    >
      <img
        className="pf-pixel-portrait-image"
        src={SOURCE}
        srcSet={SOURCE_SET}
        sizes={PORTRAIT_SIZES}
        alt={locale === "ar" ? "أحمد إبراهيم" : "Ahmed Ebrahem"}
        width="960"
        height="1280"
        fetchPriority="high"
        onLoad={(event) => {
          setLoadedSource(event.currentTarget.currentSrc || SOURCE);
          setImageLoaded(true);
        }}
      />
      {xrayEnabled && (
        <img
          className="pf-pixel-portrait-robot"
          src={ROBOT_SOURCE}
          srcSet={ROBOT_SOURCE_SET}
          sizes={PORTRAIT_SIZES}
          alt=""
          aria-hidden="true"
          width="960"
          height="1280"
          fetchPriority="low"
          decoding="async"
          draggable={false}
        />
      )}
      {phase === "revealing" && !motionDisabled && (
        <div className="pf-pixel-portrait-grid" aria-hidden="true">
          {tiles.map(({ index, row, col, delay }) => (
            <span
              className="pf-pixel-portrait-tile"
              key={index}
              style={{
                "--pixel-row": row,
                "--pixel-col": col,
                "--pixel-delay": `${delay}ms`,
              } as CSSProperties}
            >
              <img src={loadedSource} alt="" draggable={false} />
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
