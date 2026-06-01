"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Bookmark,
  BookOpen,
  Heart,
  History,
  Quote,
  User,
  Users,
  Video,
  Camera,
} from "lucide-react";
import { HomeNavbar } from "@/components/ui/HomeNavbar";
import SearchBar from "@/components/SearchBar";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VideoCard } from "@/components/VideoCard";
import {
  ComingSoonState,
  ErrorState,
  LoadingState,
} from "@/components/ui/DataState";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AvatarUploader } from "@/components/profile/AvatarUploader";
import { createClient } from "@/lib/supabase/client";
import { loadProfileData } from "@/lib/supabase/profile";
import type { ProfileItem, ProfileTab, ProfileUserData } from "@/lib/types/profile";

export default function ProfilePage() {
  const [user, setUser] = useState<ProfileUserData | null>(null);
  const [tabItems, setTabItems] = useState<
    Record<ProfileTab, ProfileItem[]> | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<ProfileTab>("likes");
  const [avatarDialogOpen, setAvatarDialogOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const supabase = createClient();
        const result = await loadProfileData(supabase);

        if (cancelled) return;

        if (result.error) {
          setError(result.error);
          setUser(null);
          setTabItems(null);
        } else {
          setUser(result.user);
          setTabItems(result.tabItems);
        }
      } catch {
        if (!cancelled) {
          setError("تعذّر تحميل الملف الشخصي. حاول مرة أخرى.");
          setUser(null);
          setTabItems(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredItems = useMemo(() => {
    if (!tabItems) return [];
    const items = tabItems[activeTab];
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.subtitle?.toLowerCase().includes(q) ?? false)
    );
  }, [query, activeTab, tabItems]);

  const handleAvatarUpdate = (newAvatarUrl: string) => {
    if (user) {
      setUser({ ...user, avatar_url: newAvatarUrl });
    }
    setAvatarDialogOpen(false);
  };

  return (
    <>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} />
        ) : user && tabItems ? (
          <>
            <section className="mb-8 overflow-hidden rounded-2xl border bg-card shadow-sm">
              <div className="flex flex-col items-center gap-6 p-6 sm:flex-row sm:items-start sm:text-right">
                <div className="relative size-28 shrink-0 overflow-hidden rounded-full ring-4 ring-primary/10 group">
                  <Image
                    src={user.avatar_url}
                    alt={user.full_name}
                    fill
                    sizes="112px"
                    className="object-cover"
                  />
                  <Button
                    size="icon"
                    variant="secondary"
                    className="absolute bottom-0 right-0 size-8 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => setAvatarDialogOpen(true)}
                  >
                    <Camera className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex-1 text-center sm:text-right">
                  <h1 className="text-2xl font-bold text-foreground">
                    {user.full_name}
                  </h1>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                    {user.bio}
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-6 sm:justify-start">
                    <StatPill
                      icon={<Users className="size-4" />}
                      label="عدد المتابعين"
                      value={user.followers}
                    />
                    <StatPill
                      icon={<User className="size-4" />}
                      label="عدد المتابعات"
                      value={user.following}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <PlatformStatCard
                icon={<Video className="size-5" />}
                label="عدد الفيديوهات المشاهدة"
                value={user.stats.videosWatched}
              />
              <PlatformStatCard
                icon={<BookOpen className="size-5" />}
                label="عدد الكتب"
                value={user.stats.booksRead}
              />
              <PlatformStatCard
                icon={<Quote className="size-5" />}
                label="عدد الاقتباسات"
                value={user.stats.quotesCount}
              />
            </section>

            <div className="mb-6">
              <SearchBar className="w-full" />
            </div>

            <Tabs
              value={activeTab}
              onValueChange={(v: string) => {
                setActiveTab(v as ProfileTab);
                setQuery("");
              }}
              dir="rtl"
            >
              <TabsList className="mb-6 h-auto min-h-10 w-full flex-wrap justify-start">
                <TabsTrigger value="likes" className="gap-1.5">
                  <Heart className="size-4" />
                  الإعجابات
                </TabsTrigger>
                <TabsTrigger value="saved" className="gap-1.5">
                  <Bookmark className="size-4" />
                  المحفوظات
                </TabsTrigger>
                <TabsTrigger value="history" className="gap-1.5">
                  <History className="size-4" />
                  سجل المشاهدة
                </TabsTrigger>
                <TabsTrigger value="quotes" className="gap-1.5">
                  <Quote className="size-4" />
                  اقتباساتي
                </TabsTrigger>
              </TabsList>

              <TabsContent value="likes">
                <ProfileItemsGrid
                  items={filteredItems}
                  totalInTab={tabItems.likes.length}
                />
              </TabsContent>
              <TabsContent value="saved">
                <ProfileItemsGrid
                  items={filteredItems}
                  totalInTab={tabItems.saved.length}
                />
              </TabsContent>
              <TabsContent value="history">
                <ProfileItemsGrid
                  items={filteredItems}
                  totalInTab={tabItems.history.length}
                />
              </TabsContent>
              <TabsContent value="quotes">
                <ProfileItemsGrid
                  items={filteredItems}
                  totalInTab={tabItems.quotes.length}
                />
              </TabsContent>
            </Tabs>
          </>
        ) : (
          <ErrorState message="تعذّر عرض الملف الشخصي." />
        )}
      </main>

      <Dialog open={avatarDialogOpen} onOpenChange={setAvatarDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>تغيير الصورة الشخصية</DialogTitle>
          </DialogHeader>
          <AvatarUploader
            currentAvatar={user?.avatar_url}
            onAvatarUpdate={handleAvatarUpdate}
            optional={false}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

function StatPill({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="text-primary">{icon}</span>
      <span className="font-bold text-foreground">
        {value.toLocaleString("ar-EG")}
      </span>
      <span className="text-muted-foreground">{label}</span>
    </div>
  );
}

function PlatformStatCard({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: number;
}) {
  return (
    <Card className="bg-card shadow-sm">
      <CardContent className="flex items-center gap-4 p-5 text-right">
        <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
          {icon}
        </div>
        <div>
          <p className="text-2xl font-bold text-foreground">
            {value.toLocaleString("ar-EG")}
          </p>
          <p className="text-sm text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function ProfileItemsGrid({
  items,
  totalInTab,
}: {
  items: ProfileItem[];
  totalInTab: number;
}) {
  if (totalInTab === 0) {
    return <ComingSoonState />;
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
        <p className="text-muted-foreground">لا توجد نتائج مطابقة لبحثك.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => {
        if (item.type === "video" && item.videoId) {
          return (
            <VideoCard
              key={item.id}
              video={{
                id: item.videoId,
                title: item.title,
                description: null,
                thumbnail_url: item.thumbnail ?? null,
                video_url: "",
                duration: item.duration ?? null,
                views_count: item.viewCount ?? null,
                created_at: item.createdAt ?? new Date().toISOString(),
                fatherName: item.subtitle,
              }}
            />
          );
        }

        const card = (
          <Card className="overflow-hidden bg-card transition hover:shadow-md">
            <CardContent className="flex gap-4 p-4 text-right">
              {item.thumbnail ? (
                <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                  <Image
                    src={item.thumbnail}
                    alt=""
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Quote className="size-6" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 font-semibold text-foreground">
                  {item.title}
                </p>
                {item.subtitle ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.subtitle}
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>
        );

        return item.href ? <Link key={item.id} href={item.href}>{card}</Link> : card;
      })}
    </div>
  );
}
