"use client";

import { useRef, useEffect, useState } from "react";
import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Play, BookOpen, Music, Quote, PlayCircle, Clock } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const FRAME_COUNT = 50;

type Video = {
  id: string;
  title: string;
  thumbnail_url: string | null;
  duration: number | null;
  views_count: number | null;
  fathers: { name: string | null; image_url: string | null }[] | null;
};

type LandingPageMobileProps = {
  videos: Video[];
};

export function LandingPageMobile({ videos }: LandingPageMobileProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  function formatViews(count: number | null): string {
    if (!count) return "0 مشاهدة";
    if (count >= 1_000_000) {
      return `${(count / 1_000_000).toFixed(1).replace(".0", "")} مليون مشاهدة`;
    }
    if (count >= 1_000) {
      return `${(count / 1_000).toFixed(1).replace(".0", "")} ألف مشاهدة`;
    }
    return `${count.toLocaleString("ar-EG")} مشاهدة`;
  }

  function formatDuration(seconds: number | null): string {
    if (!seconds) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  // Image Preloading: Preload all images into a React ref array as JavaScript Image objects
  useEffect(() => {
    const images: HTMLImageElement[] = [];

    for (let i = 1; i <= FRAME_COUNT; i++) {
      const img = new window.Image();
      img.src = `/sequence/ezgif-frame-${String(i).padStart(3, '0')}.jpg`;
      images.push(img);
    }

    imagesRef.current = images;

    // Cleanup: Clear image references to prevent memory leaks
    return () => {
      imagesRef.current = [];
    };
  }, []);

  // Canvas Sizing: Set canvas dimensions once on mount and update on resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    return () => window.removeEventListener('resize', resizeCanvas);
  }, []);

  // Scroll Scrubbing Logic - Works with touch events on mobile
  // Only run after component is mounted to prevent hydration issues
  useEffect(() => {
    if (!mounted) return;

    const { scrollYProgress } = useScroll();

    const unsubscribe = useMotionValueEvent(scrollYProgress, "change", (latest: number) => {
      const canvas = canvasRef.current;
      if (!canvas || imagesRef.current.length === 0) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      requestAnimationFrame(() => {
        const frameIndex = Math.max(0, Math.min(FRAME_COUNT - 1, Math.floor(latest * FRAME_COUNT)));
        const img = imagesRef.current[frameIndex];
        
        if (img && img.complete) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        }
      });
    });

    return unsubscribe;
  }, [mounted]);

  const sectionVariants = {
    hidden: { opacity: 0, y: 50 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <main dir="rtl" className="h-screen min-h-[500vh] relative overflow-x-hidden">
      {/* Canvas Background for Image Sequence Scrubbing - Mobile optimized */}
      <canvas ref={canvasRef} className="w-full h-[100dvh] fixed top-0 left-0 -z-50 object-cover" />

      {/* Fixed Dark Overlay */}
      <div className="fixed top-0 left-0 w-full h-full -z-40 bg-black/50 pointer-events-none" />

      {/* Transparent Glassmorphic Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-black/30 backdrop-blur-md border-b border-white/10">
        <div className="container mx-auto px-4 py-4 flex flex-col sm:flex-row justify-between items-center gap-3 sm:gap-0">
          <h1 className="text-xl sm:text-2xl">
            <span className="text-white font-extrabold tracking-tighter uppercase">AVA </span>
            <span className="text-yellow-400 font-extrabold tracking-tighter uppercase">HERMINA</span>
          </h1>
          <div className="flex gap-2 sm:gap-3 w-full sm:w-auto">
            <Link href="/login" className="flex-1 sm:flex-none">
              <Button variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20 w-full sm:w-auto">
                تسجيل دخول
              </Button>
            </Link>
            <Link href="/signup" className="flex-1 sm:flex-none">
              <Button className="bg-amber-500 hover:bg-amber-600 text-white w-full sm:w-auto">
                إنشاء حساب
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section - 0vh to 100vh - Mobile z-index fix */}
      <motion.section
        initial="hidden"
        animate="visible"
        variants={sectionVariants}
        transition={{ duration: 0.8 }}
        className="relative z-50 h-screen w-full flex flex-col justify-center items-center text-center px-4 pt-20"
      >
        <div className="max-w-4xl">
          <h1 className="text-3xl sm:text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-6 sm:mb-8 drop-shadow-2xl">
            منصة تجمع عظات وكتب وتأملات في مكان واحد
          </h1>
          <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
            <Link href="/signup" className="w-full sm:w-auto">
              <Button size="lg" className="bg-amber-500 hover:bg-amber-600 text-white text-base sm:text-lg px-6 sm:px-8 py-4 sm:py-6 shadow-2xl w-full sm:w-auto">
                ابدأ الآن
              </Button>
            </Link>
            <Link href="/signup" className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="bg-white/10 border-white/30 text-white text-base sm:text-lg px-6 sm:px-8 py-4 sm:py-6 hover:bg-white/20 shadow-2xl w-full sm:w-auto">
                سجل حساب
              </Button>
            </Link>
          </div>
        </div>
      </motion.section>

      {/* Spacer - 100vh to 150vh */}
      <div className="h-[20vh] sm:h-[50vh]" />

      {/* What We Offer Section - 150vh to 250vh - Mobile z-index fix */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-50px" }}
        variants={sectionVariants}
        transition={{ duration: 0.8 }}
        className="relative z-50 min-h-screen flex items-center justify-center px-4 py-8 sm:py-12"
      >
        <div className="container mx-auto max-w-6xl">
          <h2 className="text-3xl md:text-4xl font-bold text-white text-center mb-12 drop-shadow-lg">
            ماذا نقدم؟
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { icon: Play, title: "عظات", emoji: "📺" },
              { icon: BookOpen, title: "كتب", emoji: "📚" },
              { icon: Music, title: "ترانيم", emoji: "🎵" },
              { icon: Quote, title: "اقتباسات", emoji: "✍" },
            ].map((item, index) => (
              <motion.div
                key={index}
                whileHover={{ scale: 1.02 }}
                className="bg-black/30 backdrop-blur-md border border-white/10 shadow-2xl rounded-xl p-6 text-center"
              >
                <div className="text-4xl mb-3">{item.emoji}</div>
                <h3 className="text-white font-bold text-lg">{item.title}</h3>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Spacer - 250vh to 300vh */}
      <div className="h-[20vh] sm:h-[50vh]" />

      {/* Latest Content Section - 300vh to 350vh - Mobile z-index fix */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-50px" }}
        variants={sectionVariants}
        transition={{ duration: 0.8 }}
        className="relative z-50 min-h-screen flex items-center justify-center px-4 py-8 sm:py-12"
      >
        <div className="container mx-auto max-w-6xl">
          <h2 className="text-3xl md:text-4xl font-bold text-white text-center mb-12 drop-shadow-lg">
            أحدث المحتوى
          </h2>
          
          {videos.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {videos.map((video) => (
                <Link
                  key={video.id}
                  href={`/watch/${video.id}`}
                  className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    className="group flex flex-col overflow-hidden rounded-xl bg-card/50 backdrop-blur-sm border border-border shadow-sm ring-1 ring-border transition-all duration-300 hover:scale-[1.02] hover:bg-card/70 hover:shadow-lg cursor-pointer"
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-muted">
                      {video.thumbnail_url ? (
                        <img
                          src={video.thumbnail_url}
                          alt={video.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary">
                          <PlayCircle className="size-12" />
                        </div>
                      )}
                      <div className="absolute inset-0 flex items-center justify-center bg-background/0 transition-colors duration-300 group-hover:bg-background/30">
                        <PlayCircle className="size-12 text-foreground opacity-0 transition-all duration-300 group-hover:scale-110 group-hover:opacity-100" />
                      </div>
                      <span className="absolute bottom-2 left-2 rounded-md bg-background/80 px-2 py-0.5 text-xs font-medium text-foreground backdrop-blur-sm">
                        {formatDuration(video.duration)}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1 p-3">
                      <h3 className="line-clamp-2 text-sm font-bold leading-snug text-foreground">
                        {video.title}
                      </h3>
                      <p className="text-xs text-muted-foreground">{video.fathers?.[0]?.name ?? "منصة المسيحية"}</p>
                      <p className="text-xs text-muted-foreground">{formatViews(video.views_count)}</p>
                    </div>
                  </motion.div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="bg-card/50 backdrop-blur-sm border border-border p-8 rounded-xl text-center">
              <Clock className="size-12 mx-auto mb-4 text-muted-foreground animate-pulse" />
              <h3 className="text-xl font-bold text-foreground mb-2">سينزل قريباً</h3>
              <p className="text-sm text-muted-foreground">نحن نعمل على إضافة محتوى جديد قريباً</p>
            </div>
          )}
        </div>
      </motion.section>

      {/* Famous Fathers Section - 350vh to 400vh - Mobile z-index fix */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-50px" }}
        variants={sectionVariants}
        transition={{ duration: 0.8 }}
        className="relative z-50 min-h-screen flex items-center justify-center px-4 py-8 sm:py-12"
      >
        <div className="container mx-auto max-w-6xl">
          <h2 className="text-3xl md:text-4xl font-bold text-white text-center mb-12 drop-shadow-lg">
            أشهر الآباء المتكلمين
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { name: "البابا شنودة", bio: "بابا الإسكندرية وبطريرك الكراز المرقسية", image_url: "/pope-shenouda.jpeg" },
              { name: "أبونا داود لمعي", bio: "كاهن ومرتلن وكاتب، اشتهر بعظاته الروحية", image_url: "/abouna-daoud.jpeg" },
              { name: "الأنبا رفائيل", bio: "أسقف تجمعات الشباب، له عظات وكتب في الإيمان", image_url: "/anba-raphael.jpeg" },
            ].map((father, index) => (
              <motion.div
                key={index}
                whileHover={{ scale: 1.02 }}
                className="bg-black/30 backdrop-blur-md border border-white/10 shadow-2xl rounded-xl p-6 text-center"
              >
                <div className="w-24 h-24 mx-auto mb-4 rounded-full overflow-hidden border-2 border-amber-500/30">
                  <Image
                    src={father.image_url}
                    alt={father.name}
                    width={96}
                    height={96}
                    className="w-full h-full object-cover"
                  />
                </div>
                <h3 className="text-white font-bold text-xl mb-2">{father.name}</h3>
                <p className="text-white/70 text-sm">{father.bio}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>
    </main>
  );
}
