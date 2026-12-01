export class WeighingDomainError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'WeighingDomainError';
  }
}

export class SessionNotFoundError extends WeighingDomainError {
  constructor(sessionId: string) {
    super('SESSION_NOT_FOUND', `Session not found: ${sessionId}`);
  }
}

export class OperatorRequiredError extends WeighingDomainError {
  constructor() {
    super('OPERATOR_REQUIRED', 'operator is required to start a weighing session');
  }
}

export class ConfirmRejectedError extends WeighingDomainError {
  constructor(state: string) {
    super('CONFIRM_REJECTED', `Confirm rejected: result state is ${state}`);
  }
}

export class TareBlockedError extends WeighingDomainError {
  constructor(net: number, unit: string) {
    super(
      'TARE_BLOCKED_NOT_EMPTY',
      `Re-tare rejected: net weight ${net} ${unit} is not near zero. Empty the container or remove material before tare (cannot hide under/over weight).`,
    );
  }
}

export class ProgressionLockedError extends WeighingDomainError {
  constructor(message: string) {
    super('PROGRESSION_LOCKED', message);
  }
}

export class NoCurrentComponentError extends WeighingDomainError {
  constructor() {
    super('NO_CURRENT_COMPONENT', 'No current component in session');
  }
}

export class BatchIncompleteError extends WeighingDomainError {
  constructor() {
    super('BATCH_INCOMPLETE', 'Cannot complete batch: outstanding components remain');
  }
}

export class WritebackRequiredError extends WeighingDomainError {
  constructor() {
    super(
      'WRITEBACK_REQUIRED',
      'Print blocked until OrgaTEX write-back succeeded (Ordering A)',
    );
  }
}

export class WritebackFailedError extends WeighingDomainError {
  constructor(message: string) {
    super('WRITEBACK_FAILED', message);
  }
}

export class PrintFailedError extends WeighingDomainError {
  constructor(message: string) {
    super('PRINT_FAILED', message);
  }
}

export class SummaryNotReadyError extends WeighingDomainError {
  constructor() {
    super('SUMMARY_NOT_READY', 'Summary requires all components confirmed');
  }
}
