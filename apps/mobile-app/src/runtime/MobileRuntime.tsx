import Constants from 'expo-constants';
import { randomUUID } from 'expo-crypto';
import { getLocales } from 'expo-localization';
import * as Network from 'expo-network';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import App from '../App';
import type { MobilePass } from '../features/pass-wallet/pass-wallet';
import {
  acknowledgeDeliveredPass,
  activateDeliveredPass,
  confirmMobileStaffDecision,
  evaluateMobileStaffPresentation,
  getMobileDeviceEnrollmentStatus,
  getMobileSessionContext,
  getMobileHostContext,
  createMobileVisitorInvitation,
  submitMobileDeviceEnrollment,
  startMobileOperatorShift,
  endMobileOperatorShift,
  handoffMobileOperatorShift,
  type MobileSessionContext,
  type MobileHostContext,
  createMobileIncident,
  getCurrentMobileOfflineBundle,
  syncMobileOfflineEvents,
} from '../platform/api/mobile-api';
import {
  createDeviceProof,
  createEnrollmentProof,
  loadOrCreateDeviceIdentity,
} from '../features/staff/enrollment/device-identity';
import type { StaffEnrollmentView } from '../features/staff/enrollment/StaffEnrollmentCard';
import {
  revokeOidcSession,
  signInWithOidc,
} from '../platform/authentication/oidc-session';
import type { MobileActivationTarget } from '../platform/linking/activation-link';
import type { CreateInvitationInput } from '../features/invitations/CreateInvitationCard';
import { principalFromSession } from '../platform/modes/session-principal';
import {
  clearMobileDeviceBinding,
  loadPassActivationGrants,
  clearMobileSession,
  loadMobileDeviceBinding,
  loadMobileSession,
  saveMobileDeviceBinding,
  savePassActivationGrant,
  saveMobileSession,
  type MobileDeviceBinding,
} from '../platform/secure-storage/secure-session-store';
import {
  readMobileRuntimeConfig,
  type MobileRuntimeConfig,
} from './runtime-config';
import {
  clearOfflineState,
  hasPendingOfflineEvents,
  installOfflineBundle,
  openOfflineDatabase,
} from '../features/staff/offline/sqlcipher-queue';
import {
  decryptOfflineProjection,
  verifyOfflineBundle,
} from '../features/staff/offline/signed-bundle';
import { MobileOfflineSynchronizer } from '../features/staff/offline/reconnect-sync';
import {
  evaluateOfflinePresentation,
  queueOfflineConfirmation,
  queueOfflineIncident,
} from '../features/staff/offline/offline-scan';

type BootstrapState =
  | { status: 'loading'; passes: readonly MobilePass[] }
  | { status: 'ready'; passes: readonly MobilePass[] }
  | { status: 'configuration-error'; passes: readonly MobilePass[] }
  | { status: 'storage-error'; passes: readonly MobilePass[] };

