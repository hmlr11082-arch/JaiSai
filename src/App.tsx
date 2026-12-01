/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AppView,
  BackupSnapshot,
  EmergencyContact,
  ScreeningRecord,
  UserRole,
} from './types/screening';
import { DEFAULT_EMERGENCY_CONTACTS, DEMO_RECORDS } from './data/demoData';
import { exportBackupSnapshot, exportRecordsToCsv } from './utils/export';
import {
  clearCachedToken,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './services/googleAuth';
import {
  appendRecordsToCentralSheet,
  CENTRAL_SPREADSHEET_ID,
  deleteRecordFromCentralSheet,
  fetchCentralRecords,
  getConfiguredCollectorUrl,
  postRecordToCollectorWebhook,
  SheetsApiError,
  updateRecordInCentralSheet,
} from './services/googleSheets';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { HeroHeaderBanner } from './components/HeroHeaderBanner';
import { WorkspaceBar } from './components/WorkspaceBar';
import { DashboardView } from './components/DashboardView';
import { SaveRecordOutcome, ScreeningWizard } from './components/ScreeningWizard';
import { RecordsView } from './components/RecordsView';
import { SettingsAndDocsView } from './components/SettingsAndDocsView';
import { PrintableReport } from './components/PrintableReport';
import { Footer } from './components/Footer';

const STORAGE_KEYS = {
  RECORDS: 'jaisai_real_records_v1',
  CONTACTS: 'jaisai_real_contacts_v1',
  BACKUP_TS: 'jaisai_real_backup_ts_v1',
  ROLE: 'jaisai_real_role_v1',
};

function formatTimeNow(): string {
  const d = new Date();
  return d.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function loadInitialRecords(): ScreeningRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RECORDS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialContacts(): EmergencyContact[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONTACTS);
    if (!raw) return DEFAULT_EMERGENCY_CONTACTS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_EMERGENCY_CONTACTS;
  } catch {
    return DEFAULT_EMERGENCY_CONTACTS;
  }
}

function loadInitialRole(): UserRole {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ROLE);
    if (raw === 'admin' || raw === 'assessor' || raw === 'viewer') return raw;
    return 'assessor';
  } catch {
    return 'assessor';
  }
}

function checkIsStudentKioskMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    return (
      params.get('mode') === 'student' ||
      window.location.hash.includes('mode=student')
    );
  } catch {
    return false;
  }
}

