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
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { WorkspaceBar } from './components/WorkspaceBar';
import { DashboardView } from './components/DashboardView';
import { ScreeningWizard } from './components/ScreeningWizard';
import { RecordsView } from './components/RecordsView';
import { SettingsAndDocsView } from './components/SettingsAndDocsView';
import { PrintableReport } from './components/PrintableReport';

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
    return new URLSearchParams(window.location.search).get('mode') === 'student';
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

  // Track IDs created during current browser session so Viewer can see only their own
  const [sessionRecordIds, setSessionRecordIds] = useState<string[]>([]);
  const [editingRecord, setEditingRecord] = useState<ScreeningRecord | null>(
    null
  );
  const [wizardKey, setWizardKey] = useState<number>(0);
  const [printTarget, setPrintTarget] = useState<ScreeningRecord | null>(null);

  // Automatic local snapshot persistence on changes (Demo Mode only)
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

  const handleSaveRecord = (record: ScreeningRecord, isEdit: boolean) => {
    if (isEdit) {
      setRecords((prev) =>
        prev.map((r) => (r.id === record.id ? record : r))
      );
      setEditingRecord(null);
    } else {
      setRecords((prev) => [record, ...prev]);
      setSessionRecordIds((prev) => [record.id, ...prev]);
    }
  };

  const handleEditRecord = (record: ScreeningRecord) => {
    if (activeRole === 'viewer') return;
    setEditingRecord(record);
    setWizardKey((k) => k + 1);
    setCurrentView('screening');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteRecord = (id: string) => {
    if (activeRole !== 'admin') return;
    setRecords((prev) => prev.filter((r) => r.id !== id));
    setSessionRecordIds((prev) => prev.filter((sid) => sid !== id));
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

        <WorkspaceBar
          activeRole={activeRole}
          onChangeRole={(role) => {
            if (isStudentKioskMode) return;
            setActiveRole(role);
            if (role === 'viewer' && editingRecord) {
              setEditingRecord(null);
            }
          }}
          lastBackupTime={lastBackupTime}
          totalRecords={records.length}
          onOpenSettings={() => setCurrentView('settings')}
          isStudentKioskMode={isStudentKioskMode}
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
              onDeleteRecord={handleDeleteRecord}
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
              onUpdateContacts={setContacts}
              onDownloadBackup={() => exportBackupSnapshot(records, contacts)}
              onRestoreBackup={handleRestoreBackup}
              onResetDemoData={handleResetDemoData}
              onClearAllRecords={handleClearAllRecords}
            />
          )}
        </main>

        <footer className="no-print border-t border-[#EDF1F7] bg-white mt-12">
          <div className="px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
            <p>
              ใจใส คัดกรอง · เครื่องมือคัดกรองสุขภาพจิตวัยรุ่นเบื้องต้น (PHQ-A &amp; ST-5) · ไม่ใช่เครื่องมือวินิจฉัยโรค
            </p>
            {!isStudentKioskMode && (
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setCurrentView('settings')}
                  className="hover:text-[#0066FF] underline underline-offset-2"
                >
                  คู่มือการใช้งานและมาตรฐาน PDPA
                </button>
              </div>
            )}
          </div>
        </footer>

        {/* Dedicated Print / PDF Report Container */}
        <PrintableReport record={printTarget} contacts={contacts} />
      </div>
    </div>
  );
}
