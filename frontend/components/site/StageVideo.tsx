'use client';
import { useEffect, useRef, useState } from 'react';

/* The hero videos set in the editor, played one after another without sound and started again
   after the last. Nothing plays by itself when the editor's autoplay setting is off, when the
   visitor has asked for reduced motion or when the browser refuses: the poster is shown with the
   browser's own controls instead. Playback pauses while the video is off screen or the tab is hidden. */
export function StageVideo({ sources, poster, autoplay }: { sources: string[]; poster?: string; autoplay: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const resume = useRef(false);
  const [index, setIndex] = useState(0);
  const [controls, setControls] = useState(!autoplay);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.muted = true;
    if (!autoplay || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setControls(true);
      return;
    }
    let onScreen = false;
    /* A refusal means the browser does not allow autoplay here; an interrupted request does not. */
    const play = () => video.play().catch(error => { if (error?.name === 'NotAllowedError') setControls(true); });
    const observer = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen) play();
        else video.pause();
      },
      { threshold: 0.15 },
    );
    observer.observe(video);
    const onVisibility = () => {
      if (document.hidden) video.pause();
      else if (onScreen) play();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [autoplay]);

  /* When one video ends the next one starts, whoever started the first. */
  useEffect(() => {
    if (!resume.current) return;
    resume.current = false;
    ref.current?.play().catch(() => {});
  }, [index]);

  return (
    <video
      ref={ref}
      src={sources[index]}
      poster={poster}
      muted
      playsInline
      loop={sources.length === 1}
      controls={controls}
      preload="metadata"
      onEnded={() => {
        resume.current = true;
        setIndex(value => (value + 1) % sources.length);
      }}
    />
  );
}
