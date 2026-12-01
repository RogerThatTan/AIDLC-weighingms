import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

export const config = {
  apiPort: Number(process.env.API_PORT ?? 3001),
  /**
   * Training-only: when true, every consumption write-back fails.
   * Set ORGATEX_FORCE_WRITEBACK_FAILURE=true
   */
  forceWritebackFailure: process.env.ORGATEX_FORCE_WRITEBACK_FAILURE === 'true',
  /**
   * Training-only: when true, list/get/recipe return unavailable errors.
   * Set ORGATEX_FORCE_UNAVAILABLE=true
   */
  forceUnavailable: process.env.ORGATEX_FORCE_UNAVAILABLE === 'true',
  seedPath: path.join(root, 'data', 'orgatex-seed.json'),
  consumptionPath: path.join(root, 'data', 'consumption.json'),
  scaleConfigPath: path.join(root, 'data', 'scale-config.json'),
  /**
   * Training-only: when true, scale list/weight/tare/select fail unavailable.
   * Set SCALE_FORCE_UNAVAILABLE=true
   */
  forceScaleUnavailable: process.env.SCALE_FORCE_UNAVAILABLE === 'true',
  ticketsPath: path.join(root, 'data', 'tickets.json'),
  ticketFixturePath: path.join(root, 'data', 'ticket-fixture.json'),
  sessionsPath: path.join(root, 'data', 'sessions.json'),
  weighingRecordsPath: path.join(root, 'data', 'weighing-records.json'),

  /** Training-only: Set SCANNER_FORCE_UNAVAILABLE=true */
  forceScannerUnavailable: process.env.SCANNER_FORCE_UNAVAILABLE === 'true',
  /** Training-only: Set PRINTER_FORCE_UNAVAILABLE=true */
  forcePrinterUnavailable: process.env.PRINTER_FORCE_UNAVAILABLE === 'true',
};
