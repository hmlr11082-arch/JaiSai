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
import { DEFAULT_EMERGENCY_CONTACTS, DEMO_RECORDS } from './data/demoData';
import { exportBackupSnapshot, exportRecordsToCsv } from './utils/export';
import {
  deleteCentralScreening,
  fetchCentralContacts,
  fetchCentralScreenings,
  replaceCentralScreenings,
  saveCentralContacts,
  saveCentralScreening,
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
  const [centralConnected, setCentralConnected] = useState<boolean>(false);

  // Track IDs created during current browser session so Viewer can see only their own
  const [sessionRecordIds, setSessionRecordIds] = useState<string[]>([]);
  const [editingRecord, setEditingRecord] = useState<ScreeningRecord | null>(
    null
  );
  const [wizardKey, setWizardKey] = useState<number>(0);
  const [printTarget, setPrintTarget] = useState<ScreeningRecord | null>(null);

  // Load central records & contacts automatically on mount (student QR mode skips reading records)
  useEffect(() => {
    let active = true;

    const loadCentralData = async () => {
      const [remoteContacts, remoteRecords] = await Promise.all([
        fetchCentralContacts(),
        isStudentKioskMode ? Promise.resolve(null) : fetchCentralScreenings(),
      ]);

      if (!active) return;

      if (remoteContacts) {
        setContacts(remoteContacts);
        setCentralConnected(true);
      }

      if (remoteRecords) {
        setCentralConnected(true);
        setRecords((prevLocal) => {
          const remoteIds = new Set(remoteRecords.map((r) => r.id));
          const localUnsynced = prevLocal.filter(
            (r) => !remoteIds.has(r.id) && !r.isDemoData
          );
          if (localUnsynced.length > 0) {
            for (const rec of localUnsynced) {
              void saveCentralScreening(rec, false);
            }
          }
          return [...remoteRecords, ...localUnsynced].sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt)
          );
        });
      }
    };

    void loadCentralData();
    return () => {
      active = false;
    };
  }, [isStudentKioskMode]);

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
    }

    if (isEdit) {
      setRecords((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
      setEditingRecord(null);
    } else {
      setRecords((prev) => [saved, ...prev]);
      setSessionRecordIds((prev) => [saved.id, ...prev]);
    }

    return { syncedToCentral: res.ok };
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
    setRecords(snapshot.records);
    setContacts(snapshot.emergencyContacts);
    void replaceCentralScreenings(snapshot.records);
    void saveCentralContacts(snapshot.emergencyContacts);
  };

  const handleResetDemoData = () => {
    if (activeRole !== 'admin') return;
    setRecords(DEMO_RECORDS);
    setContacts(DEFAULT_EMERGENCY_CONTACTS);
    setSessionRecordIds([]);
    void replaceCentralScreenings(DEMO_RECORDS);
    void saveCentralContacts(DEFAULT_EMERGENCY_CONTACTS);
  };

  const handleClearAllRecords = () => {
    if (activeRole !== 'admin') return;
    setRecords([]);
    setSessionRecordIds([]);
    void replaceCentralScreenings([]);
  };

  const handleLoadSampleData = () => {
    setRecords(DEMO_RECORDS);
    void replaceCentralScreenings(DEMO_RECORDS);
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
              onStartNewScreening={handleStartNewScreening}
              onNavigateRecords={() => setCurrentView('records')}
              onPrintRecord={handlePrintRecord}
              onExportCsv={() => handleExportCsv()}
              onLoadSampleData={handleLoadSampleData}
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
              onUpdateContacts={handleUpdateContacts}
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

        {/* Dedicated Print / PDF Report Container */}
        <PrintableReport record={printTarget} contacts={contacts} />
      </div>
    </div>
  );
}
