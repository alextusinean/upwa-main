export interface WASMBarcodeReaderModule {
  onRuntimeInitialized: (() => void) | null;

  _scan_image(ptr: number, width: number, height: number): number;
  _scan_image_rgba(ptr: number, width: number, height: number): number;
  _create_buffer(width: number, height: number): number;
  _destroy_buffer(ptr: number): void;
  _destroy_scanner: () => void;

  HEAP8: Int8Array;
  HEAPU8: Uint8Array;
  HEAP32: Int32Array;

  UTF8ToString(ptr: number): string;
  writeArrayToMemory: (array: Uint8ClampedArray, ptr: number) => void;

  calledRun?: boolean;
}

const WASMBarcodeReader: () => Promise<WASMBarcodeReaderModule>;

export = WASMBarcodeReader;
