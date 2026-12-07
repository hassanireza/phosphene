import { Store } from "../core/Emitter";
import { MathUtil } from "../core/math";

export interface PlayerState {
  readonly ready: boolean;
  readonly playing: boolean;
  readonly ended: boolean;
  readonly seeking: boolean;
  readonly time: number;
  readonly duration: number;
  /** End of the furthest buffered range, in seconds. */
  readonly buffered: number;
  readonly muted: boolean;
  readonly loop: boolean;
  readonly rate: number;
  readonly fullscreen: boolean;
  readonly failed: boolean;
}

const RATES = [0.5, 1, 1.5, 2] as const;

/** Preferences that survive switching films within a visit. */
class SessionPrefs {
  static muted = false;
  static loop = true;
}

type FullscreenVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };
type FullscreenDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type FullscreenEl = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };

/**
 * Wraps one HTMLVideoElement. React renders the chrome, this class owns every
 * media behaviour: transport, frame stepping, scrubbing, rate, loop, mute and
 * fullscreen (including the iOS video-only fullscreen fallback).
 */
export class PlayerController extends Store<PlayerState> {
  private video: HTMLVideoElement | null = null;
  private frameRate: number;
  private seekingByUser = false;
  private resumeAfterScrub = false;

  constructor(frameRate = 30) {
    super({
      ready: false,
      playing: false,
      ended: false,
      seeking: false,
      time: 0,
      duration: 0,
      buffered: 0,
      muted: SessionPrefs.muted,
      loop: SessionPrefs.loop,
      rate: 1,
      fullscreen: false,
      failed: false,
    });
    this.frameRate = frameRate;
  }

  private static readonly EVENTS = [
    "loadedmetadata",
    "durationchange",
    "canplay",
    "play",
    "pause",
    "ended",
    "timeupdate",
    "progress",
    "seeking",
    "seeked",
    "error",
    "volumechange",
    "ratechange",
  ] as const;

  attach(video: HTMLVideoElement, host: HTMLElement): void {
    this.detach();
    this.video = video;
    this.host = host;
    video.muted = this.state.muted;
    video.loop = this.state.loop;
    video.playbackRate = this.state.rate;
    for (const name of PlayerController.EVENTS) video.addEventListener(name, this.sync);
    document.addEventListener("fullscreenchange", this.syncFullscreen);
    document.addEventListener("webkitfullscreenchange", this.syncFullscreen);
    this.sync();
  }

  detach(): void {
    const v = this.video;
    if (!v) return;
    for (const name of PlayerController.EVENTS) v.removeEventListener(name, this.sync);
    document.removeEventListener("fullscreenchange", this.syncFullscreen);
    document.removeEventListener("webkitfullscreenchange", this.syncFullscreen);
    v.pause();
    this.video = null;
    this.host = null;
  }

  private host: HTMLElement | null = null;

  /** Live playhead in seconds, read straight from the element for smooth UI. */
  get liveTime(): number {
    return this.video?.currentTime ?? 0;
  }

  private readonly sync = (): void => {
    const v = this.video;
    if (!v) return;
    let buffered = 0;
    for (let i = 0; i < v.buffered.length; i++) {
      if (v.buffered.start(i) <= v.currentTime + 0.25) buffered = Math.max(buffered, v.buffered.end(i));
    }
    this.setState({
      ready: v.readyState >= 1,
      playing: !v.paused && !v.ended,
      ended: v.ended,
      seeking: v.seeking,
      time: v.currentTime,
      duration: Number.isFinite(v.duration) ? v.duration : 0,
      buffered,
      muted: v.muted,
      rate: v.playbackRate,
      failed: v.error !== null,
    });
  };

  private readonly syncFullscreen = (): void => {
    const doc = document as FullscreenDoc;
    const el = doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
    this.setState({ fullscreen: el !== null && el === this.host });
  };

  play(): void {
    this.video?.play().catch(() => undefined);
  }

  pause(): void {
    this.video?.pause();
  }

  toggle(): void {
    const v = this.video;
    if (!v) return;
    if (v.paused || v.ended) this.play();
    else this.pause();
  }

  seekTo(seconds: number): void {
    const v = this.video;
    if (!v || !this.state.duration) return;
    v.currentTime = MathUtil.clamp(seconds, 0, this.state.duration);
    this.sync();
  }

  seekBy(delta: number): void {
    if (!this.video) return;
    this.seekTo(this.video.currentTime + delta);
  }

  /** Step one frame at the film's frame rate. */
  stepFrame(dir: -1 | 1): void {
    this.pause();
    this.seekBy(dir / this.frameRate);
  }

  /** Scrubbing pauses playback and resumes it on release, like native players. */
  beginScrub(): void {
    const v = this.video;
    if (!v || this.seekingByUser) return;
    this.seekingByUser = true;
    this.resumeAfterScrub = !v.paused;
    v.pause();
  }

  scrubTo(fraction: number): void {
    this.seekTo(MathUtil.clamp(fraction) * this.state.duration);
  }

  endScrub(): void {
    if (!this.seekingByUser) return;
    this.seekingByUser = false;
    if (this.resumeAfterScrub) this.play();
  }

  toggleMute(): void {
    const v = this.video;
    if (!v) return;
    v.muted = !v.muted;
    SessionPrefs.muted = v.muted;
    this.sync();
  }

  toggleLoop(): void {
    const v = this.video;
    if (!v) return;
    v.loop = !v.loop;
    SessionPrefs.loop = v.loop;
    this.setState({ loop: v.loop });
  }

  cycleRate(): void {
    const v = this.video;
    if (!v) return;
    const i = RATES.findIndex((r) => r === v.playbackRate);
    v.playbackRate = RATES[(i + 1) % RATES.length];
    this.sync();
  }

  async toggleFullscreen(): Promise<void> {
    const doc = document as FullscreenDoc;
    const host = this.host as FullscreenEl | null;
    const video = this.video as FullscreenVideo | null;
    if (!host || !video) return;
    try {
      if (this.state.fullscreen) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else doc.webkitExitFullscreen?.();
      } else if (host.requestFullscreen) {
        await host.requestFullscreen();
      } else if (host.webkitRequestFullscreen) {
        await host.webkitRequestFullscreen();
      } else {
        // iPhone Safari only allows fullscreen on the video element itself.
        video.webkitEnterFullscreen?.();
      }
    } catch {
      video.webkitEnterFullscreen?.();
    }
  }
}
