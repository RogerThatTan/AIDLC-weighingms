import { config } from '../../config.js';
import type { ScannerAdapter } from './ScannerAdapter.js';
import type {
  DeviceStatusCode,
  ScannerDeviceInfo,
  ScanVerifyRequest,
  ScanVerifySuccess,
} from './types.js';
import {
  ScannerMismatchError,
  ScannerUnavailableError,
  ScannerValidationError,
} from './types.js';

export class DummyScannerAdapter implements ScannerAdapter {
  private status: DeviceStatusCode = 'READY';

  constructor(
    private readonly options: {
      forceUnavailable?: boolean;
      initialStatus?: DeviceStatusCode;
    } = {},
  ) {
    if (options.initialStatus) this.status = options.initialStatus;
  }

  private assertReady(): void {
    if (this.options.forceUnavailable ?? config.forceScannerUnavailable) {
      throw new ScannerUnavailableError('Dummy Scanner is unavailable (training flag)');
    }
    if (this.status === 'UNAVAILABLE' || this.status === 'FAULT') {
      throw new ScannerUnavailableError(`Dummy Scanner status is ${this.status}`);
    }
  }

  async getStatus(): Promise<ScannerDeviceInfo> {
    const forced = this.options.forceUnavailable ?? config.forceScannerUnavailable;
    return {
      id: 'scanner-1',
      label: 'Dummy barcode scanner',
      status: forced ? 'UNAVAILABLE' : this.status,
    };
  }

  async setTrainingStatus(status: DeviceStatusCode): Promise<ScannerDeviceInfo> {
    if (!['READY', 'FAULT', 'UNAVAILABLE'].includes(status)) {
      throw new ScannerValidationError(`Invalid scanner status: ${String(status)}`);
    }
    this.status = status;
    return this.getStatus();
  }

  async verify(request: ScanVerifyRequest): Promise<ScanVerifySuccess> {
    this.assertReady();

    if (request.kind !== 'batch' && request.kind !== 'material') {
      throw new ScannerValidationError('kind must be "batch" or "material"');
    }
    if (!request.expectedCode || typeof request.expectedCode !== 'string') {
      throw new ScannerValidationError('expectedCode is required');
    }
    if (!request.scannedCode || typeof request.scannedCode !== 'string') {
      throw new ScannerValidationError('scannedCode is required');
    }

    const expected = request.expectedCode.trim();
    const scanned = request.scannedCode.trim();
    if (expected !== scanned) {
      throw new ScannerMismatchError(
        `${request.kind} scan mismatch: expected ${expected}, got ${scanned}`,
      );
    }

    return {
      ok: true,
      kind: request.kind,
      expectedCode: expected,
      scannedCode: scanned,
      matched: true,
    };
  }
}
