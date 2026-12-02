/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  AppView,
  BackupSnapshot,
  EmergencyContact,
  ScreeningRecord,
  UserRole,
} from './types/screening';
import { DEFAULT_EMERGENCY_CONTACTS } from './data/demoData';
import { exportBackupSnapshot, exportRecordsToCsv } from './utils/export';
import {
  CentralHealthInfo,
  deleteCentralScreening,
  replaceCentralScreenings,
  saveCentralContacts,
  saveCentralScreening,
  subscribeCentralRealtime,
} from './services/centralApi';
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
  PENDING_IDS: 'jaisai_pending_sync_ids_v1',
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
    return Array.isArray(parsed)
      ? parsed.filter((r): r is ScreeningRecord => Boolean(r && !r.isDemoData))
      : [];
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

function loadPendingIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PENDING_IDS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

function savePendingIds(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PENDING_IDS, JSON.stringify(ids));
  } catch {
    // Ignore storage errors
  }
}

function sortRecordsDesc(list: ScreeningRecord[]): ScreeningRecord[] {
  return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function upsertRecord(
  list: ScreeningRecord[],
  record: ScreeningRecord
): ScreeningRecord[] {
  const exists = list.some((r) => r.id === record.id);
  const next = exists
    ? list.map((r) => (r.id === record.id ? record : r))
    : [record, ...list];
  return sortRecordsDesc(next);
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
  const [centralConnected, setCentralConnected] = useState<boolean>(false);
  const [serverHealth, setServerHealth] = useState<CentralHealthInfo | null>(
    null
  );

  // Track IDs created during current browser session so Viewer can see only their own
  const [sessionRecordIds, setSessionRecordIds] = useState<string[]>([]);
  const [editingRecord, setEditingRecord] = useState<ScreeningRecord | null>(
    null
  );
  const [wizardKey, setWizardKey] = useState<number>(0);
  const [printTarget, setPrintTarget] = useState<ScreeningRecord | null>(null);

  const realtimeScope: 'staff' | 'student' =
    isStudentKioskMode || activeRole === 'viewer' ? 'student' : 'staff';

  // Subscribe to real-time central server state (WebSocket + HTTP sync fallback)
  useEffect(() => {
    const flushPendingRecords = async (localRecords: ScreeningRecord[]) => {
      const pendingIds = loadPendingIds();
      if (pendingIds.length === 0) return;

      const remaining: string[] = [];
      for (const pid of pendingIds) {
        const match = localRecords.find((r) => r.id === pid);
        if (!match) continue;
        const res = await saveCentralScreening(match, false);
        if (!res.ok) {
          remaining.push(pid);
        }
      }
      savePendingIds(remaining);
    };

    const unsubscribe = subscribeCentralRealtime({
      scope: realtimeScope,
      onConnectionChange: (connected) => {
        setCentralConnected(connected);
      },
      onHealthInfo: (health) => {
        setServerHealth(health);
      },
      onContacts: (nextContacts) => {
        if (nextContacts.length > 0) {
          setContacts(nextContacts);
        }
      },
      onInit: ({ records: remoteRecords, contacts: remoteContacts }) => {
        if (remoteContacts && remoteContacts.length > 0) {
          setContacts(remoteContacts);
        }
        if (remoteRecords) {
          const cleanRemote = remoteRecords.filter((r) => !r.isDemoData);
          setRecords((prevLocal) => {
            const pendingSet = new Set(loadPendingIds());
            const remoteIds = new Set(cleanRemote.map((r) => r.id));
            const stillPending = prevLocal.filter(
              (r) => !r.isDemoData && pendingSet.has(r.id) && !remoteIds.has(r.id)
            );
            if (stillPending.length > 0) {
              void flushPendingRecords(prevLocal);
            }
            return sortRecordsDesc([...cleanRemote, ...stillPending]);
          });
        }
      },
      onCreated: (record) => {
        if (!record.isDemoData) {
          setRecords((prev) => upsertRecord(prev, record));
        }
      },
      onUpdated: (record) => {
        if (!record.isDemoData) {
          setRecords((prev) => upsertRecord(prev, record));
        }
      },
      onDeleted: (id) => {
        setRecords((prev) => prev.filter((r) => r.id !== id));
        setSessionRecordIds((prev) => prev.filter((sid) => sid !== id));
      },
      onReplaced: (nextRecords) => {
        setRecords(sortRecordsDesc(nextRecords.filter((r) => !r.isDemoData)));
      },
    });

    return unsubscribe;
  }, [realtimeScope]);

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
    const res = await saveCentralScreening(record, isEdit);
    const saved = res.record ?? record;

    if (res.ok) {
      setCentralConnected(true);
      savePendingIds(loadPendingIds().filter((id) => id !== saved.id));
    } else {
      const pending = loadPendingIds();
      if (!pending.includes(saved.id)) {
        savePendingIds([...pending, saved.id]);
      }
    }

    if (isEdit) {
      setRecords((prev) => upsertRecord(prev, saved));
      setEditingRecord(null);
    } else {
      setRecords((prev) => upsertRecord(prev, saved));
      setSessionRecordIds((prev) =>
        prev.includes(saved.id) ? prev : [saved.id, ...prev]
      );
    }

    return { syncedToCentral: res.ok, error: res.error };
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
    savePendingIds(loadPendingIds().filter((pid) => pid !== id));
    setRecords((prev) => prev.filter((r) => r.id !== id));
    setSessionRecordIds((prev) => prev.filter((sid) => sid !== id));
    await deleteCentralScreening(id);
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

  const handleUpdateContacts = (nextContacts: EmergencyContact[]) => {
    setContacts(nextContacts);
    void saveCentralContacts(nextContacts);
  };

  const handleRestoreBackup = (snapshot: BackupSnapshot) => {
    if (activeRole !== 'admin') return;
    const cleanRecords = snapshot.records.filter((r) => !r.isDemoData);
    setRecords(cleanRecords);
    setContacts(snapshot.emergencyContacts);
    void replaceCentralScreenings(cleanRecords);
    void saveCentralContacts(snapshot.emergencyContacts);
  };

  const handleClearAllRecords = () => {
    if (activeRole !== 'admin') return;
    setRecords([]);
    setSessionRecordIds([]);
    savePendingIds([]);
    void replaceCentralScreenings([]);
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
          centralConnected={centralConnected}
        />

        <main className="no-print flex-1">
          {currentView === 'dashboard' && (
            <DashboardView
              activeRole={activeRole}
              records={records}
              sessionRecordIds={sessionRecordIds}
              isEphemeralServer={serverHealth ? !serverHealth.persistent : false}
              onStartNewScreening={handleStartNewScreening}
              onNavigateRecords={() => setCurrentView('records')}
              onNavigateSettings={() => setCurrentView('settings')}
              onPrintRecord={handlePrintRecord}
              onExportCsv={() => handleExportCsv()}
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
            />
          )}

          {currentView === 'settings' && (
            <SettingsAndDocsView
              activeRole={activeRole}
              contacts={contacts}
              records={records}
              lastBackupTime={lastBackupTime}
              serverHealth={serverHealth}
              onUpdateContacts={handleUpdateContacts}
              onDownloadBackup={() => exportBackupSnapshot(records, contacts)}
              onRestoreBackup={handleRestoreBackup}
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

        {/* Dedicated Print / PDF Report Container */}
        <PrintableReport record={printTarget} contacts={contacts} />
      </div>
    </div>
  );
}
