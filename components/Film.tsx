'use client';
import { useEffect, useRef, useState } from 'react';

/** A launch film: poster first, the video only loads when asked for. */
export function Film({ src, poster, label, length }: { src: string; poster: string; label: string; length: string }) {
  const [on, setOn] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  return (
    <figure>
      <div className="film">
        {on ? (
          <video ref={ref} src={src} poster={poster} controls autoPlay playsInline preload="metadata" />
        ) : (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={poster} alt="" loading="lazy" decoding="async" />
            <button className="film__play" onClick={() => setOn(true)}>
              <span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1l9 5-9 5z" /></svg>Play {label}</span>
            </button>
          </>
        )}
      </div>
      <figcaption className="film__meta"><span>{label}</span><span className="mono muted">{length}</span></figcaption>
    </figure>
  );
}

/** The case hero recording: muted loop with a visible pause control. */
export function HeroVideo({ src, poster, alt }: { src: string; poster: string; alt: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) ref.current?.pause();
  }, []);
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play(); else v.pause();
  };
  return (
    <div className="film" style={{ aspectRatio: '16 / 10' }}>
      <video ref={ref} src={src} poster={poster} autoPlay muted loop playsInline preload="metadata" aria-label={alt}
        onPause={() => setPaused(true)} onPlay={() => setPaused(false)} />
      <button className="vidctl" onClick={toggle} aria-pressed={paused}>{paused ? 'Play' : 'Pause'} recording</button>
    </div>
  );
}
