import { metrics } from '@opentelemetry/api';

const meter = metrics.getMeter('passos.shifts');
export const activeShiftCoverage = meter.createHistogram('passos.shifts.coverage');
export const shiftHandoffs = meter.createCounter('passos.shifts.handoffs');
export const shiftForceCloses = meter.createCounter('passos.shifts.force_closes');
export const shiftExpiredSessions = meter.createCounter('passos.shifts.expired_sessions');
export const shiftPendingQueue = meter.createHistogram('passos.shifts.pending_queue');
export const shiftUnresolvedIncidents = meter.createHistogram('passos.shifts.incidents');
export const shiftAssignmentDenials = meter.createCounter('passos.shifts.assignment_denials');
