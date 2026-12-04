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
  SummaryReportConfig,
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
import { ReportsView } from './components/ReportsView';
import { SettingsAndDocsView } from './components/SettingsAndDocsView';
import { PrintableReport } from './components/PrintableReport';
import { A4SummaryReportSheet } from './components/A4SummaryReportSheet';
import { Footer } from './components/Footer';

const STORAGE_KEYS = {
  CONTACTS: 'jaisai_real_contacts_v1',
  ROLE: 'jaisai_real_role_v1',
};

const LEGACY_RECORD_STORAGE_KEYS = [
  'jaisai_real_records_v1',
  'jaisai_pending_sync_ids_v1',
  'jaisai_real_backup_ts_v1',
];

function clearLegacyLocalBackups(): void {
  try {
    for (const key of LEGACY_RECORD_STORAGE_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
  }
}

function formatTimeNow(): string {
  const d = new Date();
  return d.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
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
  const [records, setRecords] = useState<ScreeningRecord[]>([]);
  const [contacts, setContacts] =
    useState<EmergencyContact[]>(loadInitialContacts);
  const [lastBackupTime, setLastBackupTime] = useState<string | null>(null);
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
  const [printSummaryConfig, setPrintSummaryConfig] =
    useState<SummaryReportConfig | null>(null);

  const realtimeScope: 'staff' | 'student' =
    isStudentKioskMode || activeRole === 'viewer' ? 'student' : 'staff';

  // Clean up any legacy device backups and subscribe to real-time central server state
  useEffect(() => {
    clearLegacyLocalBackups();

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
          setRecords(sortRecordsDesc(cleanRemote));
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

  // Persist emergency contacts config locally only (never back up screening records on device)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(contacts));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [contacts]);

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
      if (isEdit) {
        setRecords((prev) => upsertRecord(prev, saved));
        setEditingRecord(null);
      } else {
        setRecords((prev) => upsertRecord(prev, saved));
        setSessionRecordIds((prev) =>
          prev.includes(saved.id) ? prev : [saved.id, ...prev]
        );
      }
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
    setRecords((prev) => prev.filter((r) => r.id !== id));
    setSessionRecordIds((prev) => prev.filter((sid) => sid !== id));
    await deleteCentralScreening(id);
  };

  const handlePrintRecord = (record: ScreeningRecord) => {
    setPrintSummaryConfig(null);
    setPrintTarget(record);
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
      }, 60);
    });
  };

  const handlePrintSummary = (config: SummaryReportConfig) => {
    if (activeRole === 'viewer') return;
    setPrintTarget(null);
    setPrintSummaryConfig(config);
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
      }, 80);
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
            if (role === 'viewer') {
              if (editingRecord) setEditingRecord(null);
              if (currentView === 'reports') setCurrentView('dashboard');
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
              onNavigateReports={() => {
                setCurrentView('reports');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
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
              onNavigateReports={() => {
                setCurrentView('reports');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {currentView === 'reports' && (
            <ReportsView
              activeRole={activeRole}
              records={records}
              contacts={contacts}
              onPrintSummary={handlePrintSummary}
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
              onDownloadBackup={() => {
                exportBackupSnapshot(records, contacts);
                setLastBackupTime(formatTimeNow());
              }}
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
        {printSummaryConfig ? (
          <div className="hidden print-only">
            <A4SummaryReportSheet
              records={records}
              contacts={contacts}
              config={printSummaryConfig}
            />
          </div>
        ) : (
          <PrintableReport record={printTarget} contacts={contacts} />
        )}
      </div>
    </div>
  );
}
