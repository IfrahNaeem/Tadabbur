"use client";

import { forwardRef, useImperativeHandle, useRef, useState, useEffect } from "react";
import { Play, Pause, Volume2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface AudioPlayerHandle {
  toggle: () => void;
  isPlaying: () => boolean;
}

interface AudioPlayerProps {
  surahNumber: number;
  ayahNumber: number;
  reciter?: string;
  className?: string;
  audioUrl?: string;
}

const AudioPlayer = forwardRef<AudioPlayerHandle, AudioPlayerProps>(
  function AudioPlayer(
    { surahNumber, ayahNumber, reciter = "ar.alafasy", className, audioUrl: audioUrlProp },
    ref
  ) {
    const [isPlaying, setIsPlaying] = useState(false);
    const audioRef = useRef<HTMLAudioElement>(null);

    const audioUrl =
      audioUrlProp ??
      `https://cdn.islamic.network/quran/audio/128/${reciter}/${getGlobalAyahNumber(surahNumber, ayahNumber)}.mp3`;

    useEffect(() => {
      setIsPlaying(false);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    }, [surahNumber, ayahNumber, audioUrl]);

    const toggle = () => {
      if (!audioRef.current) return;

      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    };

    useImperativeHandle(ref, () => ({
      toggle,
      isPlaying: () => isPlaying,
    }));

    return (
      <div
        className={cn(
          "flex items-center gap-3 rounded-xl bg-cream px-4 py-3 border border-cream-dark",
          className
        )}
      >
        <audio
          ref={audioRef}
          src={audioUrl}
          onEnded={() => setIsPlaying(false)}
          preload="none"
        />
        <Button
          variant="secondary"
          size="sm"
          onClick={toggle}
          aria-label={isPlaying ? "Pause recitation" : "Play recitation"}
          className="shrink-0"
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </Button>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-navy truncate">
            Mishary Rashid al-Afasy
          </p>
          <p className="text-xs text-navy-light">
            Surah {surahNumber}, Ayah {ayahNumber}
          </p>
        </div>
        <Volume2 className="h-4 w-4 text-gold shrink-0" />
      </div>
    );
  }
);

export default AudioPlayer;

function getGlobalAyahNumber(surah: number, ayah: number): number {
  const surahOffsets = [
    0, 7, 293, 493, 669, 789, 954, 1160, 1235, 1364, 1473, 1596, 1707, 1750,
    1802, 1901, 2029, 2140, 2250, 2348, 2483, 2595, 2673, 2790, 2815, 2868,
    2910, 2992, 3152, 3252, 3344, 3409, 3469, 3503, 3533, 3606, 3660, 3705,
    3788, 3970, 4058, 4133, 4218, 4272, 4325, 4414, 4473, 4510, 4545, 4583,
    4612, 4683, 4735, 4784, 4846, 4901, 4979, 5075, 5104, 5126, 5150, 5163,
    5177, 5188, 5199, 5217, 5229, 5241, 5271, 5323, 5375, 5419, 5447, 5475,
    5704, 5758, 5800, 5829, 5841, 5863, 5876, 5923, 5948, 5967, 5993, 6023,
    6043, 6058, 6085, 6099, 6106, 6125, 6130, 6138, 6146, 6158, 6168, 6176,
    6179, 6188, 6193, 6197, 6204, 6207, 6209, 6213, 6216, 6219, 6222, 6225,
    6230, 6236, 6241, 6245, 6249, 6256, 6263, 6267, 6271, 6275, 6279, 6283,
    6287, 6291, 6295, 6299,
  ];
  return surahOffsets[surah - 1] + ayah;
}
