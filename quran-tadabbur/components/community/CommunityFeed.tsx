"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { ArrowUp, Loader2, PenLine, Radio, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { CommunityFeedPost, TadabburTag } from "@/types";
import {
  createBrowserSupabaseClient,
  getCommunityFeed,
  getUserHeartedPostIds,
} from "@/lib/supabase";
import { COMMUNITY_TAG_FILTERS } from "@/lib/community";
import {
  LANGUAGE_FILTER_OPTIONS,
  matchesLanguageFilter,
  postLanguage,
  type LanguageFilter,
} from "@/lib/reflectionLanguages";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/Toaster";
import Card from "@/components/ui/Card";
import FeedPostCard from "@/components/community/FeedPostCard";

type FilterId = "all" | TadabburTag;

interface CommunityFeedProps {
  userId: string;
  initialPosts: CommunityFeedPost[];
  initialHasMore: boolean;
  reflectingCount: number;
  surahNames: Record<number, string>;
  initialHeartedIds: string[];
}

function matchesFilter(post: CommunityFeedPost, filter: FilterId): boolean {
  if (filter === "all") return true;
  return post.tag === filter;
}

function mergePosts(existing: CommunityFeedPost[], incoming: CommunityFeedPost[]): CommunityFeedPost[] {
  const seen = new Set(existing.map((p) => p.id));
  const merged = [...existing];
  for (const post of incoming) {
    if (!seen.has(post.id)) {
      merged.push(post);
      seen.add(post.id);
    }
  }
  return merged;
}

