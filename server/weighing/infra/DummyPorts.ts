import type { OrgaTexAdapter } from '../../adapters/orgatex/OrgaTexAdapter.js';
import type { ScaleAdapter } from '../../adapters/scale/ScaleAdapter.js';
import type { ScannerAdapter } from '../../adapters/scanner/ScannerAdapter.js';
import type { PrinterAdapter } from '../../adapters/printer/PrinterAdapter.js';
import type { OrgaTexPort, PrinterPort, ScalePort, ScannerPort } from '../ports/ports.js';
import type { MassUnit } from '../domain/types.js';

export function createOrgaTexPort(adapter: OrgaTexAdapter): OrgaTexPort {
  return {
    async getBatch(batchId) {
      const batch = await adapter.getBatch(batchId);
      return {
        id: batch.id,
        order: batch.order,
        machine: batch.machine,
        shade: batch.shade,
        fabric: batch.fabric,
      };
    },
    async getRecipe(batchId) {
      const recipe = await adapter.getRecipe(batchId);
      return {
        components: recipe.components.map((c) => ({
          id: c.id,
          order: c.order,
          name: c.name,
          code: c.code,
          target: c.target,
          unit: c.unit as MassUnit,
          min: c.min,
          max: c.max,
          lot: c.lot,
          container: c.container,
          tare: c.tare,
          scaleHint: c.scaleHint,
        })),
      };
    },
    async postConsumption(input) {
      const record = await adapter.postConsumption({
        batchId: input.batchId,
        operator: input.operator,
        completedAt: input.completedAt,
        idempotencyKey: input.idempotencyKey,
        components: input.components,
      });
      return { consumptionId: record.id };
    },
  };
}

export function createScalePort(adapter: ScaleAdapter): ScalePort {
  return {
    async selectScale(input) {
      const selection = await adapter.selectScale(input);
      return {
        scaleId: selection.scaleId,
        label: selection.label,
        class: selection.class,
      };
    },
    async getWeight(scaleId) {
      const weight = await adapter.getWeight(scaleId);
      return { net: weight.net, unit: weight.unit as MassUnit };
    },
    async tare(scaleId) {
      await adapter.tare(scaleId);
    },
  };
}

export function createScannerPort(adapter: ScannerAdapter): ScannerPort {
  return {
    async verify(input) {
      await adapter.verify(input);
    },
  };
}

export function createPrinterPort(adapter: PrinterAdapter): PrinterPort {
  return {
    async printTicket(payload) {
      const ticket = await adapter.printTicket(payload);
      return {
        ticketId: ticket.id,
        printStatus: 'printed',
        preview: ticket.preview,
      };
    },
  };
}
