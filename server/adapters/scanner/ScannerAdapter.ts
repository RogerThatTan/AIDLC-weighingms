import type {
  DeviceStatusCode,
  ScannerDeviceInfo,
  ScanVerifyRequest,
  ScanVerifySuccess,
} from './types.js';

export interface ScannerAdapter {
  getStatus(): Promise<ScannerDeviceInfo>;
  setTrainingStatus(status: DeviceStatusCode): Promise<ScannerDeviceInfo>;
  verify(request: ScanVerifyRequest): Promise<ScanVerifySuccess>;
}
