import { BEEP_DATA_URI } from './beep';

import type { WASMBarcodeReaderModule } from './wasm-barcode-reader.d.ts';
import WASMBarcodeReader from './wasm-barcode-reader.js';

declare global {
  var WASMBarcodeReaderGlobal: {
    processResult?: (symbol: number, data: number, polygon: number, polygon_size: number) => void;
  };
}

export interface ScannerOptions {
  container: HTMLElement;
  onDetect: (result: ScanResult) => void;
  onError?: (error: Error) => void;
  scanInterval?: number;
  beepOnDetect?: boolean;
  facingMode?: 'environment' | 'user';
  deviceId?: string;
  scanRegion?: { width: number; height: number };
  previewCanvas?: HTMLCanvasElement;
  resolutionScale?: number;
}

export interface ScanResult {
  symbol: string;
  data: string;
  polygon: number[];
}

const ROTATION_ANGLES = [0, Math.PI / 6, -Math.PI / 6];

export class BarcodeScannerWrapper {
  private readonly container: HTMLElement;
  private readonly onDetect: (result: ScanResult) => void;
  private readonly onError: (error: Error) => void;
  private readonly scanInterval: number;
  private readonly beepOnDetect: boolean;
  private readonly facingMode: 'environment' | 'user';
  private readonly deviceId?: string;
  private readonly allowedFormats?: string[];
  private readonly regionWidth: number;
  private readonly regionHeight: number;
  private readonly resolutionScale: number;

  private _isRunning = false;
  private video: HTMLVideoElement | null = null;
  private polyCanvas: HTMLCanvasElement | null = null;
  private polyCtx: CanvasRenderingContext2D | null = null;
  private offscreen: OffscreenCanvas | HTMLCanvasElement | null = null;
  private offCtx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D | null = null;
  private overlayRoot: HTMLElement | null = null;
  private stream: MediaStream | null = null;
  private rafId: number | null = null;
  private lastScanTime = 0;
  private wasmApi: WASMBarcodeReaderModule | null = null;
  private beepAudio: HTMLAudioElement | null = null;
  private previewCanvas: HTMLCanvasElement | null = null;
  private previewCtx: CanvasRenderingContext2D | null = null;

  private cameraWidth = 0;
  private cameraHeight = 0;
  private barcodeWidth = 0;
  private barcodeHeight = 0;
  private barcodeOffsetX = 0;
  private barcodeOffsetY = 0;

  private detectedThisTick = false;
  private hadDetectionLastTick = false;

  private polyScaleX = 0;
  private polyScaleY = 0;
  private scratchPoly: number[] = [];
  
  private wasmBufferPtr = 0;

  get isRunning(): boolean {
    return this._isRunning;
  }

  constructor(options: ScannerOptions) {
    this.container = options.container;
    this.onDetect = options.onDetect;
    this.onError = options.onError ?? ((e: Error) => console.error('[BarcodeScannerWrapper]', e));
    this.scanInterval = options.scanInterval ?? 150;
    this.beepOnDetect = options.beepOnDetect ?? true;
    this.facingMode = options.facingMode ?? 'environment';
    this.deviceId = options.deviceId;
    this.regionWidth = options.scanRegion?.width ?? 0.702;
    this.regionHeight = options.scanRegion?.height ?? 0.242;
    this.resolutionScale = options.resolutionScale ?? 1.5;
    this.previewCanvas = options.previewCanvas ?? null;
  }

  async start(): Promise<void> {
    if (this._isRunning) return;

    try {
      this.setupDOM();
      await this.loadWasm();
      await this.startCamera();
      this.setupResultHandler();
      this.startScanLoop();
      this._isRunning = true;
    } catch (err) {
      this.stop();
      const error = err instanceof Error ? err : new Error(String(err));
      this.onError(error);
    }
  }

  stop(): void {
    this.stopScanLoop();
    this.stopCamera();
    this.teardownDOM();
    if (this.wasmApi) {
      if (this.wasmBufferPtr) {
        this.wasmApi._destroy_buffer(this.wasmBufferPtr);
        this.wasmBufferPtr = 0;
      }

      this.wasmApi._destroy_scanner();
    }

    this._isRunning = false;
  }

