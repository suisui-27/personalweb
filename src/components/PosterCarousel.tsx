import { useCallback, useEffect, useRef, useState } from "react";
import type { PosterItem } from "../data/types";

interface Props {
  items: Pick<PosterItem, "src" | "title" | "category">[];
}

export default function PosterCarousel({ items }: Props) {
  const imageCache = useRef(new Map<string, Promise<void>>());
  const latestRequest = useRef(0);
  const [index, setIndex] = useState(0);
  const [previousIndex, setPreviousIndex] = useState<number | null>(null);
  const [cycle, setCycle] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isPageVisible, setIsPageVisible] = useState(true);
  const current = items[index];
  const firstSource = items[0]?.src;
  const nextSource = items[(index + 1) % items.length]?.src;

  const loadImage = useCallback((src: string) => {
    const cached = imageCache.current.get(src);
    if (cached) return cached;

    const image = new Image();
    image.src = src;
    const decoded = image.decode().catch((error) => {
      imageCache.current.delete(src);
      throw error;
    });
    imageCache.current.set(src, decoded);
    return decoded;
  }, []);

  useEffect(() => {
    if (!firstSource) return;
    let active = true;
    void loadImage(firstSource).catch(() => {}).then(() => {
      if (active) setIsReady(true);
    });
    return () => { active = false; };
  }, [firstSource, loadImage]);

  useEffect(() => {
    if (isReady && nextSource && items.length > 1) {
      void loadImage(nextSource).catch(() => {});
    }
  }, [isReady, items.length, loadImage, nextSource]);

  useEffect(() => {
    const syncVisibility = () => setIsPageVisible(!document.hidden);
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      latestRequest.current += 1;
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  async function showPoster(target: number, automatic = false) {
    const request = ++latestRequest.current;
    if (target !== index) {
      setIsLoading(true);
      const attempts = automatic ? items.length - 1 : 1;
      for (let offset = 0; offset < attempts; offset += 1) {
        const candidate = (target + offset) % items.length;
        try {
          await loadImage(items[candidate].src);
        } catch {
          if (request !== latestRequest.current) return;
          continue;
        }
        if (request !== latestRequest.current) return;
        setPreviousIndex(index);
        setIndex(candidate);
        break;
      }
    }
    setIsLoading(false);
    setCycle((value) => value + 1);
  }

  if (!current) return null;

  const visibleIndexes = previousIndex === null ? [index] : [previousIndex, index];
  const isWaitingForImage = !isReady || isLoading;
  const isProgressPaused = !isPageVisible || (!isWaitingForImage && !isPlaying);

  return (
    <div className="poster-carousel" role="region" aria-label="平面设计轮播" aria-busy={isWaitingForImage}>
      <div className="poster-media">
        <div className="poster-frame">
          <figure className="poster-slide" data-manages-image-loading>
            {visibleIndexes.map((position) => {
              const poster = items[position];
              const isCurrent = position === index;
              return (
                <img
                  key={position}
                  className={isCurrent ? "poster-image is-current" : "poster-image is-previous"}
                  src={poster.src}
                  alt={isCurrent ? poster.title : ""}
                  aria-hidden={!isCurrent}
                  loading="eager"
                  onAnimationEnd={isCurrent ? () => setPreviousIndex(null) : undefined}
                />
              );
            })}
          </figure>
          {(items.length > 1 || isWaitingForImage) && (
            <div className="poster-timeline" aria-hidden="true">
              <span
                key={cycle}
                className="poster-progress-fill"
                data-loading={isWaitingForImage}
                style={{ animationPlayState: isProgressPaused ? "paused" : "running" }}
                onAnimationEnd={() => {
                  if (!isWaitingForImage) void showPoster((index + 1) % items.length, true);
                }}
              />
            </div>
          )}
        </div>
      </div>

      <p className="poster-title">{current.title} — {current.category}</p>

      {items.length > 1 && (
        <div className="poster-controls">
          <div className="poster-progress" role="group" aria-label="选择作品">
            {items.map((item, position) => (
              <button
                key={`${item.src}-${position}`}
                type="button"
                className="poster-step"
                aria-current={position === index ? "true" : undefined}
                aria-label={item.title}
                onClick={() => void showPoster(position)}
              >
                <span className="poster-track" aria-hidden="true" />
              </button>
            ))}
          </div>
          <button
            type="button"
            className="poster-playback"
            aria-label={isPlaying ? "暂停自动轮播" : "继续自动轮播"}
            data-playing={isPlaying}
            onClick={() => setIsPlaying((value) => !value)}
          >
            <span aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