export function MobileRuntime(): React.JSX.Element {
  const language = useMemo<'ar' | 'en'>(
    () => (getLocales()[0]?.languageCode === 'ar' ? 'ar' : 'en'),
    [],
  );
  const config = useMemo(loadConfig, []);
  const [bootstrap, setBootstrap] = useState<BootstrapState>({
    status: config === null ? 'configuration-error' : 'loading',
    passes: [],
  });
  const [accountStatus, setAccountStatus] = useState<
    'signed-out' | 'signing-in' | 'signed-in' | 'failed'
  >('signed-out');
  const [verifiedSession, setVerifiedSession] =
    useState<MobileSessionContext | null>(null);
  const [hostContext, setHostContext] = useState<MobileHostContext | null>(
    null,
  );
  const [deviceBinding, setDeviceBinding] =
    useState<MobileDeviceBinding | null>(null);
  const [enrollmentOperation, setEnrollmentOperation] = useState<
    'idle' | 'submitting' | 'error'
  >('idle');
  const [offlineStatus, setOfflineStatus] = useState<
    'disabled' | 'preparing' | 'ready' | 'syncing' | 'failed'
  >('disabled');
  const principal = useMemo(
    () => principalFromSession(verifiedSession, deviceBinding?.device?.id),
    [deviceBinding?.device?.id, verifiedSession],
  );
  const activeOperation = useMemo(
    () =>
      deviceBinding?.device === undefined
        ? null
        : activeStaffOperation(verifiedSession, deviceBinding.device.id),
    [deviceBinding?.device, verifiedSession],
  );

  useEffect(() => {
    if (config === null || verifiedSession === null) {
      setHostContext(null);
      return;
    }
    const membership = verifiedSession.memberships.find(
      candidate =>
        candidate.permissions.includes('*') ||
        candidate.permissions.includes('invitations:manage'),
    );
    if (membership === undefined) {
      setHostContext(null);
      return;
    }
    let active = true;
    void loadMobileSession()
      .then(session => {
        if (session === null) throw new Error('MOBILE_SESSION_REQUIRED');
        return getMobileHostContext(
          { baseUrl: config.apiBaseUrl, language },
          { accessToken: session.accessToken, tenantId: membership.tenantId },
        );
      })
      .then(context => {
        if (active) setHostContext(context);
      })
      .catch(() => {
        if (active) setHostContext(null);
      });
    return () => {
      active = false;
    };
  }, [config, language, verifiedSession]);

  useEffect(() => {
    if (
      config === null ||
      activeOperation === null ||
      deviceBinding?.device?.offlineEligible !== true ||
      Object.keys(config.offlineSigningKeys).length === 0
    ) {
      setOfflineStatus('disabled');
      return;
    }
    let active = true;
    setOfflineStatus('preparing');
    void (async () => {
      const session = await loadMobileSession();
      if (session === null) throw new Error('MOBILE_STAFF_CONTEXT_REQUIRED');
      const deviceProof = await createDeviceProof({
        tenantId: activeOperation.tenantId,
        deviceId: deviceBinding.device.id,
        accessPointId: activeOperation.accessPointId,
        direction: activeOperation.direction,
      });
      const bundle = await getCurrentMobileOfflineBundle(
        { baseUrl: config.apiBaseUrl, language },
        {
          accessToken: session.accessToken,
          tenantId: activeOperation.tenantId,
          deviceId: deviceBinding.device.id,
          deviceProof,
        },
      );
      await verifyOfflineBundle(bundle, config.offlineSigningKeys, {
        tenantId: activeOperation.tenantId,
        organizationId: activeOperation.organizationId,
        siteId: activeOperation.siteId,
        accessPointId: activeOperation.accessPointId,
        deviceId: deviceBinding.device.id,
        direction: activeOperation.direction,
      });
      const projection = await decryptOfflineProjection(bundle);
      const database = await openOfflineDatabase();
      await installOfflineBundle(database, bundle, projection);
    })()
      .then(() => {
        if (active) setOfflineStatus('ready');
      })
      .catch(() => {
        if (active) setOfflineStatus('failed');
      });
    return () => {
      active = false;
    };
  }, [activeOperation, config, deviceBinding?.device, language]);

  useEffect(() => {
    if (
      config === null ||
      activeOperation === null ||
      deviceBinding?.device?.offlineEligible !== true
    ) {
      return;
    }
    let running = false;
    const synchronize = async (): Promise<void> => {
      if (running) return;
      running = true;
      setOfflineStatus('syncing');
      try {
        const session = await loadMobileSession();
        if (session === null) throw new Error('MOBILE_STAFF_CONTEXT_REQUIRED');
        const database = await openOfflineDatabase();
        const synchronizer = new MobileOfflineSynchronizer(
          database,
          async events => {
            const deviceProof = await createDeviceProof({
              tenantId: activeOperation.tenantId,
              deviceId: deviceBinding.device.id,
              accessPointId: activeOperation.accessPointId,
              direction: activeOperation.direction,
            });
            const result = await syncMobileOfflineEvents(
              { baseUrl: config.apiBaseUrl, language },
              {
                accessToken: session.accessToken,
                tenantId: activeOperation.tenantId,
                deviceId: deviceBinding.device.id,
                deviceProof,
                batchId: randomUUID(),
                events,
              },
            );
            return {
              acknowledgedLocalIds: result.receipts
                .filter(receipt => receipt.result === 'accepted')
                .map(receipt => receipt.localId),
              conflictedLocalIds: result.receipts
                .filter(receipt => receipt.result === 'conflict')
                .map(receipt => receipt.localId),
            };
          },
        );
        await synchronizer.run();
        setOfflineStatus('ready');
      } catch {
        setOfflineStatus('failed');
      } finally {
        running = false;
      }
    };
    const subscription = Network.addNetworkStateListener(state => {
      if (state.isConnected === true && state.isInternetReachable !== false) {
        void synchronize();
      }
    });
    void Network.getNetworkStateAsync().then(state => {
      if (state.isConnected === true && state.isInternetReachable !== false) {
        void synchronize();
      }
    });
    return () => subscription.remove();
  }, [activeOperation, config, deviceBinding?.device, language]);

  useEffect(() => {
    if (config === null) return;
    let active = true;
    void loadAndRefreshPasses(config, language)
      .then(passes => {
        if (active) setBootstrap({ status: 'ready', passes });
      })
      .catch(() => {
        if (active) setBootstrap({ status: 'storage-error', passes: [] });
      });
    void loadMobileDeviceBinding().then(binding => {
      if (active) setDeviceBinding(binding);
    });
    if (config.workforceOidc !== undefined) {
      void restoreWorkforceSession(config, language)
        .then(restored => {
          if (active) {
            setAccountStatus(restored ? 'signed-in' : 'signed-out');
            setVerifiedSession(restored);
          }
        })
        .catch(() => {
          if (active) setAccountStatus('failed');
        });
    }
    return () => {
      active = false;
    };
  }, [config, language]);

  const activatePass = useCallback(
    async (target: MobileActivationTarget): Promise<MobilePass> => {
      if (config === null) throw new Error('MOBILE_RUNTIME_CONFIG_INVALID');
      const pass = await activateDeliveredPass(
        { baseUrl: config.apiBaseUrl, language },
        target,
      );
      await savePassActivationGrant({
        linkToken: target.linkToken,
        credential: target.credential,
        pass,
        updatedAt: new Date().toISOString(),
      });
      return pass;
    },
    [config, language],
  );

  const acknowledgePass = useCallback(
    async (pass: MobilePass): Promise<MobilePass> => {
      if (config === null) throw new Error('MOBILE_RUNTIME_CONFIG_INVALID');
      if (pass.acknowledgmentVersion === undefined) {
        throw new Error('MOBILE_PASS_ACKNOWLEDGMENT_INVALID');
      }
      const grants = await loadPassActivationGrants();
      const grant = grants.find(candidate => candidate.pass.id === pass.id);
      if (grant === undefined) throw new Error('MOBILE_PASS_GRANT_NOT_FOUND');
      await acknowledgeDeliveredPass(
        { baseUrl: config.apiBaseUrl, language },
        grant.linkToken,
        pass.acknowledgmentVersion,
      );
      const acknowledged = { ...pass, acknowledged: true };
      await savePassActivationGrant({
        ...grant,
        pass: acknowledged,
        updatedAt: new Date().toISOString(),
      });
      return acknowledged;
    },
    [config, language],
  );

  const signIn = useCallback(async (): Promise<void> => {
    if (config?.workforceOidc === undefined) return;
    setAccountStatus('signing-in');
    try {
      const candidate = await signInWithOidc(config.workforceOidc);
      const verified = await getMobileSessionContext(
        { baseUrl: config.apiBaseUrl, language },
        candidate.accessToken,
      );
      await saveMobileSession({
        ...candidate,
        subject: verified.subject,
        expiresAt: verified.expiresAt,
      });
      setVerifiedSession(verified);
      setAccountStatus('signed-in');
    } catch {
      setAccountStatus('failed');
    }
  }, [config, language]);

  const signOut = useCallback(async (): Promise<void> => {
    const session = await loadMobileSession();
    await clearMobileSession();
    setVerifiedSession(null);
    setHostContext(null);
    setAccountStatus('signed-out');
    if (config?.workforceOidc !== undefined && session !== null) {
      await revokeOidcSession(config.workforceOidc, session).catch(
        () => undefined,
      );
    }
  }, [config]);

  const createVisitorInvitation = useCallback(
    async (input: CreateInvitationInput) => {
      if (config === null || hostContext === null) {
        throw new Error('MOBILE_HOST_CONTEXT_REQUIRED');
      }
      const session = await loadMobileSession();
      const membership = verifiedSession?.memberships.find(
        candidate =>
          candidate.permissions.includes('*') ||
          candidate.permissions.includes('invitations:manage'),
      );
      if (session === null || membership === undefined) {
        throw new Error('MOBILE_SESSION_REQUIRED');
      }
      return createMobileVisitorInvitation(
        { baseUrl: config.apiBaseUrl, language },
        {
          accessToken: session.accessToken,
          tenantId: membership.tenantId,
          hostIdentityId: hostContext.identityId,
          organizationId: input.destination.organizationId,
          siteId: input.destination.siteId,
          ...(input.destination.accessPointId
            ? { accessPointId: input.destination.accessPointId }
            : {}),
          visitorName: input.visitorName,
          ...(input.visitorEmail ? { visitorEmail: input.visitorEmail } : {}),
          ...(input.visitorPhone ? { visitorPhone: input.visitorPhone } : {}),
          validFrom: input.validFrom,
          validUntil: input.validUntil,
          purpose: input.purpose,
        },
      );
    },
    [config, hostContext, language, verifiedSession],
  );

  const refreshVerifiedSession = useCallback(async (): Promise<void> => {
    if (config === null) return;
    const session = await loadMobileSession();
    if (session === null) {
      setVerifiedSession(null);
      return;
    }
    const verified = await getMobileSessionContext(
      { baseUrl: config.apiBaseUrl, language },
      session.accessToken,
    );
    setVerifiedSession(verified);
  }, [config, language]);

  const submitDeviceEnrollment = useCallback(
    async (code: string): Promise<void> => {
      if (config === null) throw new Error('MOBILE_RUNTIME_CONFIG_INVALID');
      setEnrollmentOperation('submitting');
      try {
        const appVersion = Constants.expoConfig?.version;
        if (
          typeof appVersion !== 'string' ||
          !/^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/.test(appVersion)
        ) {
          throw new Error('MOBILE_APP_VERSION_INVALID');
        }
        const identity = await loadOrCreateDeviceIdentity();
        const proof = await createEnrollmentProof(code, appVersion);
        const status = await submitMobileDeviceEnrollment(
          { baseUrl: config.apiBaseUrl, language },
          { code, appVersion, ...identity, ...proof },
        );
        const binding: MobileDeviceBinding = {
          code,
          hardwareId: proof.hardwareId,
          enrollmentId: status.enrollmentId,
          status: status.status,
          ...(status.device === undefined ? {} : { device: status.device }),
          updatedAt: new Date().toISOString(),
        };
        await saveMobileDeviceBinding(binding);
        setDeviceBinding(binding);
        setEnrollmentOperation('idle');
      } catch (error) {
        setEnrollmentOperation('error');
        throw error;
      }
    },
    [config, language],
  );

  const refreshDeviceEnrollment = useCallback(async (): Promise<void> => {
    if (config === null || deviceBinding === null) return;
    try {
      const status = await getMobileDeviceEnrollmentStatus(
        { baseUrl: config.apiBaseUrl, language },
        { code: deviceBinding.code, hardwareId: deviceBinding.hardwareId },
      );
      const binding: MobileDeviceBinding = {
        ...deviceBinding,
        enrollmentId: status.enrollmentId,
        status: status.status,
        ...(status.device === undefined
          ? { device: undefined }
          : { device: status.device }),
        updatedAt: new Date().toISOString(),
      };
      await saveMobileDeviceBinding(binding);
      setDeviceBinding(binding);
      setEnrollmentOperation('idle');
      if (status.status === 'approved') {
        await refreshVerifiedSession();
      }
    } catch (error) {
      setEnrollmentOperation('error');
      throw error;
    }
  }, [config, deviceBinding, language, refreshVerifiedSession]);

  const resetDeviceEnrollment = useCallback(async (): Promise<void> => {
    if (await hasPendingOfflineEvents()) {
      throw new Error('MOBILE_OFFLINE_SYNC_REQUIRED_BEFORE_RESET');
    }
    await clearOfflineState();
    await clearMobileDeviceBinding();
    setDeviceBinding(null);
    setEnrollmentOperation('idle');
  }, []);

  const enrollmentView: StaffEnrollmentView =
    enrollmentOperation === 'submitting'
      ? 'submitting'
      : enrollmentOperation === 'error'
        ? 'error'
        : (deviceBinding?.status ?? 'unenrolled');

  const assignedStaffContext =
    deviceBinding?.device === undefined
      ? null
      : staffAssignment(verifiedSession, deviceBinding.device.id);
  const staffReadiness =
    assignedStaffContext === null
      ? ('waiting-assignment' as const)
      : assignedStaffContext.context.shiftActive
        ? ('shift-active' as const)
        : ('ready-to-start' as const);

  const startStaffShift = useCallback(async (): Promise<void> => {
    if (
      config === null ||
      deviceBinding?.device === undefined ||
      assignedStaffContext === null
    ) {
      throw new Error('MOBILE_STAFF_ASSIGNMENT_REQUIRED');
    }
    const session = await loadMobileSession();
    const accessPointId = assignedStaffContext.context.accessPointIds[0];
    const direction = assignedStaffContext.context.directions[0];
    if (
      session === null ||
      accessPointId === undefined ||
      direction === undefined
    ) {
      throw new Error('MOBILE_STAFF_ASSIGNMENT_REQUIRED');
    }
    const deviceProof = await createDeviceProof({
      tenantId: assignedStaffContext.tenantId,
      deviceId: deviceBinding.device.id,
      accessPointId,
      direction,
    });
    await startMobileOperatorShift(
      { baseUrl: config.apiBaseUrl, language },
      {
        accessToken: session.accessToken,
        tenantId: assignedStaffContext.tenantId,
        deviceId: deviceBinding.device.id,
        deviceProof,
        assignmentId: assignedStaffContext.context.assignmentId,
        organizationId: assignedStaffContext.context.organizationId,
        siteId: assignedStaffContext.context.siteId,
        accessPointId,
        direction,
      },
    );
    await refreshVerifiedSession();
  }, [
    assignedStaffContext,
    config,
    deviceBinding?.device,
    language,
    refreshVerifiedSession,
  ]);

  const endStaffShift = useCallback(async (): Promise<void> => {
    if (config === null || deviceBinding?.device === undefined) {
      throw new Error('MOBILE_STAFF_CONTEXT_REQUIRED');
    }
    const operation = activeStaffOperation(
      verifiedSession,
      deviceBinding.device.id,
    );
    const session = await loadMobileSession();
    if (operation === null || session === null) {
      throw new Error('MOBILE_STAFF_CONTEXT_REQUIRED');
    }
    await endMobileOperatorShift(
      { baseUrl: config.apiBaseUrl, language },
      {
        accessToken: session.accessToken,
        tenantId: operation.tenantId,
        shiftId: operation.shiftId,
        reason: 'Ended by the assigned operator from PassOS Mobile.',
      },
    );
    await refreshVerifiedSession();
  }, [
    config,
    deviceBinding?.device,
    language,
    refreshVerifiedSession,
    verifiedSession,
  ]);

  const handoffStaffShift = useCallback(async (): Promise<void> => {
    if (
      config?.workforceOidc === undefined ||
      deviceBinding?.device === undefined
    ) {
      throw new Error('MOBILE_STAFF_CONTEXT_REQUIRED');
    }
    const outgoing = activeStaffOperation(
      verifiedSession,
      deviceBinding.device.id,
    );
    if (outgoing === null) {
      throw new Error('MOBILE_STAFF_CONTEXT_REQUIRED');
    }
    setAccountStatus('signing-in');
    try {
      const candidate = await signInWithOidc(config.workforceOidc, {
        forceReauthentication: true,
      });
      const receivingSession = await getMobileSessionContext(
        { baseUrl: config.apiBaseUrl, language },
        candidate.accessToken,
      );
      const receiving = staffAssignment(
        receivingSession,
        deviceBinding.device.id,
      );
      const accessPointId = receiving?.context.accessPointIds[0];
      const direction = receiving?.context.directions[0];
      if (
        receiving === null ||
        receiving.tenantId !== outgoing.tenantId ||
        receiving.context.organizationId !== outgoing.organizationId ||
        receiving.context.siteId !== outgoing.siteId ||
        accessPointId !== outgoing.accessPointId ||
        direction !== outgoing.direction
      ) {
        throw new Error('MOBILE_SHIFT_HANDOFF_ASSIGNMENT_MISMATCH');
      }
      const deviceProof = await createDeviceProof({
        tenantId: outgoing.tenantId,
        deviceId: deviceBinding.device.id,
        accessPointId: outgoing.accessPointId,
        direction: outgoing.direction,
      });
      await handoffMobileOperatorShift(
        { baseUrl: config.apiBaseUrl, language },
        {
          accessToken: candidate.accessToken,
          tenantId: outgoing.tenantId,
          outgoingShiftId: outgoing.shiftId,
          receivingAssignmentId: receiving.context.assignmentId,
          deviceId: deviceBinding.device.id,
          deviceProof,
          organizationId: outgoing.organizationId,
          siteId: outgoing.siteId,
          accessPointId: outgoing.accessPointId,
          direction: outgoing.direction,
        },
      );
      await saveMobileSession({
        ...candidate,
        subject: receivingSession.subject,
        expiresAt: receivingSession.expiresAt,
      });
      setVerifiedSession(receivingSession);
      await refreshVerifiedSession();
      setAccountStatus('signed-in');
    } catch (error) {
      setAccountStatus('signed-in');
      throw error;
    }
  }, [
    config,
    deviceBinding?.device,
    language,
    refreshVerifiedSession,
    verifiedSession,
  ]);

  const evaluateStaffPresentation = useCallback(
    async (presentation: string, attemptId: string) => {
      if (config === null || deviceBinding?.device === undefined) {
        throw new Error('MOBILE_STAFF_CONTEXT_REQUIRED');
      }
      const operation = activeStaffOperation(
        verifiedSession,
        deviceBinding.device.id,
      );
      const session = await loadMobileSession();
      if (operation === null || session === null) {
        throw new Error('MOBILE_STAFF_CONTEXT_REQUIRED');
      }
      const capturedAt = new Date().toISOString();
      const network = await Network.getNetworkStateAsync();
      if (
        offlineStatus === 'ready' &&
        (network.isConnected !== true || network.isInternetReachable === false)
      ) {
        return evaluateOfflinePresentation(
          await openOfflineDatabase(),
          { ...operation, deviceId: deviceBinding.device.id },
          presentation,
          attemptId,
        );
      }
      const deviceProof = await createDeviceProof({
        tenantId: operation.tenantId,
        deviceId: deviceBinding.device.id,
        accessPointId: operation.accessPointId,
        direction: operation.direction,
        now: new Date(capturedAt),
      });
      try {
        return await evaluateMobileStaffPresentation(
          { baseUrl: config.apiBaseUrl, language },
          {
            accessToken: session.accessToken,
            tenantId: operation.tenantId,
            deviceId: deviceBinding.device.id,
            deviceProof,
            presentation,
            accessPointId: operation.accessPointId,
            operatorShiftId: operation.shiftId,
            clientAttemptId: attemptId,
            direction: operation.direction,
            capturedAt,
          },
        );
      } catch (error) {
        const latestNetwork = await Network.getNetworkStateAsync();
        if (
          offlineStatus === 'ready' &&
          (latestNetwork.isConnected !== true ||
            latestNetwork.isInternetReachable === false)
        ) {
          return evaluateOfflinePresentation(
            await openOfflineDatabase(),
            { ...operation, deviceId: deviceBinding.device.id },
            presentation,
            attemptId,
          );
        }
        throw error;
      }
    },
    [config, deviceBinding?.device, language, offlineStatus, verifiedSession],
  );

  const confirmStaffDecision = useCallback(
    async (decisionId: string, requestedAction: 'confirm' | 'cancel') => {
      if (config === null || deviceBinding?.device === undefined) {
        throw new Error('MOBILE_STAFF_CONTEXT_REQUIRED');
      }
      const operation = activeStaffOperation(
        verifiedSession,
        deviceBinding.device.id,
      );
      const session = await loadMobileSession();
      if (operation === null || session === null) {
        throw new Error('MOBILE_STAFF_CONTEXT_REQUIRED');
      }
      if (decisionId.startsWith('offline:')) {
        return queueOfflineConfirmation(
          await openOfflineDatabase(),
          { ...operation, deviceId: deviceBinding.device.id },
          decisionId,
          requestedAction,
        );
      }
      const confirmedAt = new Date().toISOString();
      const deviceProof = await createDeviceProof({
        tenantId: operation.tenantId,
        deviceId: deviceBinding.device.id,
        accessPointId: operation.accessPointId,
        direction: operation.direction,
        now: new Date(confirmedAt),
      });
      return confirmMobileStaffDecision(
        { baseUrl: config.apiBaseUrl, language },
        {
          accessToken: session.accessToken,
          tenantId: operation.tenantId,
          deviceId: deviceBinding.device.id,
          deviceProof,
          decisionId,
          action:
            requestedAction === 'cancel'
              ? 'CANCEL'
              : operation.direction === 'entry'
                ? 'ENTRY'
                : 'EXIT',
          accessPointId: operation.accessPointId,
          operatorShiftId: operation.shiftId,
          clientConfirmationId: randomUUID(),
          direction: operation.direction,
          confirmedAt,
        },
      );
    },
    [config, deviceBinding?.device, language, verifiedSession],
  );

  const createStaffIncident = useCallback(
    async (decisionId: string, reasonCode: string) => {
      if (config === null || deviceBinding?.device === undefined) {
        throw new Error('MOBILE_STAFF_CONTEXT_REQUIRED');
      }
      const operation = activeStaffOperation(
        verifiedSession,
        deviceBinding.device.id,
      );
      const session = await loadMobileSession();
      if (operation === null || session === null) {
        throw new Error('MOBILE_STAFF_CONTEXT_REQUIRED');
      }
      if (decisionId.startsWith('offline:')) {
        return queueOfflineIncident(
          await openOfflineDatabase(),
          { ...operation, deviceId: deviceBinding.device.id },
          decisionId,
          reasonCode,
        );
      }
      const createdAt = new Date().toISOString();
      const incident = await createMobileIncident(
        { baseUrl: config.apiBaseUrl, language },
        {
          accessToken: session.accessToken,
          tenantId: operation.tenantId,
          organizationId: operation.organizationId,
          siteId: operation.siteId,
          accessPointId: operation.accessPointId,
          deviceId: deviceBinding.device.id,
          shiftId: operation.shiftId,
          operatorId: operation.operatorId,
          category: 'scan-review',
          severity: 'medium',
          summary: `Scan review requires staff follow-up: ${reasonCode}.`,
          evidence: [
            {
              id: randomUUID(),
              kind: 'decision',
              reference: decisionId,
              capturedAt: createdAt,
            },
          ],
        },
      );
      return { incidentId: incident.id };
    },
    [config, deviceBinding?.device, language, verifiedSession],
  );

  if (bootstrap.status !== 'ready' || config === null) {
    return <RuntimeMessage language={language} status={bootstrap.status} />;
  }

  return (
    <App
      accountAccess={
        config.workforceOidc === undefined
          ? undefined
          : {
              status: accountStatus,
              onSignIn: signIn,
              onSignOut: signOut,
              enrollment: {
                state: enrollmentView,
                onSubmit: submitDeviceEnrollment,
                onRefresh: refreshDeviceEnrollment,
                onReset: resetDeviceEnrollment,
                readiness: staffReadiness,
                onStartShift: startStaffShift,
                onEndShift: endStaffShift,
                onHandoffShift: handoffStaffShift,
                offlineStatus,
              },
            }
      }
      acknowledgePass={acknowledgePass}
      activatePass={activatePass}
      invitationAccess={
        hostContext === null
          ? undefined
          : { context: hostContext, onCreate: createVisitorInvitation }
      }
      language={language}
      passes={bootstrap.passes}
      principal={principal}
      staffConfirm={confirmStaffDecision}
      staffEvaluate={evaluateStaffPresentation}
      staffIncident={createStaffIncident}
      universalLinkHost={config.universalLinkHost}
    />
  );
}

