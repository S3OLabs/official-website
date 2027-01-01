'use client';

import { useEffect, useRef, useState } from 'react';
import { IconButton } from '@mui/material';
import { Pause, Play, Sparkles } from 'lucide-react';
import { BRAND_SLOGAN } from '@/lib/brand';

export default function LoginVisual() {
  const visualRef = useRef<HTMLElement>(null);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const updateVisibility = () => setTabVisible(!document.hidden);
    updateVisibility();
    document.addEventListener('visibilitychange', updateVisibility);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (visualRef.current) observer.observe(visualRef.current);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  return (
    <aside className="login-visual" ref={visualRef} aria-label="S3O Labs">
      <div className="login-visual-grid" aria-hidden="true" />
      <div className="login-visual-header">
        <span className="login-visual-label"><Sparkles size={14} aria-hidden="true" /> A SPACE FOR WHAT'S NEXT</span>
        <IconButton
          className="login-motion-control"
          aria-label={paused ? 'Resume logo animation' : 'Pause logo animation'}
          aria-pressed={paused}
          onClick={() => setPaused(value => !value)}
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </IconButton>
      </div>

      <div className="login-icon-stage" aria-hidden="true">
        <div className="login-icon-halo" />
        <div className="login-icon-ring" />
        <div className="login-icon-shadow" />
        <div className={`login-icon-rotator${paused || !visible || !tabVisible ? ' is-paused' : ''}`}>
          <img className="login-icon-face login-icon-front" src="/brand/s3olabs-icon-large.webp" width={660} height={768} alt="" decoding="async" fetchPriority="high" />
          <img className="login-icon-face login-icon-back" src="/brand/s3olabs-icon-large.webp" width={660} height={768} alt="" decoding="async" />
        </div>
      </div>

      <div className="login-visual-copy">
        <span className="login-visual-eyebrow">THE S3O LABS WAY</span>
        <h2>{BRAND_SLOGAN}</h2>
        <p>Your website. Your content. Your next move.</p>
      </div>
    </aside>
  );
}