export default function App() {
  const [isStudentKioskMode] = useState<boolean>(checkIsStudentKioskMode);
  const [currentView, setCurrentView] = useState<AppView>(() =>
    checkIsStudentKioskMode() ? 'screening' : 'dashboard'
  );
  const [activeRole, setActiveRole] = useState<UserRole>(() =>
    checkIsStudentKioskMode() ? 'viewer' : loadInitialRole()
  );
  const [records, setRecords] = useState<ScreeningRecord[]>(loadInitialRecords);
  const [contacts, setContacts] =
    useState<EmergencyContact[]>(loadInitialContacts);
  const [lastBackupTime, setLastBackupTime] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.BACKUP_TS);
    } catch {
      return null;
    }
  });

  // Google Workspace Auth & Central Sheet Sync State
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [isSyncingSheet, setIsSyncingSheet] = useState<boolean>(false);
  const [lastSheetSyncTime, setLastSheetSyncTime] = useState<string | null>(null);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [sheetRecordIds, setSheetRecordIds] = useState<Set<string>>(new Set());
  const [confirmBulkSyncOpen, setConfirmBulkSyncOpen] = useState<boolean>(false);

  const collectorUrl = useMemo(() => getConfiguredCollectorUrl(), []);
  const isSheetConnected = Boolean(accessToken);

  // Track IDs created during current browser session so Viewer can see only their own
  const [sessionRecordIds, setSessionRecordIds] = useState<string[]>([]);
  const [editingRecord, setEditingRecord] = useState<ScreeningRecord | null>(
    null
  );
  const [wizardKey, setWizardKey] = useState<number>(0);
  const [printTarget, setPrintTarget] = useState<ScreeningRecord | null>(null);

  const unsyncedLocalRecords = useMemo(() => {
    if (!isSheetConnected) return [];
    return records.filter((r) => !r.isDemoData && !sheetRecordIds.has(r.id));
  }, [isSheetConnected, records, sheetRecordIds]);

  const handleSheetFailure = useCallback((err: unknown) => {
    if (err instanceof SheetsApiError && err.status === 401) {
      clearCachedToken();
      setAccessToken(null);
      setSheetError(err.message);
      return;
    }
    const msg =
      err instanceof Error
        ? err.message
        : 'ไม่สามารถเชื่อมต่อ Google Sheets ได้ในขณะนี้';
    setSheetError(msg);
  }, []);

  const syncFromCentralSheet = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride || (await getAccessToken()) || accessToken;
      if (!token) return;

      setIsSyncingSheet(true);
      setSheetError(null);
      try {
        const { records: remoteRecords } = await fetchCentralRecords(token);
        const remoteIds = new Set(remoteRecords.map((r) => r.id));
        setSheetRecordIds(remoteIds);

        setRecords((prevLocal) => {
          const localOnly = prevLocal.filter(
            (r) => !remoteIds.has(r.id) && !r.isDemoData
          );
          const merged = [...remoteRecords, ...localOnly].sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt)
          );
          return merged;
        });

        setLastSheetSyncTime(formatTimeNow());
      } catch (err) {
        handleSheetFailure(err);
      } finally {
        setIsSyncingSheet(false);
      }
    },
    [accessToken, handleSheetFailure]
  );

  // Initialize Firebase Auth listener only for staff/non-QR sessions
  useEffect(() => {
    if (isStudentKioskMode) return;
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setAccessToken(token);
        void syncFromCentralSheet(token);
      },
      (user) => {
        setGoogleUser(user);
        setAccessToken(null);
      }
    );
    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStudentKioskMode]);

  const handleGoogleSignIn = async () => {
    setIsLoggingIn(true);
    setSheetError(null);
    try {
      const { user, accessToken: token } = await googleSignIn();
      setGoogleUser(user);
      setAccessToken(token);
      await syncFromCentralSheet(token);
    } catch (err) {
      handleSheetFailure(err);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleLogout = async () => {
    await logout();
    setGoogleUser(null);
    setAccessToken(null);
    setSheetRecordIds(new Set());
    setLastSheetSyncTime(null);
    setSheetError(null);
  };

  // Automatic local snapshot backup on changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(records));
      localStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(contacts));
      const ts = formatTimeNow();
      localStorage.setItem(STORAGE_KEYS.BACKUP_TS, ts);
      setLastBackupTime(ts);
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [records, contacts]);

  useEffect(() => {
    if (isStudentKioskMode) return;
    try {
      localStorage.setItem(STORAGE_KEYS.ROLE, activeRole);
    } catch {
      // Ignore storage errors
    }
  }, [activeRole, isStudentKioskMode]);

  const handleStartNewScreening = () => {
    setEditingRecord(null);
    setWizardKey((k) => k + 1);
    setCurrentView('screening');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveRecord = async (
    record: ScreeningRecord,
    isEdit: boolean
  ): Promise<SaveRecordOutcome> => {
    if (isEdit) {
      setRecords((prev) =>
        prev.map((r) => (r.id === record.id ? record : r))
      );
      setEditingRecord(null);
    } else {
      setRecords((prev) => [record, ...prev]);
      setSessionRecordIds((prev) => [record.id, ...prev]);
    }

    const token = (await getAccessToken()) || accessToken;
    if (token) {
      setIsSyncingSheet(true);
      setSheetError(null);
      try {
        if (isEdit) {
          await updateRecordInCentralSheet(token, record);
        } else {
          await appendRecordsToCentralSheet(token, [record]);
        }
        setSheetRecordIds((prev) => {
          const next = new Set(prev);
          next.add(record.id);
          return next;
        });
        setLastSheetSyncTime(formatTimeNow());
        return { syncedToSheet: true };
      } catch (err) {
        handleSheetFailure(err);
        return {
          syncedToSheet: false,
          error:
            err instanceof Error ? err.message : 'ไม่สามารถส่งข้อมูลเข้า Google Sheet ได้',
        };
      } finally {
        setIsSyncingSheet(false);
      }
    }

    if (!isEdit && collectorUrl) {
      try {
        await postRecordToCollectorWebhook(collectorUrl, record);
        return { syncedToSheet: true, viaCollector: true };
      } catch (err) {
        return {
          syncedToSheet: false,
          error:
            err instanceof Error
              ? err.message
              : 'ไม่สามารถส่งข้อมูลผ่านตัวรับข้อมูลส่วนกลางได้',
        };
      }
    }

    return { syncedToSheet: false };
  };

  const handleUploadSingleRecord = async (
    record: ScreeningRecord
  ): Promise<SaveRecordOutcome> => {
    const token = (await getAccessToken()) || accessToken;
    if (!token) {
      return {
        syncedToSheet: false,
        error: 'กรุณาเข้าสู่ระบบด้วย Google ก่อนส่งข้อมูล',
      };
    }

    setIsSyncingSheet(true);
    setSheetError(null);
    try {
      await appendRecordsToCentralSheet(token, [record]);
      setSheetRecordIds((prev) => {
        const next = new Set(prev);
        next.add(record.id);
        return next;
      });
      setLastSheetSyncTime(formatTimeNow());
      return { syncedToSheet: true };
    } catch (err) {
      handleSheetFailure(err);
      return {
        syncedToSheet: false,
        error:
          err instanceof Error ? err.message : 'ไม่สามารถส่งข้อมูลเข้า Google Sheet ได้',
      };
    } finally {
      setIsSyncingSheet(false);
    }
  };

  const handleConfirmBulkSync = async () => {
    const token = (await getAccessToken()) || accessToken;
    if (!token || unsyncedLocalRecords.length === 0) {
      setConfirmBulkSyncOpen(false);
      return;
    }

    setIsSyncingSheet(true);
    setSheetError(null);
    try {
      await appendRecordsToCentralSheet(token, unsyncedLocalRecords);
      setConfirmBulkSyncOpen(false);
      await syncFromCentralSheet(token);
    } catch (err) {
      handleSheetFailure(err);
      setConfirmBulkSyncOpen(false);
    } finally {
      setIsSyncingSheet(false);
    }
  };

  const handleEditRecord = (record: ScreeningRecord) => {
    if (activeRole === 'viewer') return;
    setEditingRecord(record);
    setWizardKey((k) => k + 1);
    setCurrentView('screening');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteRecord = async (id: string) => {
    if (activeRole !== 'admin') return;
    const existedInSheet = sheetRecordIds.has(id);

    setRecords((prev) => prev.filter((r) => r.id !== id));
    setSessionRecordIds((prev) => prev.filter((sid) => sid !== id));

    const token = (await getAccessToken()) || accessToken;
    if (token && existedInSheet) {
      setIsSyncingSheet(true);
      setSheetError(null);
      try {
        await deleteRecordFromCentralSheet(token, id);
        setSheetRecordIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        setLastSheetSyncTime(formatTimeNow());
      } catch (err) {
        handleSheetFailure(err);
      } finally {
        setIsSyncingSheet(false);
      }
    }
  };

  const handlePrintRecord = (record: ScreeningRecord) => {
    setPrintTarget(record);
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
      }, 60);
    });
  };

  const handleExportCsv = (subset?: ScreeningRecord[]) => {
    if (activeRole === 'viewer') return;
    exportRecordsToCsv(subset ?? records);
  };

  const handleRestoreBackup = (snapshot: BackupSnapshot) => {
    if (activeRole !== 'admin') return;
    setRecords(snapshot.records);
    setContacts(snapshot.emergencyContacts);
  };

  const handleResetDemoData = () => {
    if (activeRole !== 'admin') return;
    setRecords(DEMO_RECORDS);
    setContacts(DEFAULT_EMERGENCY_CONTACTS);
    setSessionRecordIds([]);
  };

  const handleClearAllRecords = () => {
    if (activeRole !== 'admin') return;
    setRecords([]);
    setSessionRecordIds([]);
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      <Sidebar
        currentView={currentView}
        onNavigate={(view) => {
          setCurrentView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        activeRole={activeRole}
        isStudentKioskMode={isStudentKioskMode}
      />

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <Header
          currentView={currentView}
          onNavigate={(view) => {
            setCurrentView(view);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onStartNewScreening={handleStartNewScreening}
          activeRole={activeRole}
          isStudentKioskMode={isStudentKioskMode}
        />

        <HeroHeaderBanner isStudentKioskMode={isStudentKioskMode} />

        <WorkspaceBar
          activeRole={activeRole}
          onChangeRole={(role) => {
            if (isStudentKioskMode) return;
            setActiveRole(role);
            if (role === 'viewer' && editingRecord) {
              setEditingRecord(null);
            }
          }}
          totalRecords={records.length}
          isStudentKioskMode={isStudentKioskMode}
          isSheetConnected={isSheetConnected}
          googleUserEmail={googleUser?.email || null}
          isLoggingIn={isLoggingIn}
          isSyncingSheet={isSyncingSheet}
          lastSheetSyncTime={lastSheetSyncTime}
          unsyncedCount={unsyncedLocalRecords.length}
          sheetError={sheetError}
          onGoogleSignIn={() => void handleGoogleSignIn()}
          onGoogleLogout={() => void handleGoogleLogout()}
          onRefreshFromSheet={() => void syncFromCentralSheet()}
          onRequestSyncUnsynced={() => setConfirmBulkSyncOpen(true)}
          onDismissSheetError={() => setSheetError(null)}
        />

        <main className="no-print flex-1">
          {currentView === 'dashboard' && (
            <DashboardView
              activeRole={activeRole}
              records={records}
              sessionRecordIds={sessionRecordIds}
              onStartNewScreening={handleStartNewScreening}
              onNavigateRecords={() => setCurrentView('records')}
              onPrintRecord={handlePrintRecord}
              onExportCsv={() => handleExportCsv()}
              onLoadSampleData={() => setRecords(DEMO_RECORDS)}
              isSheetConnected={isSheetConnected}
              isLoggingIn={isLoggingIn}
              isSyncingSheet={isSyncingSheet}
              unsyncedCount={unsyncedLocalRecords.length}
              onGoogleSignIn={() => void handleGoogleSignIn()}
              onRefreshFromSheet={() => void syncFromCentralSheet()}
              onRequestSyncUnsynced={() => setConfirmBulkSyncOpen(true)}
            />
          )}

          {currentView === 'screening' && (
            <ScreeningWizard
              key={wizardKey}
              activeRole={activeRole}
              contacts={contacts}
              editingRecord={editingRecord}
              onCancelEdit={() => {
                setEditingRecord(null);
                setCurrentView('records');
              }}
              onSaveRecord={handleSaveRecord}
              onPrintRecord={handlePrintRecord}
              onNavigateRecords={() => setCurrentView('records')}
              onOpenSettings={() => setCurrentView('settings')}
              isStudentKioskMode={isStudentKioskMode}
              isSheetConnected={isSheetConnected}
              hasCollectorConfigured={Boolean(collectorUrl)}
              isLoggingIn={isLoggingIn}
              onGoogleSignIn={() => void handleGoogleSignIn()}
              onUploadSingleRecord={handleUploadSingleRecord}
            />
          )}

          {currentView === 'records' && (
            <RecordsView
              activeRole={activeRole}
              records={records}
              sessionRecordIds={sessionRecordIds}
              contacts={contacts}
              onEditRecord={handleEditRecord}
              onDeleteRecord={(id) => void handleDeleteRecord(id)}
              onExportCsv={(filtered) => handleExportCsv(filtered)}
              onPrintRecord={handlePrintRecord}
              onStartNewScreening={handleStartNewScreening}
              isSheetConnected={isSheetConnected}
              isLoggingIn={isLoggingIn}
              isSyncingSheet={isSyncingSheet}
              sheetRecordIds={sheetRecordIds}
              unsyncedCount={unsyncedLocalRecords.length}
              onGoogleSignIn={() => void handleGoogleSignIn()}
              onRefreshFromSheet={() => void syncFromCentralSheet()}
              onRequestSyncUnsynced={() => setConfirmBulkSyncOpen(true)}
            />
          )}

          {currentView === 'settings' && (
            <SettingsAndDocsView
              activeRole={activeRole}
              contacts={contacts}
              records={records}
              lastBackupTime={lastBackupTime}
              onUpdateContacts={setContacts}
              onDownloadBackup={() => exportBackupSnapshot(records, contacts)}
              onRestoreBackup={handleRestoreBackup}
              onResetDemoData={handleResetDemoData}
              onClearAllRecords={handleClearAllRecords}
            />
          )}
        </main>

        <Footer
          isStudentKioskMode={isStudentKioskMode}
          onNavigate={(view) => {
            setCurrentView(view);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onStartNewScreening={handleStartNewScreening}
        />

        {/* Bulk Sync Confirmation Dialog */}
        {confirmBulkSyncOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bulk-sync-confirm-title"
            className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div className="bg-white border border-[#EDF1F7] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <h2
                id="bulk-sync-confirm-title"
                className="text-lg font-bold text-slate-900"
              >
                ยืนยันส่งข้อมูลในเครื่องขึ้น Google Sheet ส่วนกลาง
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                ระบบจะอัปโหลดข้อมูลที่ยังไม่ได้ส่งจำนวน{' '}
                <strong className="text-slate-900 tabular-nums">
                  {unsyncedLocalRecords.length} รายการ
                </strong>{' '}
                เข้าไปต่อท้ายในสเปรดชีตส่วนกลาง Sheet ID:{' '}
                <span className="font-mono-tabular text-xs">
                  {CENTRAL_SPREADSHEET_ID}
                </span>
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isSyncingSheet}
                  onClick={() => setConfirmBulkSyncOpen(false)}
                  className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  disabled={isSyncingSheet}
                  onClick={() => void handleConfirmBulkSync()}
                  className="min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-[#0066FF] hover:bg-[#0052CC] rounded-xl disabled:opacity-60"
                >
                  {isSyncingSheet ? 'กำลังอัปโหลด...' : 'ยืนยันส่งขึ้นส่วนกลาง'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Dedicated Print / PDF Report Container */}
        <PrintableReport record={printTarget} contacts={contacts} />
      </div>
    </div>
  );
}