function activeStaffOperation(
  session: MobileSessionContext | null,
  deviceId: string,
): {
  tenantId: string;
  organizationId: string;
  siteId: string;
  operatorId: string;
  accessPointId: string;
  direction: 'entry' | 'exit';
  shiftId: string;
} | null {
  if (session === null) return null;
  for (const membership of session.memberships) {
    const context = membership.staffContexts.find(
      candidate =>
        candidate.deviceId === deviceId &&
        candidate.deviceApproved &&
        candidate.deviceHealthy &&
        candidate.shiftActive &&
        candidate.shiftId !== undefined &&
        candidate.shiftAccessPointId !== undefined &&
        candidate.shiftDirection !== undefined &&
        candidate.shiftExpiresAt !== undefined &&
        Date.parse(candidate.shiftExpiresAt) > Date.now(),
    );
    if (context?.shiftId === undefined) continue;
    if (
      !membership.permissions.includes('*') &&
      !membership.permissions.includes('scanner:operate')
    ) {
      continue;
    }
    return {
      tenantId: membership.tenantId,
      organizationId: context.organizationId,
      siteId: context.siteId,
      operatorId: membership.accountId,
      accessPointId: context.shiftAccessPointId,
      direction: context.shiftDirection,
      shiftId: context.shiftId,
    };
  }
  return null;
}

