import { useEffect, useState } from 'react';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder as useExpoAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';

export function useAudioRecorder() {
  const recorder = useExpoAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder);
  const [permission, setPermission] = useState<boolean | null>(null);

  useEffect(() => {
    (async () => {
      const res = await AudioModule.requestRecordingPermissionsAsync();
      setPermission(res.granted);
      if (res.granted) {
        await setAudioModeAsync({
          allowsRecording: true,
          playsInSilentMode: true,
        });
      }
    })();
  }, []);

  const start = async (): Promise<boolean> => {
    if (!permission) {
      const res = await AudioModule.requestRecordingPermissionsAsync();
      setPermission(res.granted);
      if (!res.granted) return false;
    }
    await recorder.prepareToRecordAsync();
    recorder.record();
    return true;
  };

  const stop = async (): Promise<{ uri: string; durationMs: number } | null> => {
    await recorder.stop();
    const uri = recorder.uri;
    if (!uri) return null;
    return { uri, durationMs: state.durationMillis };
  };

  return {
    recording: state.isRecording,
    durationMs: state.durationMillis,
    permission,
    start,
    stop,
  };
}