  async toggleTorch(): Promise<boolean> {
    const track = this.stream?.getVideoTracks()[0];
    if (!track) return false;

    const capabilities = track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
    if (!capabilities.torch) return false;

    const settings = track.getSettings() as MediaTrackSettings & { torch?: boolean };
    const newState = !settings.torch;

    await track.applyConstraints({
      advanced: [{ torch: newState } as MediaTrackConstraintSet],
    });

    return newState;
  }

  private createOverlay(container: HTMLElement, widthRatio: number, heightRatio: number): HTMLElement {
    const scanW = `${(widthRatio * 100).toFixed(2)}%`;
    const scanH = `${(heightRatio * 100).toFixed(2)}%`;
    const scanX = `${(((1 - widthRatio) / 2) * 100).toFixed(2)}%`;
    const scanY = `${(((1 - heightRatio) / 2) * 100).toFixed(2)}%`;

    const root = document.createElement('div');
    root.style.pointerEvents = 'none';
    root.style.position = 'absolute';
    root.style.zIndex = '10';
    root.style.inset = '0';

    const mask = document.createElement('div');
    mask.style.boxShadow = '0 0 0 100vmax rgba(0, 0, 0, .7)';
    mask.style.border = '1px solid #acacac';
    mask.style.borderRadius = '5px';
    mask.style.position = 'absolute';
    mask.style.top = scanY;
    mask.style.left = scanX;
    mask.style.width = scanW;
    mask.style.height = scanH;

    const watermark = document.createElement('span');
    watermark.innerText = 'powered by alex@tusinean.ro';
    watermark.style.color = '#acacac';
    watermark.style.fontSize = '10px';
    watermark.style.position = 'absolute';
    watermark.style.textAlign = 'right';
    watermark.style.bottom = '-15px';
    watermark.style.right = '0px';
    mask.appendChild(watermark);

    root.appendChild(mask);
    container.appendChild(root);
    return root;
  }

  private setupDOM(): void {
    const pos = getComputedStyle(this.container).position;
    if (pos === 'static')
      this.container.style.position = 'relative';

    this.cameraWidth = this.container.clientWidth;
    this.cameraHeight = this.container.clientHeight;
    if (this.cameraWidth === 0 || this.cameraHeight === 0)
      throw new Error('Container has zero size. Ensure it is visible and has explicit width/height before calling start().');

    this.barcodeWidth = Math.floor(this.cameraWidth * this.regionWidth);
    this.barcodeHeight = Math.floor(this.cameraHeight * this.regionHeight);
    this.barcodeOffsetX = Math.floor((this.cameraWidth - this.barcodeWidth) / 2);
    this.barcodeOffsetY = Math.floor((this.cameraHeight - this.barcodeHeight) / 2);

    this.video = document.createElement('video');
    Object.assign(this.video.style, {
      width: '100%',
      height: '100%',
      objectFit: 'cover',
    });

    this.video.setAttribute('autoplay', '');
    this.video.setAttribute('muted', '');
    this.video.setAttribute('playsinline', '');
    this.video.muted = true;
    this.container.appendChild(this.video);

    this.polyCanvas = document.createElement('canvas');
    this.polyCanvas.width = this.cameraWidth;
    this.polyCanvas.height = this.cameraHeight;
    Object.assign(this.polyCanvas.style, {
      position: 'absolute',
      left: '0',
      top: '0',
      pointerEvents: 'none',
    });

    this.container.appendChild(this.polyCanvas);
    this.polyCtx = this.polyCanvas.getContext('2d');
    if (!this.polyCtx)
      throw new Error('Failed to get 2D context for polygon overlay canvas.');
    
    const ow = Math.round(this.barcodeWidth * this.resolutionScale);
    const oh = Math.round(this.barcodeHeight * this.resolutionScale);
    if (typeof OffscreenCanvas !== 'undefined')
      this.offscreen = new OffscreenCanvas(ow, oh);
    else {
      const c = document.createElement('canvas');
      c.width = ow;
      c.height = oh;

      this.offscreen = c;
    }

    this.offCtx = this.offscreen.getContext('2d', { willReadFrequently: true });
    if (!this.offCtx)
      throw new Error('Failed to get 2D context for offscreen canvas.');

    this.polyScaleX = this.barcodeWidth / this.offscreen.width;
    this.polyScaleY = this.barcodeHeight / this.offscreen.height;
    this.overlayRoot = this.createOverlay(this.container, this.regionWidth, this.regionHeight);

    if (this.beepOnDetect)
      this.beepAudio = new Audio(BEEP_DATA_URI);

    if (this.previewCanvas) {
      this.previewCanvas.width = Math.round(this.barcodeWidth * this.resolutionScale);
      this.previewCanvas.height = Math.round(this.barcodeHeight * this.resolutionScale) * ROTATION_ANGLES.length;
      this.previewCtx = this.previewCanvas.getContext('2d');
    }
  }

