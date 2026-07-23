import { Injectable } from '@nestjs/common';
import type { OperatorShiftService } from '@passos/application';

@Injectable()
export class ShiftContextGuard {
  constructor(private readonly shifts: OperatorShiftService) {}

  assert(input: {
    tenantId: string;
    shiftId: string;
    deviceId: string;
    operatorId: string;
    accessPointId: string;
    direction: 'entry' | 'exit';
    now: string;
  }) {
    return this.shifts.assertActiveContext(input);
  }
}