function staffAssignment(
  session: MobileSessionContext | null,
  deviceId: string,
): {
  tenantId: string;
  context: MobileSessionContext['memberships'][number]['staffContexts'][number];
} | null {
  if (session === null) return null;
  for (const membership of session.memberships) {
    const context = membership.staffContexts.find(
      candidate =>
        candidate.deviceId === deviceId &&
        candidate.deviceApproved &&
        candidate.deviceHealthy,
    );
    if (
      context !== undefined &&
      (membership.permissions.includes('*') ||
        membership.permissions.includes('scanner:operate'))
    ) {
      return { tenantId: membership.tenantId, context };
    }
  }
  return null;
}

async function restoreWorkforceSession(
  config: MobileRuntimeConfig,
  language: 'ar' | 'en',
): Promise<MobileSessionContext | null> {
  const session = await loadMobileSession();
  if (session === null) return null;
  try {
    const verified = await getMobileSessionContext(
      { baseUrl: config.apiBaseUrl, language },
      session.accessToken,
    );
    await saveMobileSession({
      ...session,
      subject: verified.subject,
      expiresAt: verified.expiresAt,
    });
    return verified;
  } catch {
    await clearMobileSession();
    return null;
  }
}

async function loadAndRefreshPasses(
  config: MobileRuntimeConfig,
  language: 'ar' | 'en',
): Promise<readonly MobilePass[]> {
  const grants = await loadPassActivationGrants();
  return Promise.all(
    grants.map(async grant => {
      try {
        const pass = await activateDeliveredPass(
          { baseUrl: config.apiBaseUrl, language },
          {
            kind: 'pass',
            linkToken: grant.linkToken,
            credential: grant.credential,
          },
        );
        await savePassActivationGrant({
          ...grant,
          pass,
          updatedAt: new Date().toISOString(),
        });
        return pass;
      } catch {
        return {
          ...grant.pass,
          status: 'unavailable' as const,
          credential: undefined,
        };
      }
    }),
  );
}

