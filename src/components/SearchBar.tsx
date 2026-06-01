"use client";

import { useState, useCallback, useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, Filter } from "lucide-react";

export default function SearchBar({ className }: { className?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get("q") || "");

  // Contextual placeholder based on route
  const getPlaceholder = () => {
    if (pathname.includes("/books")) return "بحث كتب...";
    if (pathname.includes("/fathers")) return "بحث آباء...";
    if (pathname.includes("/profile")) return "بحث داخل الإعجابات والمحفوظات...";
    return "بحث فيديوهات...";
  };

  const placeholder = getPlaceholder();

  // Debounced search handler
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchTerm.trim()) {
        router.push(`${pathname}?q=${encodeURIComponent(searchTerm.trim())}`);
      } else {
        router.push(pathname);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm, pathname, router]);

  // Update search term when URL changes
  useEffect(() => {
    setSearchTerm(searchParams.get("q") || "");
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      router.push(`${pathname}?q=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  return (
    <div className={className}>
      <div className="search-grid" />
      <div className="search-poda">
        <div className="search-glow" />
        <div className="search-dark-border-bg" />
        <div className="search-dark-border-bg" />
        <div className="search-dark-border-bg" />
        <div className="search-white" />
        <div className="search-border" />
        <div className="search-main">
          <form onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder={placeholder}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
              dir="rtl"
            />
          </form>
          <div className="search-input-mask" />
          <div className="search-pink-mask" />
          <div className="search-filter-border" />
          <div className="search-filter-icon">
            <Filter className="size-4 text-white/80" />
          </div>
          <div className="search-icon">
            <Search className="size-5 text-white/80" />
          </div>
        </div>
      </div>
    </div>
  );
}
