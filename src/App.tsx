import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  HardDrive,
  Layers,
  Monitor,
  Smartphone,
} from 'lucide-react';
import {
  AndroidPermissionsState,
  AndroidTaskWindow,
  CustomIconAsset,
  LauncherAppEntry,
  Tint2Config,
  TrayIconItem,
} from './types/tint2';
import {
  DEFAULT_LAUNCHER_APPS,
  DEFAULT_TRAY_ICONS,
  TINT2_PRESETS,
  parseTint2Rc,
  serializeTint2Config,
} from './utils/tint2Parser';
import { AndroidLauncherStage } from './components/AndroidLauncherStage';
import { InspectorTab, PanelInspector } from './components/PanelInspector';

const STORAGE_KEYS = {
  CONFIG: 'tint2droid_config_v1',
  ICONS: 'tint2droid_custom_icons_v1',
  APPS: 'tint2droid_launcher_apps_v1',
  TRAY: 'tint2droid_tray_icons_v1',
  PROFILES: 'tint2droid_saved_profiles_v1',
  PERMS: 'tint2droid_permissions_v1',
};

const INITIAL_TASKS: AndroidTaskWindow[] = [
  {
    id: 'task-1',
    appId: 'app-terminal',
    title: 'Termux Shell',
    packageName: 'com.termux',
    desktopIndex: 0,
    minimized: false,
    urgent: false,
    iconKey: 'terminal',
    simulatedScreen: 'terminal',
  },
  {
    id: 'task-2',
    appId: 'app-files',
    title: 'File Manager',
    packageName: 'org.tint2droid.files',
    desktopIndex: 0,
    minimized: true,
    urgent: false,
    iconKey: 'folder',
    simulatedScreen: 'files',
  },
  {
    id: 'task-3',
    appId: 'app-browser',
    title: 'Fennec Web',
    packageName: 'org.mozilla.fennec_fdroid',
    desktopIndex: 1,
    minimized: false,
    urgent: false,
    iconKey: 'globe',
    simulatedScreen: 'browser',
  },
];

