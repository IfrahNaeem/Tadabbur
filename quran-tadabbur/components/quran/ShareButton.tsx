"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Copy, Download, Loader2, Share2 } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toaster";
import { cn } from "@/lib/utils";
import type { ShareCardFormat } from "@/lib/shareCardImage";

export type ShareButtonHandle = {
  open: () => void;
};

export type ShareButtonProps = {
  surahNum: number;
  ayahNum: number;
  arabic: string;
  translation: string;
  surahName: string;
  surahNameArabic?: string;
  variant?: "icon" | "button";
  className?: string;
  disabled?: boolean;
};

async function fetchShareCard(
  payload: ShareButtonProps,
  format: ShareCardFormat
): Promise<Blob> {
  const response = await fetch("/api/share-card", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      surahNum: payload.surahNum,
      ayahNum: payload.ayahNum,
      arabic: payload.arabic,
      translation: payload.translation,
      surahName: payload.surahName,
      surahNameArabic: payload.surahNameArabic,
      format,
    }),
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? "Failed to generate share card");
  }

  return response.blob();
}

const ShareButton = forwardRef<ShareButtonHandle, ShareButtonProps>(
  function ShareButton(
    {
      surahNum,
      ayahNum,
      arabic,
      translation,
      surahName,
      surahNameArabic,
      variant = "icon",
      className,
      disabled = false,
    },
    ref
  ) {
    const { toast } = useToast();
    const [open, setOpen] = useState(false);
    const [format, setFormat] = useState<ShareCardFormat>("square");
    const [loading, setLoading] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [blob, setBlob] = useState<Blob | null>(null);
    const previewUrlRef = useRef<string | null>(null);

    const revokePreview = useCallback(() => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
      setPreviewUrl(null);
    }, []);

    const loadPreview = useCallback(
      async (nextFormat: ShareCardFormat) => {
        if (!arabic.trim() || !translation.trim()) return;

        setLoading(true);
        revokePreview();
        setBlob(null);

        try {
          const nextBlob = await fetchShareCard(
            {
              surahNum,
              ayahNum,
              arabic,
              translation,
              surahName,
              surahNameArabic,
            },
            nextFormat
          );
          const url = URL.createObjectURL(nextBlob);
          previewUrlRef.current = url;
          setPreviewUrl(url);
          setBlob(nextBlob);
        } catch (err) {
          toast({
            title: "Could not generate image",
            description: err instanceof Error ? err.message : "Try again",
            variant: "error",
          });
          setOpen(false);
        } finally {
          setLoading(false);
        }
      },
      [
        arabic,
        ayahNum,
        revokePreview,
        surahName,
        surahNameArabic,
        surahNum,
        toast,
        translation,
      ]
    );

    const handleOpen = useCallback(() => {
      if (disabled || !arabic.trim() || !translation.trim()) return;
      setOpen(true);
    }, [arabic, disabled, translation]);

    useImperativeHandle(ref, () => ({ open: handleOpen }), [handleOpen]);

    useEffect(() => {
      if (!open) {
        revokePreview();
        setBlob(null);
        return;
      }
      void loadPreview(format);
    }, [open, format, loadPreview, revokePreview]);

    useEffect(() => {
      return () => revokePreview();
    }, [revokePreview]);

    const filename = `tadabbur-${surahNum}-${ayahNum}-${format}.png`;
    const shareTitle = `${surahName} ${surahNum}:${ayahNum}`;

    const handleDownload = useCallback(() => {
      if (!blob) return;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      link.click();
      URL.revokeObjectURL(link.href);
      toast({ title: "Image downloaded", variant: "success" });
    }, [blob, filename, toast]);

    const handleCopyFallback = useCallback(async () => {
      const verseUrl = `${window.location.origin}/verse/${surahNum}/${ayahNum}`;

      if (blob && typeof ClipboardItem !== "undefined") {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ "image/png": blob }),
          ]);
          toast({ title: "Image copied to clipboard", variant: "success" });
          return;
        } catch {
          /* fall through to text copy */
        }
      }

      try {
        await navigator.clipboard.writeText(
          `${shareTitle}\n${translation.slice(0, 160)}\n${verseUrl}`
        );
        toast({ title: "Verse link copied to clipboard", variant: "success" });
      } catch {
        toast({ title: "Could not copy to clipboard", variant: "error" });
      }
    }, [blob, ayahNum, shareTitle, surahNum, toast, translation]);

    const handleShare = useCallback(async () => {
      if (!blob) return;

      const file = new File([blob], filename, { type: "image/png" });

      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({
            title: shareTitle,
            text: "Reflect on this ayah with Tadabbur",
            files: [file],
          });
          return;
        } catch (err) {
          if (err instanceof Error && err.name === "AbortError") return;
        }
      }

      if (navigator.share) {
        try {
          await navigator.share({
            title: shareTitle,
            text: translation.slice(0, 120),
            url: `${window.location.origin}/verse/${surahNum}/${ayahNum}`,
          });
          return;
        } catch (err) {
          if (err instanceof Error && err.name === "AbortError") return;
        }
      }

      await handleCopyFallback();
    }, [blob, filename, handleCopyFallback, ayahNum, shareTitle, surahNum, translation]);

    return (
      <>
        {variant === "icon" ? (
          <button
            type="button"
            onClick={handleOpen}
            disabled={disabled || loading}
            className={cn(
              "p-2 rounded-lg hover:bg-cream transition-colors disabled:opacity-40",
              className
            )}
            aria-label="Share verse card"
          >
            <Share2
              className={cn("h-5 w-5 text-navy-light", loading && "animate-pulse")}
            />
          </button>
        ) : (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleOpen}
            disabled={disabled || loading}
            className={className}
          >
            <Share2 className="h-4 w-4 mr-2" />
            Share
          </Button>
        )}

        <Modal
          open={open}
          onOpenChange={setOpen}
          title="Share verse card"
          className="max-w-md"
        >
          <div className="space-y-4">
            <div className="flex rounded-lg bg-cream-dark p-1 gap-1">
              {(["square", "story"] as ShareCardFormat[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFormat(item)}
                  className={cn(
                    "flex-1 rounded-md py-2 text-sm font-medium transition-colors",
                    format === item
                      ? "bg-navy text-cream"
                      : "text-navy-light hover:text-navy"
                  )}
                >
                  {item === "square" ? "Square (1:1)" : "Story (9:16)"}
                </button>
              ))}
            </div>

            <div className="relative rounded-xl overflow-hidden bg-navy aspect-square max-h-[320px] mx-auto flex items-center justify-center">
              {loading || !previewUrl ? (
                <Loader2 className="h-8 w-8 animate-spin text-gold" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt={`${shareTitle} share card preview`}
                  className={cn(
                    "w-full h-full object-contain",
                    format === "story" && "object-cover max-h-[320px]"
                  )}
                />
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                type="button"
                variant="primary"
                className="flex-1"
                disabled={!blob || loading}
                onClick={handleDownload}
              >
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                disabled={!blob || loading}
                onClick={() => void handleShare()}
              >
                <Share2 className="h-4 w-4 mr-2" />
                Share
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="flex-1"
                disabled={!blob || loading}
                onClick={() => void handleCopyFallback()}
              >
                <Copy className="h-4 w-4 mr-2" />
                Copy
              </Button>
            </div>
          </div>
        </Modal>
      </>
    );
  }
);

export default ShareButton;
