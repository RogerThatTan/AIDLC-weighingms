export type DeviceStatusCode = 'READY' | 'FAULT' | 'UNAVAILABLE';

/** FR-02 batch selection scan vs FR-04 material identity scan. */
export type ScanKind = 'batch' | 'material';

export interface ScanVerifyRequest {
  kind: ScanKind;
  /** Expected batch id (e.g. B-24187) or material code (e.g. DYE-4471). */
  expectedCode: string;
  /** Value read from Dummy Scanner. */
  scannedCode: string;
}

export interface ScanVerifySuccess {
  ok: true;
  kind: ScanKind;
  expectedCode: string;
  scannedCode: string;
  matched: true;
}

export interface ScannerDeviceInfo {
  id: string;
  label: string;
  status: DeviceStatusCode;
}

export class ScannerUnavailableError extends Error {
  readonly code = 'SCANNER_UNAVAILABLE';

  constructor(message: string) {
    super(message);
    this.name = 'ScannerUnavailableError';
  }
}

export class ScannerMismatchError extends Error {
  readonly code = 'SCANNER_MISMATCH';

  constructor(message: string) {
    super(message);
    this.name = 'ScannerMismatchError';
  }
}

export class ScannerValidationError extends Error {
  readonly code = 'SCANNER_VALIDATION';

  constructor(message: string) {
    super(message);
    this.name = 'ScannerValidationError';
  }
}
