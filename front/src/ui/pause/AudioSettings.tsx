"use client";

import VolumeOffRoundedIcon from "@mui/icons-material/VolumeOffRounded";
import VolumeUpRoundedIcon from "@mui/icons-material/VolumeUpRounded";
import { Box, IconButton, Slider } from "@mui/material";
import { useEffect, useState } from "react";

import { AudioManager } from "@/game/audio/AudioManager";
import { AudioAccessibilityService } from "@/lib/audio/AudioAccessibilityService";
import { REPAIR_RADIUS, rc } from "@/ui/repairs/repairTokens";

/** Volume a channel gets back when unmuted from 0. */
const UNMUTE_FALLBACK = 50;

interface Channel {
  label: string;
  /** The starting volume, from 0 to 100. */
  read: () => number;
  /** Sets the volume, from 0 to 1. */
  write: (volume: number) => void;
}

const CHANNELS: Channel[] = [
  {
    label: "Música",
    read: () => AudioManager.getSettings().musicVolume * 100,
    write: (volume) => AudioManager.setMusicVolume(volume),
  },
  {
    label: "Efeitos",
    read: () => AudioManager.getSettings().sfxVolume * 100,
    write: (volume) => AudioManager.setSfxVolume(volume),
  },
  {
    label: "Narração",
    read: () => AudioAccessibilityService.getVolume() * 100,
    write: (volume) => AudioAccessibilityService.setVolume(volume),
  },
];

/** The volume of each sound channel, with a button that mutes it. */
export function AudioSettings() {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      {CHANNELS.map((channel) => (
        <VolumeControl key={channel.label} channel={channel} />
      ))}
    </Box>
  );
}

/**
 * One channel. Muting keeps the volume it had, and unmuting brings it back.
 * Moving the slider unmutes.
 */
function VolumeControl({ channel }: { channel: Channel }) {
  const { label, read, write } = channel;
  const [volume, setVolume] = useState(0);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    setVolume(Math.round(read()));
  }, [read]);

  const change = (_: Event, value: number | number[]) => {
    const next = value as number;
    setVolume(next);
    setMuted(false);
    write(next / 100);
  };

  const toggleMute = () => {
    if (muted) {
      const restored = volume > 0 ? volume : UNMUTE_FALLBACK;
      setVolume(restored);
      setMuted(false);
      write(restored / 100);
      return;
    }
    setMuted(true);
    write(0);
  };

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "6.5rem auto 1fr",
        alignItems: "center",
        columnGap: 1.5,
      }}
    >
      <Box component="span" sx={{ fontSize: "0.875rem" }}>
        {label}
      </Box>
      <IconButton
        size="small"
        aria-label={muted ? `Ativar ${label}` : `Silenciar ${label}`}
        aria-pressed={muted}
        onClick={toggleMute}
        sx={{
          color: muted ? rc("mutedForeground") : rc("primary"),
          border: `1px solid ${rc("border")}`,
          borderRadius: REPAIR_RADIUS.sm,
          "&:hover": { borderColor: rc("primary") },
          "&:focus-visible": { outline: `2px solid ${rc("primary")}` },
        }}
      >
        {muted ? (
          <VolumeOffRoundedIcon fontSize="small" aria-hidden />
        ) : (
          <VolumeUpRoundedIcon fontSize="small" aria-hidden />
        )}
      </IconButton>
      <Slider
        value={muted ? 0 : volume}
        onChange={change}
        min={0}
        max={100}
        aria-label={label}
        sx={{
          color: muted ? rc("mutedForeground") : rc("primary"),
          "& .MuiSlider-rail": { bgcolor: rc("border"), opacity: 1 },
          "& .MuiSlider-thumb": {
            width: 14,
            height: 14,
            borderRadius: REPAIR_RADIUS.sm,
            "&:hover, &.Mui-focusVisible": {
              boxShadow: `0 0 0 6px ${rc("primary", 0.2)}`,
            },
          },
        }}
      />
    </Box>
  );
}
