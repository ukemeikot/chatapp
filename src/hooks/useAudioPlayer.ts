import { useEffect, useState } from 'react';
import { useAudioPlayer as useExpoAudioPlayer, useAudioPlayerStatus } from 'expo-audio';

export type PlaybackSpeed = 1 | 2;

export function useAudioPlayer(url: string) {
  const player = useExpoAudioPlayer(url);
  const status = useAudioPlayerStatus(player);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);

  useEffect(() => {
    player.setPlaybackRate(speed, 'medium');
  }, [player, speed]);

  // Reset to start when playback finishes so the user can replay.
  useEffect(() => {
    if (status.didJustFinish) {
      player.seekTo(0);
    }
  }, [status.didJustFinish, player]);

  const toggle = () => {
    if (status.playing) player.pause();
    else player.play();
  };

  const cycleSpeed = () => setSpeed((s) => (s === 1 ? 2 : 1));

  return {
    playing: status.playing,
    durationMs: (status.duration ?? 0) * 1000,
    positionMs: (status.currentTime ?? 0) * 1000,
    speed,
    toggle,
    cycleSpeed,
  };
}
