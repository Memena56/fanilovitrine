import { Component, EventEmitter, Input, NgZone, OnDestroy, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

/** A finished recording: the sound file and how long it lasts. */
export interface VoiceRecording {
  blob: Blob;
  seconds: number;
}

type RecorderState = 'idle' | 'starting' | 'recording' | 'recorded';

/**
 * Voice recorder for the Ivotoerana report: record, stop, listen back, delete and record again.
 * Recording stops on its own after `maxSeconds`. The parent keeps the recording (`value`),
 * so it is not lost when the person goes back to an earlier step of the form.
 */
@Component({
  selector: 'app-voice-recorder',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './voice-recorder.component.html',
})
export class VoiceRecorderComponent implements OnInit, OnDestroy {
  @Input() value: VoiceRecording | null = null;
  @Output() valueChange = new EventEmitter<VoiceRecording | null>();
  /** True while the microphone is recording (the form should not be sent then). */
  @Output() recordingChange = new EventEmitter<boolean>();
  /** Longest recording, in seconds (5 minutes). */
  @Input() maxSeconds = 300;

  state: RecorderState = 'idle';
  elapsed = 0;
  playbackUrl = '';
  error = '';
  notice = '';
  readonly supported =
    typeof window !== 'undefined' &&
    typeof (window as any).MediaRecorder !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia;

  private recorder?: MediaRecorder;
  private stream?: MediaStream;
  private chunks: Blob[] = [];
  private timer?: ReturnType<typeof setInterval>;
  private startedAt = 0;
  private discardOnStop = false;

  constructor(private zone: NgZone) {}

  ngOnInit(): void {
    if (this.value) this.show(this.value);
  }

  ngOnDestroy(): void {
    // Leaving the step while recording: drop the unfinished recording.
    this.discardOnStop = true;
    this.stopEverything();
    this.revoke();
  }

  get limitLabel(): string {
    return this.format(this.maxSeconds);
  }

  format(seconds: number): string {
    const s = Math.max(0, Math.round(seconds));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  async start(): Promise<void> {
    this.error = '';
    this.notice = '';
    if (!this.supported) {
      this.error = "Tsy afaka mandrakitra feo amin'ity navigateur ity. Soraty eto ambany ny zava-nitranga.";
      return;
    }
    this.state = 'starting';
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err: any) {
      this.state = this.value ? 'recorded' : 'idle';
      this.error = this.permissionMessage(err?.name);
      return;
    }

    const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
      .find((t) => MediaRecorder.isTypeSupported?.(t));
    try {
      this.recorder = new MediaRecorder(this.stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 64000 });
    } catch {
      this.stopEverything();
      this.state = this.value ? 'recorded' : 'idle';
      this.error = "Tsy afaka mandrakitra feo amin'ity navigateur ity. Soraty eto ambany ny zava-nitranga.";
      return;
    }

    this.chunks = [];
    this.discardOnStop = false;
    this.recorder.ondataavailable = (e) => e.data.size && this.chunks.push(e.data);
    this.recorder.onstop = () => this.zone.run(() => this.finish());
    this.recorder.start(1000);
    this.startedAt = Date.now();
    this.elapsed = 0;
    this.state = 'recording';
    this.recordingChange.emit(true);
    this.timer = setInterval(() => {
      this.elapsed = (Date.now() - this.startedAt) / 1000;
      if (this.elapsed >= this.maxSeconds) {
        this.notice = `Tapitra ny ${this.maxSeconds / 60} minitra: najanona ho azy ny fandraketana.`;
        this.stop();
      }
    }, 250);
  }

  stop(): void {
    if (this.recorder?.state === 'recording') this.recorder.stop();
    else this.stopEverything();
  }

  /** Delete the recording (the person can record again). */
  remove(): void {
    this.revoke();
    this.state = 'idle';
    this.elapsed = 0;
    this.notice = '';
    this.valueChange.emit(null);
  }

  private finish(): void {
    const seconds = Math.min(this.maxSeconds, (Date.now() - this.startedAt) / 1000);
    const type = this.recorder?.mimeType || this.chunks[0]?.type || 'audio/webm';
    const blob = new Blob(this.chunks, { type });
    this.stopEverything();
    if (this.discardOnStop) return;
    if (!blob.size || seconds < 1) {
      this.state = 'idle';
      this.error = 'Fohy loatra ny feo voaraikitra. Andramo indray.';
      this.valueChange.emit(null);
      return;
    }
    const recording = { blob, seconds: Math.round(seconds) };
    this.show(recording);
    this.valueChange.emit(recording);
  }

  private show(recording: VoiceRecording): void {
    this.revoke();
    this.playbackUrl = URL.createObjectURL(recording.blob);
    this.elapsed = recording.seconds;
    this.state = 'recorded';
  }

  private stopEverything(): void {
    if (this.timer) this.recordingChange.emit(false);
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
    if (this.recorder && this.recorder.state !== 'inactive') {
      this.recorder.onstop = null;
      this.recorder.stop();
    }
    this.recorder = undefined;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = undefined;
  }

  private revoke(): void {
    if (this.playbackUrl) URL.revokeObjectURL(this.playbackUrl);
    this.playbackUrl = '';
  }

  private permissionMessage(name?: string): string {
    switch (name) {
      case 'NotAllowedError':
      case 'SecurityError':
        return "Tsy nahazo alalana hampiasa ny mikrô. Omeo alalana ao amin'ny navigateur (eo akaikin'ny adiresy), na soraty eto ambany ny zava-nitranga.";
      case 'NotFoundError':
      case 'OverconstrainedError':
        return 'Tsy nahitana mikrô tamin\'ity fitaovana ity. Soraty eto ambany ny zava-nitranga.';
      case 'NotReadableError':
        return "Misy fampiharana hafa mampiasa ny mikrô. Akatony izy io dia andramo indray, na soraty eto ambany ny zava-nitranga.";
      default:
        return "Tsy nety nanomboka ny fandraketana. Andramo indray, na soraty eto ambany ny zava-nitranga.";
    }
  }
}
