'use client';
import { useState, useEffect } from 'react';
import { LandingPageDesktop } from './LandingPageDesktop';
import { LandingPageMobile } from './LandingPageMobile';

type Video = {
  id: string;
  title: string;
  thumbnail_url: string | null;
  duration: number | null;
  views_count: number | null;
  fathers: { name: string | null; image_url: string | null }[] | null;
};

type LandingPageClientProps = {
  videos: Video[];
};

export function LandingPageClient({ videos }: LandingPageClientProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  if (!mounted) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-amber-500"></div>
      </div>
    );
  }

  return isMobile ? <LandingPageMobile videos={videos} /> : <LandingPageDesktop videos={videos} />;
}