export default function CommunityFeed({
  userId,
  initialPosts,
  initialHasMore,
  reflectingCount: initialReflectingCount,
  surahNames,
  initialHeartedIds,
}: CommunityFeedProps) {
  const { toast } = useToast();
  const supabase = useMemo(() => createBrowserSupabaseClient(), []);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const [filter, setFilter] = useState<FilterId>("all");
  const [languageFilter, setLanguageFilter] = useState<LanguageFilter>("all");
  // Merge hearted state into each post so components don't need a separate set
  const [posts, setPosts] = useState<CommunityFeedPost[]>(() => {
    const hearted = new Set(initialHeartedIds);
    return initialPosts.map((p) => ({ ...p, hearted: hearted.has(p.id) }));
  });
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingMore, setLoadingMore] = useState(false);
  const [reflectingCount, setReflectingCount] = useState(initialReflectingCount);
  const [heartLoadingId, setHeartLoadingId] = useState<string | null>(null);
  const [pendingPosts, setPendingPosts] = useState<CommunityFeedPost[]>([]);
  const [newPostIds, setNewPostIds] = useState<Set<string>>(new Set());
  const [refreshing, setRefreshing] = useState(false);

  const visiblePosts = useMemo(
    () =>
      posts.filter(
        (post) =>
          matchesFilter(post, filter) &&
          matchesLanguageFilter(postLanguage(post), languageFilter)
      ),
    [posts, filter, languageFilter]
  );

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;

    setLoadingMore(true);
    try {
      const tag = filter === "all" ? undefined : filter;
      const result = await getCommunityFeed(page + 1, tag, supabase);

      const heartedIds = await getUserHeartedPostIds(
        userId,
        result.posts.map((p) => p.id),
        supabase
      );
      const heartedSet = new Set(heartedIds);
      const stamped = result.posts.map((p) => ({ ...p, hearted: heartedSet.has(p.id) }));

      setPosts((prev) => mergePosts(prev, stamped));
      setPage(result.page);
      setHasMore(result.hasMore);
    } catch {
      toast({ title: "Could not load more reflections", variant: "error" });
    } finally {
      setLoadingMore(false);
    }
  }, [filter, hasMore, loadingMore, page, supabase, toast, userId]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadMore();
        }
      },
      { rootMargin: "200px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setPendingPosts([]);
    setPage(1);

    try {
      const tag = filter === "all" ? undefined : filter;
      const result = await getCommunityFeed(1, tag, supabase);

      const heartedIds = await getUserHeartedPostIds(
        userId,
        result.posts.map((p) => p.id),
        supabase
      );
      const heartedSet = new Set(heartedIds);
      setPosts(result.posts.map((p) => ({ ...p, hearted: heartedSet.has(p.id) })));
      setHasMore(result.hasMore);
    } catch {
      toast({ title: "Could not refresh feed", variant: "error" });
    } finally {
      setRefreshing(false);
    }
  }, [filter, supabase, toast, userId]);

  useEffect(() => {
    const channel = supabase
      .channel("community_feed_changes")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "community_feed" },
        (payload) => {
          // New post from Realtime — user hasn't hearted it yet
          const post: CommunityFeedPost = { ...(payload.new as CommunityFeedPost), hearted: false };
          if (!post.is_approved) return;
          if (!matchesFilter(post, filter)) return;

          setPendingPosts((prev) => {
            if (prev.some((p) => p.id === post.id)) return prev;
            return [post, ...prev];
          });
          setReflectingCount((c) => c + 1);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "community_feed" },
        (payload) => {
          const incoming = payload.new as CommunityFeedPost;
          const previous = payload.old as Partial<CommunityFeedPost>;

          if (incoming.is_approved && previous.is_approved === false) {
            if (!matchesFilter(incoming, filter)) return;
            // Brand-new-to-feed post — preserve hearted: false
            const updated: CommunityFeedPost = { ...incoming, hearted: false };
            setPendingPosts((prev) => {
              if (prev.some((p) => p.id === updated.id)) return prev;
              return [updated, ...prev];
            });
            setReflectingCount((c) => c + 1);
            return;
          }

          if (!incoming.is_approved) return;

          // Merge DB update but preserve the local hearted state
          setPosts((prev) => {
            const exists = prev.some((p) => p.id === incoming.id);
            if (!exists && matchesFilter(incoming, filter)) {
              return [{ ...incoming, hearted: false }, ...prev];
            }
            return prev.map((p) =>
              p.id === incoming.id ? { ...p, ...incoming, hearted: p.hearted } : p
            );
          });

          setPendingPosts((prev) =>
            prev.map((p) =>
              p.id === incoming.id ? { ...p, ...incoming, hearted: p.hearted } : p
            )
          );
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [filter, supabase]);

  const applyPendingPosts = useCallback(() => {
    if (pendingPosts.length === 0) return;

    setPosts((prev) => {
      const merged = [...pendingPosts, ...prev];
      const seen = new Set<string>();
      return merged.filter((post) => {
        if (seen.has(post.id)) return false;
        seen.add(post.id);
        return matchesFilter(post, filter);
      });
    });

    setNewPostIds(new Set(pendingPosts.map((p) => p.id)));
    setPendingPosts([]);

    window.scrollTo({ top: 0, behavior: "smooth" });

    setTimeout(() => setNewPostIds(new Set()), 8000);
  }, [filter, pendingPosts]);

  const handleFilterChange = useCallback(
    async (next: FilterId) => {
      if (next === filter) return;
      setFilter(next);
      setPage(1);
      setPendingPosts([]);

      try {
        const tag = next === "all" ? undefined : next;
        const result = await getCommunityFeed(1, tag, supabase);

        const heartedIds = await getUserHeartedPostIds(
          userId,
          result.posts.map((p) => p.id),
          supabase
        );
        const heartedSet = new Set(heartedIds);
        setPosts(result.posts.map((p) => ({ ...p, hearted: heartedSet.has(p.id) })));
        setHasMore(result.hasMore);
      } catch {
        toast({ title: "Could not filter reflections", variant: "error" });
      }
    },
    [filter, supabase, toast, userId]
  );

  const handleToggleHeart = useCallback(
    async (postId: string) => {
      const current = posts.find((p) => p.id === postId);
      if (!current) return;

      const wasHearted = current.hearted ?? false;

      // Optimistic update — hearted and count flip instantly
      setHeartLoadingId(postId);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                hearted: !wasHearted,
                hearts_count: Math.max(0, p.hearts_count + (wasHearted ? -1 : 1)),
              }
            : p
        )
      );

      try {
        // Secure atomic RPC — DB function is the only path that may touch hearts_count
        const { data, error } = await supabase.rpc("toggle_community_heart", {
          p_post_id: postId,
        });

        if (error) throw error;

        const result = data as { hearts_count: number; hearted: boolean };

        // Replace optimistic values with ground-truth from DB
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, hearts_count: result.hearts_count, hearted: result.hearted }
              : p
          )
        );
      } catch {
        // Roll back to the pre-tap state
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, hearted: wasHearted, hearts_count: current.hearts_count }
              : p
          )
        );
        toast({ title: "Could not update heart", variant: "error" });
      } finally {
        setHeartLoadingId(null);
      }
    },
    [posts, supabase, toast]
  );

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <header className="space-y-2">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold text-navy">The Ummah reflects</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
              <Radio className="h-3 w-3 animate-pulse" />
              Live
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-full border-2 border-gold/60 px-4 py-2 text-sm font-semibold text-navy hover:bg-gold/10 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
            Refresh feed
          </button>
        </div>
        <p className="text-navy-light">
          Anonymous reflections from Muslims around the world
        </p>
        <div className="pt-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-navy-light mb-2">
            Show reflections in:
          </p>
          <div className="flex flex-wrap gap-2">
            {LANGUAGE_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLanguageFilter(opt.id)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                  languageFilter === opt.id
                    ? "bg-gold text-navy-dark"
                    : "bg-white text-navy-light border border-cream-dark hover:border-gold/40",
                  opt.id === "urdu" && "font-urdu"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <p className="text-sm font-medium text-gold-dark">
          {reflectingCount.toLocaleString()} Muslim{reflectingCount === 1 ? "" : "s"}{" "}
          reflecting today
        </p>
      </header>

      <Card
        variant="elevated"
        className="sticky top-4 z-20 border border-gold/30 bg-gradient-to-br from-cream to-white shadow-md"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy">
              <PenLine className="h-5 w-5 text-cream" />
            </div>
            <div>
              <p className="font-semibold text-navy">Share your tadabbur with the Ummah</p>
              <p className="text-sm text-navy-light mt-0.5">
                Write a reflection on any verse and choose to share it anonymously.
              </p>
            </div>
          </div>
          <Link
            href="/surah"
            className="inline-flex shrink-0 items-center justify-center rounded-lg font-medium transition-colors px-4 py-2 text-sm bg-gold text-navy-dark hover:bg-gold-light"
          >
            Browse Surahs
          </Link>
        </div>
      </Card>

      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {COMMUNITY_TAG_FILTERS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => void handleFilterChange(tab.id)}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors",
              filter === tab.id
                ? "bg-navy text-cream"
                : "bg-white text-navy-light border border-cream-dark hover:border-gold/40 hover:text-navy"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence>
        {pendingPosts.length > 0 && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onClick={applyPendingPosts}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-gold/20 border border-gold/40 px-4 py-3 text-sm font-semibold text-gold-dark hover:bg-gold/30 transition-colors"
          >
            <ArrowUp className="h-4 w-4" />
            {pendingPosts.length === 1
              ? "New reflection — tap to view"
              : `${pendingPosts.length} new reflections — tap to view`}
          </motion.button>
        )}
      </AnimatePresence>

      <div className="space-y-4">
        {visiblePosts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-cream-dark bg-white/60 p-10 text-center">
            <p className="text-navy-light">
              No shared reflections yet{filter !== "all" ? ` tagged “${filter}”` : ""}.
            </p>
            <Link
              href="/surah"
              className="inline-block mt-4 text-sm font-medium text-gold-dark hover:underline"
            >
              Be the first to share from a Surah
            </Link>
          </div>
        ) : (
          visiblePosts.map((post) => (
            <FeedPostCard
              key={post.id}
              post={post}
              surahName={surahNames[post.surah_num] ?? `Surah ${post.surah_num}`}
              isNew={newPostIds.has(post.id)}
              languageFilter={languageFilter}
              onToggleHeart={(id) => void handleToggleHeart(id)}
              heartLoading={heartLoadingId === post.id}
            />
          ))
        )}
      </div>

      <div ref={loadMoreRef} className="flex justify-center py-6">
        {loadingMore && (
          <Loader2 className="h-6 w-6 animate-spin text-gold" aria-label="Loading more" />
        )}
        {!hasMore && visiblePosts.length > 0 && (
          <p className="text-sm text-navy-light">You&apos;ve reached the end of the feed</p>
        )}
      </div>
    </div>
  );
}
