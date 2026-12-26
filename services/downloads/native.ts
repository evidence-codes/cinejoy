import { EventEmitter, requireNativeModule } from 'expo-modules-core';

type NativeDownloadManager = {
  startDirect(id: string, url: string, filename: string): Promise<string>;
  startHLS(id: string, url: string, filename: string): Promise<string>;
  cancel(id: string): Promise<void>;
  pause(id: string): Promise<void>;
  resume(id: string): Promise<void>;
  activeDownloads(): Promise<string[]>;
  playOffline(id: string, uri: string, positionSeconds: number): Promise<void>;
};

export type NativeProgress = {
  id: string;
  bytesWritten: number;
  bytesTotal: number | null;
  progress?: number;
};
export type NativeCompleted = {
  id: string;
  localUri: string;
  bytesWritten: number;
  bytesTotal: number | null;
  sourceKind: 'file' | 'hls';
};
export type NativeFailure = { id: string; message: string };
export type NativeCancelled = { id: string };
export type PlaybackProgress = { id: string; positionSeconds: number; durationSeconds: number | null; lastWatchedAt: number };

const native = requireNativeModule<NativeDownloadManager>('CineJoyDownloadManager');
const events = new EventEmitter(native);

export const downloadEvents = {
  onProgress: (listener: (event: NativeProgress) => void) => events.addListener('downloadProgress', listener),
  onCompleted: (listener: (event: NativeCompleted) => void) => events.addListener('downloadCompleted', listener),
  onFailed: (listener: (event: NativeFailure) => void) => events.addListener('downloadFailed', listener),
  onCancelled: (listener: (event: NativeCancelled) => void) => events.addListener('downloadCancelled', listener),
  onPlaybackProgress: (listener: (event: PlaybackProgress) => void) => events.addListener('playbackProgress', listener),
};

export const nativeDownloads = native;
