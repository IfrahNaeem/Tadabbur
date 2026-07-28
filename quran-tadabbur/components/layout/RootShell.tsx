"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import InstallPrompt from "@/components/pwa/InstallPrompt";
import { TasbeehFabProvider } from "@/components/tasbeeh/TasbeehFabProvider";
import { ToasterProvider } from "@/components/ui/Toaster";
import AnnouncementBar, {
  dismissAnnouncement,
  isAnnouncementDismissed,
  ANNOUNCEMENT_HEIGHT_PX,
} from "@/components/home/AnnouncementBar";
import { cn } from "@/lib/utils";

export default function RootShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [showAnnouncement, setShowAnnouncement] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setShowAnnouncement(pathname === "/" && !isAnnouncementDismissed());
  }, [pathname]);

  const handleDismissAnnouncement = () => {
    dismissAnnouncement();
    setShowAnnouncement(false);
  };

  const bannerVisible = mounted && pathname === "/" && showAnnouncement;

  return (
    <ToasterProvider>
      <TasbeehFabProvider>
        {bannerVisible && <AnnouncementBar onDismiss={handleDismissAnnouncement} />}
        <Navbar bannerOffset={bannerVisible ? ANNOUNCEMENT_HEIGHT_PX : 0} />
        <div
          className={cn(
            "min-h-screen",
            bannerVisible
              ? "pt-[calc(2rem+3.5rem)] md:pt-[calc(2rem+4rem)]"
              : "pt-14 md:pt-16"
          )}
        >
          {children}
        </div>
        <InstallPrompt />
      </TasbeehFabProvider>
    </ToasterProvider>
  );
}