  private teardownDOM(): void {
    if (this.overlayRoot) {
      this.overlayRoot.remove();
      this.overlayRoot = null;
    }

    this.video?.remove();
    this.video = null;
    this.polyCanvas?.remove();
    this.polyCanvas = null;
    this.polyCtx = null;
    this.offscreen = null;
    this.offCtx = null;
    this.beepAudio = null;
    this.previewCtx = null;
  }

  private async loadWasm(): Promise<void> {
    this.wasmApi = await WASMBarcodeReader();

    return new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('WASM load timeout')), 15_000);
      const init = (): void => {
        clearTimeout(timeout);
        try {
          if (this.offscreen) {
            this.wasmBufferPtr = this.wasmApi!._create_buffer(this.offscreen.width, this.offscreen.height);
            if (!this.wasmBufferPtr) throw new Error('Failed to allocate WASM scan buffer');
          }

          resolve();
        } catch (e) {
          reject(e);
        }
      };

      if (this.wasmApi!.calledRun)
        init();
      else {
        const prev = this.wasmApi!.onRuntimeInitialized;
        this.wasmApi!.onRuntimeInitialized = () => {
          prev?.();
          init();
        };
      }
    });
  }

  private async startCamera(): Promise<void> {
    if (!this.video)
      throw new Error('DOM not set up');

    const desiredSize = Math.round(this.cameraWidth * this.resolutionScale);
    const constraints: MediaStreamConstraints = {
      video: {
        width: desiredSize,
        height: desiredSize,
        facingMode: this.facingMode,
        resizeMode: 'crop-and-scale' as string,
        aspectRatio: { ideal: 1 },
        deviceId: this.deviceId,
      } as MediaTrackConstraints,
    };

    this.stream = await navigator.mediaDevices.getUserMedia(constraints);
    this.video.srcObject = this.stream;
    await this.video.play();
  }

  private stopCamera(): void {
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }

      this.stream = null;
    }

    if (this.video)
      this.video.srcObject = null;
  }

  private resultHandler(symbol: string, data: string, polygon: Int32Array): void {
    if (!data)
      return;

    if (this.allowedFormats && !this.allowedFormats.includes(symbol.toLowerCase()))
      return;

    this.detectedThisTick = true;

    // Convert polygon from offscreen-canvas coords to container coords
    // using cached scale factors. Reuse scratchPoly for drawPoly to
    // avoid allocating a new array; copy to a fresh array for the
    // consumer's ScanResult (they may hold a reference to it).
    const sp = this.scratchPoly;
    sp.length = polygon.length;
    for (let i = 0; i < polygon.length; i += 2) {
      sp[i] = polygon[i] * this.polyScaleX + this.barcodeOffsetX;
      sp[i + 1] = polygon[i + 1] * this.polyScaleY + this.barcodeOffsetY;
    }

    this.drawPoly(sp);
    if (this.beepOnDetect && this.beepAudio) {
      this.beepAudio.play()
        .catch(e => console.error(e));
    }
    
    this.onDetect({ symbol, data, polygon: sp.slice() });
  }

  private setupResultHandler(): void {
    window.WASMBarcodeReaderGlobal = {};
    window.WASMBarcodeReaderGlobal.processResult = (symbol, data, polygon, polygon_size) => {
      const coordinates = new Int32Array(
        this.wasmApi!.HEAP32.buffer,
        polygon,
        polygon_size * 2
      );

      this.resultHandler(this.wasmApi!.UTF8ToString(symbol), this.wasmApi!.UTF8ToString(data), coordinates);
    };
  }

  private startScanLoop(): void {
    const loop = (now: number): void => {
      if (now - this.lastScanTime >= this.scanInterval) {
        this.scanTick();
        this.lastScanTime = now;
      }

      this.rafId = requestAnimationFrame(loop);
    };
    
    this.rafId = requestAnimationFrame(loop);
  }

  private stopScanLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /**
   * One scan tick: capture the barcode region, convert to grayscale,
   * and run through WASM. Uses rotation-based skew correction —
   * tries 0° first, then ±30° only if no barcode was found.
   */
  private scanTick(): void {
    if (!this.video || !this.offCtx || !this.offscreen || !this.wasmApi || !this.polyCtx)
      return;

    const videoW = this.video.videoWidth;
    const videoH = this.video.videoHeight;
    if (!videoW || !videoH)
      return;

    const scaleX = videoW / this.cameraWidth;
    const scaleY = videoH / this.cameraHeight;
    const srcX = this.barcodeOffsetX * scaleX;
    const srcY = this.barcodeOffsetY * scaleY;
    const srcW = this.barcodeWidth * scaleX;
    const srcH = this.barcodeHeight * scaleY;

    if (this.hadDetectionLastTick)
      this.polyCtx.clearRect(0, 0, this.cameraWidth, this.cameraHeight);

    const w = this.offscreen.width;
    const h = this.offscreen.height;

    if (this.previewCtx && this.previewCanvas)
      this.previewCtx.clearRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);

    for (let ai = 0; ai < ROTATION_ANGLES.length; ai++) {
      this.detectedThisTick = false;

      const angle = ROTATION_ANGLES[ai];
      if (angle !== 0) {
        this.offCtx.save();
        this.offCtx.translate(w / 2, h / 2);
        this.offCtx.rotate(angle);
        this.offCtx.translate(-w / 2, -h / 2);
      }

      this.offCtx.drawImage(
        this.video,
        srcX, srcY, srcW, srcH,
        0, 0, w, h,
      );

      if (angle !== 0)
        this.offCtx.restore();

      if (this.previewCtx)
        this.previewCtx.drawImage(this.offscreen, 0, 0, w, h, 0, ai * h, w, h);

      const imageData = this.offCtx.getImageData(0, 0, w, h);
      this.wasmApi.HEAPU8.set(imageData.data, this.wasmBufferPtr);
      this.wasmApi._scan_image_rgba(this.wasmBufferPtr, w, h);

      if (this.previewCtx) {
        const rowY = ai * h;
        if (this.detectedThisTick) {
          this.previewCtx.lineWidth = 3;
          this.previewCtx.strokeStyle = '#00ff88';
          this.previewCtx.strokeRect(1, rowY + 1, w - 2, h - 2);
        }

        const deg = Math.round(angle * 180 / Math.PI);
        this.previewCtx.font = 'bold 16px monospace';
        this.previewCtx.fillStyle = this.detectedThisTick ? '#00ff88' : 'rgba(255,255,255,0.7)';
        this.previewCtx.fillText(`${deg >= 0 ? '+' : ''}${deg}°`, 8, rowY + 22);
      }

      if (this.detectedThisTick)
        break;
    }

    this.hadDetectionLastTick = this.detectedThisTick;
  }

  // eslint-disable-next-line
  private drawPoly(_coords: number[]): void {
    // if (!this.polyCtx || coords.length < 4)
    //   return;

    // this.polyCtx.beginPath();
    // this.polyCtx.moveTo(coords[0], coords[1]);
    // for (let i = 2; i < coords.length; i += 2) {
    //   this.polyCtx.lineTo(coords[i], coords[i + 1]);
    // }

    // this.polyCtx.closePath();
    // this.polyCtx.lineWidth = 2;
    // this.polyCtx.strokeStyle = '#FF0000';
    // this.polyCtx.stroke();
  }
}