function loadConfig(): MobileRuntimeConfig | null {
  try {
    return readMobileRuntimeConfig({
      allowInsecureLocalhost:
        typeof __DEV__ !== 'undefined' && __DEV__ === true,
    });
  } catch {
    return null;
  }
}

function RuntimeMessage({
  language,
  status,
}: {
  language: 'ar' | 'en';
  status: BootstrapState['status'];
}): React.JSX.Element {
  const loading = status === 'loading';
  const arabic = language === 'ar';
  const message =
    status === 'configuration-error'
      ? arabic
        ? 'يلزم إعداد عنوان API ونطاق روابط PassOS قبل تشغيل التطبيق.'
        : 'PassOS needs its API URL and secure link domain configured before the app can start.'
      : status === 'storage-error'
        ? arabic
          ? 'تعذر فتح التخزين الآمن. أغلق التطبيق وافتحه مجدداً.'
          : 'Secure storage could not be opened. Close and reopen the app.'
        : arabic
          ? 'جارٍ تحميل تصاريحك بأمان…'
          : 'Loading your passes securely…';
  return (
    <View
      accessibilityRole={loading ? 'summary' : 'alert'}
      style={styles.runtime}
    >
      <Text accessibilityRole="header" style={styles.brand}>
        PassOS
      </Text>
      {loading ? <ActivityIndicator color="#0B6E69" size="large" /> : null}
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  runtime: {
    alignItems: 'center',
    backgroundColor: '#F4F7FA',
    flex: 1,
    gap: 20,
    justifyContent: 'center',
    padding: 32,
  },
  brand: { color: '#0B6E69', fontSize: 36, fontWeight: '800' },
  message: {
    color: '#334E68',
    fontSize: 17,
    lineHeight: 26,
    maxWidth: 480,
    textAlign: 'center',
  },
});

export default MobileRuntime;