function safeLoad<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [config, setConfig] = useState<Tint2Config>(() =>
    safeLoad(STORAGE_KEYS.CONFIG, TINT2_PRESETS[0])
  );
  const [launcherApps, setLauncherApps] = useState<LauncherAppEntry[]>(() =>
    safeLoad(STORAGE_KEYS.APPS, DEFAULT_LAUNCHER_APPS)
  );
  const [trayIcons, setTrayIcons] = useState<TrayIconItem[]>(() =>
    safeLoad(STORAGE_KEYS.TRAY, DEFAULT_TRAY_ICONS)
  );
  const [customIcons, setCustomIcons] = useState<CustomIconAsset[]>(() =>
    safeLoad(STORAGE_KEYS.ICONS, [])
  );
  const [permissions, setPermissions] = useState<AndroidPermissionsState>(() =>
    safeLoad(STORAGE_KEYS.PERMS, {
      drawOverOtherApps: true,
      storageAccess: true,
    })
  );
  const [savedProfiles, setSavedProfiles] = useState<
    { name: string; rc: string; updatedAt: string }[]
  >(() => safeLoad(STORAGE_KEYS.PROFILES, []));

  const [tasks, setTasks] = useState<AndroidTaskWindow[]>(INITIAL_TASKS);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [activeDesktop, setActiveDesktop] = useState<number>(0);
  const [deviceFormFactor, setDeviceFormFactor] = useState<'phone' | 'tablet'>('phone');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('panel');
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!permissions.storageAccess) return;
    try {
      localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
      localStorage.setItem(STORAGE_KEYS.APPS, JSON.stringify(launcherApps));
      localStorage.setItem(STORAGE_KEYS.TRAY, JSON.stringify(trayIcons));
      localStorage.setItem(STORAGE_KEYS.ICONS, JSON.stringify(customIcons));
      localStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify(savedProfiles));
    } catch {
      // Ignore quota errors
    }
  }, [config, launcherApps, trayIcons, customIcons, savedProfiles, permissions.storageAccess]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PERMS, JSON.stringify(permissions));
    } catch {
      // Ignore
    }
  }, [permissions]);

  const tint2RcText = useMemo(
    () => serializeTint2Config(config, launcherApps),
    [config, launcherApps]
  );

  const handleDownloadFile = (
    filename: string,
    content: string,
    mime = 'text/plain;charset=utf-8'
  ) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const mapAppToScreen = (
    app: LauncherAppEntry
  ): AndroidTaskWindow['simulatedScreen'] => {
    if (app.packageName.includes('termux')) return 'terminal';
    if (app.packageName.includes('files')) return 'files';
    if (app.packageName.includes('fennec') || app.packageName.includes('browser'))
      return 'browser';
    if (app.packageName.includes('settings')) return 'settings';
    if (app.packageName.includes('vanilla') || app.packageName.includes('music'))
      return 'music';
    return 'notes';
  };

  const handleLaunchApp = (app: LauncherAppEntry) => {
    const existing = tasks.find((t) => t.appId === app.id);
    if (existing) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === existing.id
            ? {
                ...t,
                minimized: false,
                urgent: false,
                customIconId: app.customIconId,
                iconKey: app.iconKey,
              }
            : t
        )
      );
      setActiveDesktop(existing.desktopIndex);
      setActiveTaskId(existing.id);
      return;
    }

    const newTask: AndroidTaskWindow = {
      id: `task-${Date.now()}`,
      appId: app.id,
      title: app.label,
      packageName: app.packageName,
      desktopIndex: activeDesktop,
      minimized: false,
      urgent: false,
      iconKey: app.iconKey,
      customIconId: app.customIconId,
      simulatedScreen: mapAppToScreen(app),
    };
    setTasks((prev) => [...prev, newTask]);
    setActiveTaskId(newTask.id);
  };

  const handleSelectTask = (taskId: string) => {
    const clicked = tasks.find((t) => t.id === taskId);
    if (!clicked) return;

    if (activeTaskId === taskId && !clicked.minimized) {
      // Standard tint2 click-active-to-iconify behavior
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, minimized: true } : t))
      );
      setActiveTaskId(null);
      return;
    }

    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, minimized: false, urgent: false } : t
      )
    );
    setActiveDesktop(clicked.desktopIndex);
    setActiveTaskId(taskId);
  };

  const handleMinimizeTask = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, minimized: true } : t))
    );
    if (activeTaskId === taskId) setActiveTaskId(null);
  };

  const handleCloseTask = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    if (activeTaskId === taskId) setActiveTaskId(null);
  };

  const handleToggleTaskUrgent = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, urgent: !t.urgent } : t))
    );
  };

  const handleToggleTrayItem = (trayId: string) => {
    setTrayIcons((prev) =>
      prev.map((t) => (t.id === trayId ? { ...t, active: !t.active } : t))
    );
  };

  const handleTogglePermission = (perm: keyof AndroidPermissionsState) => {
    setPermissions((prev) => ({ ...prev, [perm]: !prev[perm] }));
  };

  const handleSaveProfile = (name: string) => {
    const entry = {
      name,
      rc: tint2RcText,
      updatedAt: new Date().toISOString(),
    };
    setSavedProfiles((prev) => [entry, ...prev.filter((p) => p.name !== name)]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17] text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="flex items-center justify-between gap-8 px-6 py-3.5 border-b border-slate-800/90 bg-[#0d121c]">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setInspectorTab('panel');
          }}
          className="text-base font-display font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
        >
          Tint2Droid
        </a>

        {/* Zone 2: 4 clean single-line text nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
          <button
            type="button"
            onClick={() => setInspectorTab('panel')}
            className={`hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 ${
              inspectorTab === 'panel' ? 'text-slate-100 underline underline-offset-4 decoration-sky-400' : ''
            }`}
          >
            Panel
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('tray')}
            className={`hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 ${
              inspectorTab === 'tray' ? 'text-slate-100 underline underline-offset-4 decoration-sky-400' : ''
            }`}
          >
            Tray &amp; Tasks
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('storage')}
            className={`hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 ${
              inspectorTab === 'storage' ? 'text-slate-100 underline underline-offset-4 decoration-sky-400' : ''
            }`}
          >
            Icons &amp; Storage
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('code')}
            className={`hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 ${
              inspectorTab === 'code' ? 'text-slate-100 underline underline-offset-4 decoration-sky-400' : ''
            }`}
          >
            Android Export
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => handleDownloadFile('tint2rc', tint2RcText)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-sky-600 hover:bg-sky-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download size={14} />
            <span>Export tint2rc</span>
          </button>
        </div>
      </header>

      {/* Workspace Toolbar: Android access + Viewport Form Factor */}
      <div className="border-b border-slate-800/70 bg-[#0f1420] px-6 py-2.5">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="text-slate-400 font-medium">Android access:</span>

            <button
              type="button"
              onClick={() => handleTogglePermission('drawOverOtherApps')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition-colors whitespace-nowrap ${
                permissions.drawOverOtherApps
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers size={13} />
              <span>
                Draw Over Apps: {permissions.drawOverOtherApps ? 'Allowed' : 'Denied'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTogglePermission('storageAccess')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition-colors whitespace-nowrap ${
                permissions.storageAccess
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              <HardDrive size={13} />
              <span>
                Studio storage: {permissions.storageAccess ? 'Allowed' : 'Denied'}
              </span>
            </button>

            <span
              title="Switch on once in Android Settings so the taskbar can list your recent apps."
              className="inline-flex items-center px-2.5 py-1 rounded-md border border-slate-700 bg-slate-900 text-slate-400 whitespace-nowrap"
            >
              Taskbar: Usage access
            </span>
            <span
              title="Switch on once in Android Settings so the tray can show apps with notifications."
              className="inline-flex items-center px-2.5 py-1 rounded-md border border-slate-700 bg-slate-900 text-slate-400 whitespace-nowrap"
            >
              Tray: Notification access
            </span>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setDeviceFormFactor('phone')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                deviceFormFactor === 'phone'
                  ? 'bg-slate-800 text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Smartphone size={13} />
              <span>Phone</span>
            </button>
            <button
              type="button"
              onClick={() => setDeviceFormFactor('tablet')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                deviceFormFactor === 'tablet'
                  ? 'bg-slate-800 text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Monitor size={13} />
              <span>Tablet</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Studio */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left/Center Dominant Anchor: Live Android Launcher & Tint2 Overlay Viewport */}
        <section className="lg:col-span-7 flex flex-col justify-start">
          <AndroidLauncherStage
            deviceFormFactor={deviceFormFactor}
            config={config}
            now={now}
            tasks={tasks}
            activeTaskId={activeTaskId}
            activeDesktop={activeDesktop}
            launcherApps={launcherApps}
            trayIcons={trayIcons}
            customIcons={customIcons}
            permissions={permissions}
            tint2RcText={tint2RcText}
            onSwitchDesktop={setActiveDesktop}
            onSelectTask={handleSelectTask}
            onCloseTask={handleCloseTask}
            onMinimizeTask={handleMinimizeTask}
            onToggleTaskUrgent={handleToggleTaskUrgent}
            onLaunchApp={handleLaunchApp}
            onToggleTrayItem={handleToggleTrayItem}
            onTogglePermission={handleTogglePermission}
            onGoHome={() => setActiveTaskId(null)}
          />
        </section>

        {/* Right Column: Panel, Tray, Storage/Icons & Android Source Inspector */}
        <aside className="lg:col-span-5 h-[680px]">
          <PanelInspector
            activeTab={inspectorTab}
            onTabChange={setInspectorTab}
            config={config}
            onChangeConfig={setConfig}
            onApplyPreset={(preset) => setConfig(JSON.parse(JSON.stringify(preset)))}
            launcherApps={launcherApps}
            onUpdateLauncherApps={setLauncherApps}
            trayIcons={trayIcons}
            onUpdateTrayIcons={setTrayIcons}
            customIcons={customIcons}
            onAddCustomIcon={(asset) => setCustomIcons((prev) => [asset, ...prev])}
            onDeleteCustomIcon={(id) => {
              setCustomIcons((prev) => prev.filter((c) => c.id !== id));
              setLauncherApps((prev) =>
                prev.map((a) => (a.customIconId === id ? { ...a, customIconId: undefined } : a))
              );
              setTrayIcons((prev) =>
                prev.map((t) => (t.customIconId === id ? { ...t, customIconId: undefined } : t))
              );
            }}
            permissions={permissions}
            onTogglePermission={handleTogglePermission}
            tint2RcText={tint2RcText}
            onApplyRawTint2Rc={(raw) => setConfig((prev) => parseTint2Rc(raw, prev))}
            savedProfiles={savedProfiles}
            onSaveProfile={handleSaveProfile}
            onLoadProfile={(rc) => setConfig((prev) => parseTint2Rc(rc, prev))}
            onDeleteProfile={(name) =>
              setSavedProfiles((prev) => prev.filter((p) => p.name !== name))
            }
            onDownloadFile={handleDownloadFile}
          />
        </aside>
      </main>
    </div>
  );
}
