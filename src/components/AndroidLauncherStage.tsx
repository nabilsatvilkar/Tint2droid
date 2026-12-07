import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  FolderOpen,
  HardDrive,
  Home,
  Layers,
  Minimize2,
  Play,
  ShieldAlert,
  Terminal as TerminalIcon,
  X,
} from 'lucide-react';
import {
  AndroidPermissionsState,
  AndroidTaskWindow,
  CustomIconAsset,
  LauncherAppEntry,
  Tint2Config,
  TrayIconItem,
} from '../types/tint2';
import { IconResolver } from './IconResolver';
import { Tint2PanelRenderer } from './Tint2PanelRenderer';
import portraitWallpaper from '../assets/images/wallpaper_dusk_ridges_1796461134981.jpg';
import landscapeWallpaper from '../assets/images/wallpaper_slate_arch_1796461135960.jpg';

interface AndroidLauncherStageProps {
  deviceFormFactor: 'phone' | 'tablet';
  config: Tint2Config;
  now: Date;
  tasks: AndroidTaskWindow[];
  activeTaskId: string | null;
  activeDesktop: number;
  launcherApps: LauncherAppEntry[];
  trayIcons: TrayIconItem[];
  customIcons: CustomIconAsset[];
  permissions: AndroidPermissionsState;
  tint2RcText: string;
  onSwitchDesktop: (idx: number) => void;
  onSelectTask: (taskId: string) => void;
  onCloseTask: (taskId: string) => void;
  onMinimizeTask: (taskId: string) => void;
  onToggleTaskUrgent: (taskId: string) => void;
  onLaunchApp: (app: LauncherAppEntry) => void;
  onToggleTrayItem: (trayId: string) => void;
  onTogglePermission: (perm: keyof AndroidPermissionsState) => void;
  onGoHome: () => void;
}

const PORTRAIT_WALLPAPER = portraitWallpaper;
const LANDSCAPE_WALLPAPER = landscapeWallpaper;

export const AndroidLauncherStage: React.FC<AndroidLauncherStageProps> = ({
  deviceFormFactor,
  config,
  now,
  tasks,
  activeTaskId,
  activeDesktop,
  launcherApps,
  trayIcons,
  customIcons,
  permissions,
  tint2RcText,
  onSwitchDesktop,
  onSelectTask,
  onCloseTask,
  onMinimizeTask,
  onToggleTaskUrgent,
  onLaunchApp,
  onToggleTrayItem,
  onTogglePermission,
  onGoHome,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [wallpaperFailed, setWallpaperFailed] = useState(false);
  const [terminalCmd, setTerminalCmd] = useState('');
  const [terminalLog, setTerminalLog] = useState<string[]>([
    'u0_a142@android:~$ ls -la /sdcard/tint2/',
    'drwxrwx---  tint2rc',
    'drwxrwx---  icons/',
    'u0_a142@android:~$ tint2 --status',
    'panel_items: ' + config.panelItems.join(''),
  ]);

  const activeTask = tasks.find((t) => t.id === activeTaskId && !t.minimized) || null;
  const isShowingThirdPartyApp = activeTask !== null;

  // In Android, the tint2 launcher itself renders the panel on Home Screen.
  // When another app is foregrounded, drawing the taskbar/systray panel OVER other apps
  // strictly requires SYSTEM_ALERT_WINDOW (drawOverOtherApps).
  const canRenderPanel = !isShowingThirdPartyApp || permissions.drawOverOtherApps;

  const isTopBar = config.panelPositionV === 'top' && config.panelOrientation === 'horizontal';
  const isBottomBar =
    config.panelPositionV === 'bottom' && config.panelOrientation === 'horizontal';
  const isLeftBar =
    config.panelPositionH === 'left' && config.panelOrientation === 'vertical';
  const isRightBar =
    config.panelPositionH === 'right' && config.panelOrientation === 'vertical';

  const handleRunTerminal = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = terminalCmd.trim();
    if (!cmd) return;
    const out: string[] = [`u0_a142@android:~$ ${cmd}`];
    if (cmd === 'clear') {
      setTerminalLog([]);
      setTerminalCmd('');
      return;
    } else if (cmd === 'ls /sdcard/tint2/icons') {
      if (!permissions.storageAccess) {
        out.push('ls: permission denied (grant Storage access)');
      } else if (customIcons.length === 0) {
        out.push('(no custom icons uploaded yet)');
      } else {
        customIcons.forEach((icon) => out.push(`${icon.filename}  (${icon.sizeBytes} B)`));
      }
    } else if (cmd === 'cat /sdcard/tint2/tint2rc') {
      if (!permissions.storageAccess) {
        out.push('cat: permission denied (grant Storage access)');
      } else {
        out.push(...tint2RcText.split('\n').slice(0, 12), '... (truncated)');
      }
    } else if (cmd === 'dumpsys package org.tint2droid.launcher | grep permission') {
      out.push(
        `  android.permission.SYSTEM_ALERT_WINDOW: granted=${permissions.drawOverOtherApps}`,
        '  android.permission.PACKAGE_USAGE_STATS: special access (Usage access)',
        '  android.permission.FOREGROUND_SERVICE: granted=true',
        '  android.permission.ACCESS_NETWORK_STATE: granted=true'
      );
    } else if (cmd === 'help') {
      out.push(
        'Commands: ls /sdcard/tint2/icons | cat /sdcard/tint2/tint2rc | dumpsys package org.tint2droid.launcher | grep permission | clear'
      );
    } else {
      out.push(`sh: ${cmd}: executed (${config.panelItems.join('')} active)`);
    }
    setTerminalLog((prev) => [...prev.slice(-14), ...out]);
    setTerminalCmd('');
  };

  const wallpaperUrl =
    deviceFormFactor === 'phone' ? PORTRAIT_WALLPAPER : LANDSCAPE_WALLPAPER;

  const renderSimulatedAppBody = () => {
    if (!activeTask) return null;

    switch (activeTask.simulatedScreen) {
      case 'terminal':
        return (
          <div className="flex flex-col h-full bg-[#090d14] text-slate-200 font-mono text-xs p-3">
            <div className="flex-1 overflow-y-auto space-y-1">
              {terminalLog.map((line, i) => (
                <div
                  key={i}
                  className={
                    line.startsWith('u0_a142')
                      ? 'text-sky-400'
                      : line.includes('denied')
                      ? 'text-rose-400'
                      : 'text-slate-300'
                  }
                >
                  {line}
                </div>
              ))}
            </div>
            <form onSubmit={handleRunTerminal} className="mt-2 flex items-center gap-2 border-t border-slate-800 pt-2">
              <span className="text-sky-400">$</span>
              <input
                type="text"
                value={terminalCmd}
                onChange={(e) => setTerminalCmd(e.target.value)}
                placeholder="Type 'help' or 'ls /sdcard/tint2/icons'..."
                className="flex-1 bg-transparent text-slate-100 placeholder-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                className="px-2 py-1 rounded bg-slate-800 text-slate-200 hover:bg-slate-700 text-[11px]"
              >
                Run
              </button>
            </form>
          </div>
        );

      case 'files':
        return (
          <div className="flex flex-col h-full bg-[#111622] text-slate-200 p-4 overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                <HardDrive size={14} className="text-sky-400" />
                <span>/storage/emulated/0/tint2</span>
              </div>
              <span className="text-[11px] text-slate-400">
                {permissions.storageAccess ? 'Read/Write' : 'Blocked'}
              </span>
            </div>

            {!permissions.storageAccess ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-3">
                <ShieldAlert size={28} className="text-amber-400" />
                <p className="text-sm font-medium text-slate-100">
                  Storage permission required
                </p>
                <p className="text-xs text-slate-400 max-w-xs">
                  Grant Storage access so Tint2Droid can read and persist{' '}
                  <code className="text-slate-200">tint2rc</code> and custom icons in{' '}
                  <code className="text-slate-200">/sdcard/tint2/</code>.
                </p>
                <button
                  type="button"
                  onClick={() => onTogglePermission('storageAccess')}
                  className="px-3 py-1.5 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium"
                >
                  Allow Storage Access
                </button>
              </div>
            ) : (
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between px-3 py-2 rounded border border-slate-800 bg-slate-900/60">
                  <div className="flex items-center gap-2.5">
                    <FolderOpen size={15} className="text-sky-400" />
                    <span className="font-mono">tint2rc</span>
                  </div>
                  <span className="font-mono text-slate-400 tabular-nums">
                    {new Blob([tint2RcText]).size} B
                  </span>
                </div>
                <div className="pt-2 text-[11px] text-slate-400 font-medium">
                  Custom Icons ({customIcons.length})
                </div>
                {customIcons.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">
                    No custom PNG or SVG icons in /sdcard/tint2/icons yet. Upload one in the
                    Custom Icons tab.
                  </p>
                ) : (
                  customIcons.map((icon) => (
                    <div
                      key={icon.id}
                      className="flex items-center justify-between px-3 py-2 rounded border border-slate-800 bg-slate-900/40"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={icon.dataUrl}
                          alt={icon.name}
                          referrerPolicy="no-referrer"
                          className="w-4 h-4 object-contain"
                        />
                        <span className="font-mono truncate">{icon.filename}</span>
                      </div>
                      <span className="font-mono text-slate-400 tabular-nums shrink-0">
                        {Math.round(icon.sizeBytes / 1024) || 1} KB
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        );

      case 'settings':
        return (
          <div className="flex flex-col h-full bg-[#111622] text-slate-200 p-4 overflow-y-auto space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                App Permissions · Tint2Droid Launcher
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Strictly scoped to 2 Android permissions. No contacts, location, camera,
                microphone, or network telemetry requested.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-3 p-3 rounded-lg border border-slate-800 bg-slate-900/70">
                <div>
                  <div className="text-xs font-semibold text-slate-100">
                    Display over other apps
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                    android.permission.SYSTEM_ALERT_WINDOW
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Renders the tint2 taskbar panel and system tray overlay above active Android
                    apps.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onTogglePermission('drawOverOtherApps')}
                  className={`px-2.5 py-1 rounded text-xs font-medium shrink-0 transition-colors ${
                    permissions.drawOverOtherApps
                      ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  {permissions.drawOverOtherApps ? 'Allowed' : 'Denied'}
                </button>
              </div>

              <div className="flex items-start justify-between gap-3 p-3 rounded-lg border border-slate-800 bg-slate-900/70">
                <div>
                  <div className="text-xs font-semibold text-slate-100">
                    Storage (Config &amp; Custom Icons)
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                    android.permission.READ_EXTERNAL_STORAGE
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Reads and saves <code className="text-slate-200">tint2rc</code> profiles and
                    custom PNG/SVG icons in <code className="text-slate-200">/sdcard/tint2/</code>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onTogglePermission('storageAccess')}
                  className={`px-2.5 py-1 rounded text-xs font-medium shrink-0 transition-colors ${
                    permissions.storageAccess
                      ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  {permissions.storageAccess ? 'Allowed' : 'Denied'}
                </button>
              </div>
            </div>
          </div>
        );

      case 'browser':
        return (
          <div className="flex flex-col h-full bg-[#131926] text-slate-200">
            <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-800 bg-slate-900">
              <div className="flex-1 rounded bg-slate-950 border border-slate-800 px-2.5 py-1 text-xs font-mono text-slate-300 truncate">
                https://gitlab.com/o9000/tint2/-/wikis/Configure
              </div>
            </div>
            <div className="p-4 text-xs space-y-2 overflow-y-auto">
              <h4 className="font-semibold text-slate-100">tint2 Reference Summary</h4>
              <p className="text-slate-400 leading-relaxed">
                Your panel runs directly on top of Android windows when{' '}
                <code className="text-sky-300">SYSTEM_ALERT_WINDOW</code> is granted. Switch tasks,
                inspect tray icons, or minimize this browser from the live overlay panel.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-2 font-mono text-[11px]">
                <div className="p-2 rounded border border-slate-800 bg-slate-900/60">
                  <div className="text-slate-400">panel_items</div>
                  <div className="text-slate-100 mt-0.5">{config.panelItems.join('')}</div>
                </div>
                <div className="p-2 rounded border border-slate-800 bg-slate-900/60">
                  <div className="text-slate-400">panel_layer</div>
                  <div className="text-slate-100 mt-0.5">{config.panelLayer}</div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'music':
        return (
          <div className="flex flex-col h-full bg-[#101622] text-slate-200 p-4 justify-between">
            <div className="space-y-1">
              <div className="text-[11px] font-mono text-sky-400">FLAC · 44.1 kHz</div>
              <div className="text-sm font-semibold text-slate-100">Openbox Nocturne</div>
              <div className="text-xs text-slate-400">Local Storage · /Music/Ambient</div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-1 flex-1 rounded bg-slate-800 overflow-hidden">
                <div className="h-full w-2/5 bg-sky-400" />
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">01:42 / 04:10</span>
            </div>
          </div>
        );

      case 'notes':
      default:
        return (
          <div className="flex flex-col h-full bg-[#111622] text-slate-200 p-4 text-xs space-y-2 overflow-y-auto">
            <div className="font-mono text-sky-400"># /sdcard/tint2/notes.md</div>
            <p className="text-slate-300 leading-relaxed">
              • Only 2 permissions required: Draw Over Other Apps + Storage.
            </p>
            <p className="text-slate-300 leading-relaxed">
              • Upload custom PNG/SVG icons to replace launcher or system tray glyphs.
            </p>
            <p className="text-slate-300 leading-relaxed">
              • Toggle urgent status or multi-desktop mode to test taskbar state transitions.
            </p>
          </div>
        );
    }
  };

  return (
    <div className="flex flex-col items-center justify-center w-full">
      {/* Device Chassis */}
      <div
        className={`relative overflow-hidden rounded-2xl border border-slate-700/80 bg-[#080b11] shadow-2xl transition-all duration-200 ${
          deviceFormFactor === 'phone'
            ? 'w-full max-w-[390px] h-[660px]'
            : 'w-full max-w-[820px] h-[520px]'
        }`}
      >
        {/* Android Status Strip (subtle system bar when panel is not obscuring) */}
        <div className="relative z-10 flex items-center justify-between px-3.5 py-1.5 bg-black/55 text-[11px] font-mono tabular-nums text-slate-300 border-b border-white/5">
          <div className="flex items-center gap-2">
            <span>Android 14</span>
            <span className="text-slate-600">·</span>
            <span className={permissions.drawOverOtherApps ? 'text-emerald-400' : 'text-amber-400'}>
              {permissions.drawOverOtherApps ? 'Overlay ON' : 'Overlay OFF'}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span>D{activeDesktop + 1}</span>
            <span>{config.batteryLevel}%</span>
          </div>
        </div>

        {/* Main Screen Area inside Device */}
        <div
          className="relative w-full h-[calc(100%-28px)] overflow-hidden"
          style={{
            paddingTop: canRenderPanel && isTopBar ? `${config.panelHeight + config.panelMarginY}px` : 0,
            paddingBottom:
              canRenderPanel && isBottomBar ? `${config.panelHeight + config.panelMarginY}px` : 0,
            paddingLeft: canRenderPanel && isLeftBar ? `${config.panelHeight + config.panelMarginX}px` : 0,
            paddingRight:
              canRenderPanel && isRightBar ? `${config.panelHeight + config.panelMarginX}px` : 0,
          }}
        >
          {/* Wallpaper / Home Screen Layer */}
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-[#0e1524] to-slate-950">
            {!wallpaperFailed && (
              <img
                src={wallpaperUrl}
                alt="Android Launcher Wallpaper"
                referrerPolicy="no-referrer"
                onError={() => setWallpaperFailed(true)}
                className="w-full h-full object-cover opacity-85"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-black/25" />
          </div>

          {/* Home Launcher Desktop (Visible when no active foreground app) */}
          {!activeTask ? (
            <div className="relative z-10 flex flex-col justify-between h-full p-5">
              {/* Top Workspace / Permission Strip */}
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 rounded-md bg-black/50 backdrop-blur-md border border-white/10 p-1">
                  {[0, 1].map((idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onSwitchDesktop(idx)}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors ${
                        activeDesktop === idx
                          ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Workspace {idx + 1}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setDrawerOpen((o) => !o)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-black/50 hover:bg-black/70 backdrop-blur-md border border-white/10 text-xs text-slate-200 transition-colors"
                >
                  <Layers size={13} />
                  <span>Apps</span>
                </button>
              </div>

              {/* Desktop Icon Grid */}
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-4 my-auto max-w-md">
                {launcherApps.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => onLaunchApp(app)}
                    className="group flex flex-col items-center gap-2 p-2.5 rounded-xl bg-black/30 hover:bg-black/55 backdrop-blur-sm border border-white/10 hover:border-sky-400/40 transition-all"
                  >
                    <div className="w-10 h-10 rounded-lg bg-slate-900/80 border border-white/10 flex items-center justify-center text-slate-100 group-hover:scale-105 transition-transform">
                      <IconResolver
                        iconKey={app.iconKey}
                        customIconId={app.customIconId}
                        customIcons={customIcons}
                        size={22}
                        alt={app.label}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-100 truncate w-full text-center">
                      {app.label}
                    </span>
                  </button>
                ))}
              </div>

              {/* Minimal Launcher Tip */}
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300/90 bg-black/45 backdrop-blur-md border border-white/10 rounded-lg px-3 py-2">
                <span className="truncate">
                  Tap any app to test <code className="text-sky-300">Draw over other apps</code>
                </span>
                <span className="font-mono text-slate-400 shrink-0">
                  {tasks.length} running
                </span>
              </div>
            </div>
          ) : (
            /* Active Foreground Android App Container */
            <div className="relative z-10 flex flex-col h-full bg-[#0d111a] border border-slate-800">
              {/* App Window Titlebar (Simulated Android App Header) */}
              <div className="flex items-center justify-between px-3 py-2 bg-slate-900 border-b border-slate-800">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={onGoHome}
                    title="Return to Launcher Home"
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-100"
                  >
                    <Home size={14} />
                  </button>
                  <IconResolver
                    iconKey={activeTask.iconKey}
                    customIconId={activeTask.customIconId}
                    customIcons={customIcons}
                    size={15}
                    alt={activeTask.title}
                  />
                  <span className="text-xs font-medium text-slate-100 truncate">
                    {activeTask.title}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleTaskUrgent(activeTask.id)}
                    title="Toggle Urgent Hint"
                    className={`p-1 rounded text-xs transition-colors ${
                      activeTask.urgent
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <AlertTriangle size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMinimizeTask(activeTask.id)}
                    title="Minimize to Taskbar"
                    className="p-1 rounded text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                  >
                    <Minimize2 size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onCloseTask(activeTask.id)}
                    title="Close Window"
                    className="p-1 rounded text-slate-400 hover:bg-rose-900/40 hover:text-rose-300"
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>

              {/* Warning Banner when Draw Over Other Apps is OFF */}
              {!permissions.drawOverOtherApps && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 bg-amber-950/70 border-b border-amber-700/50 text-xs text-amber-200">
                  <span className="truncate">
                    Overlay hidden: grant Draw over other apps to pin tint2 over this app.
                  </span>
                  <button
                    type="button"
                    onClick={() => onTogglePermission('drawOverOtherApps')}
                    className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-[11px] font-medium shrink-0"
                  >
                    Grant Overlay
                  </button>
                </div>
              )}

              <div className="flex-1 min-h-0">{renderSimulatedAppBody()}</div>
            </div>
          )}

          {/* App Drawer Overlay */}
          {drawerOpen && (
            <div className="absolute inset-0 z-[25] bg-slate-950/92 backdrop-blur-md p-4 flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <span className="text-xs font-semibold text-slate-100">
                  Installed Android Apps
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto mt-3 space-y-1.5">
                {launcherApps.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      onLaunchApp(app);
                      setDrawerOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border border-slate-800/80 bg-slate-900/60 hover:bg-slate-800/80 text-left transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <IconResolver
                        iconKey={app.iconKey}
                        customIconId={app.customIconId}
                        customIcons={customIcons}
                        size={18}
                        alt={app.label}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-100 truncate">
                          {app.label}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">
                          {app.packageName}
                        </div>
                      </div>
                    </div>
                    <ChevronRight size={14} className="text-slate-500 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Live Tint2 Panel (rendered on Home Screen OR over any app when SYSTEM_ALERT_WINDOW is granted) */}
          {canRenderPanel && (
            <Tint2PanelRenderer
              config={config}
              now={now}
              tasks={tasks}
              activeTaskId={activeTaskId}
              activeDesktop={activeDesktop}
              launcherApps={launcherApps}
              trayIcons={trayIcons}
              customIcons={customIcons}
              onSwitchDesktop={onSwitchDesktop}
              onSelectTask={onSelectTask}
              onLaunchApp={onLaunchApp}
              onToggleDrawer={() => setDrawerOpen((o) => !o)}
              onToggleTrayItem={onToggleTrayItem}
            />
          )}
        </div>
      </div>

      {/* Quick Simulator Controls below Device */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-800 bg-slate-900/70 hover:bg-slate-800 text-slate-200 transition-colors"
        >
          <ArrowLeft size={13} />
          <span>Home Launcher</span>
        </button>
        <button
          type="button"
          onClick={() => {
            const term = launcherApps[0];
            if (term) onLaunchApp(term);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-800 bg-slate-900/70 hover:bg-slate-800 text-slate-200 transition-colors"
        >
          <TerminalIcon size={13} />
          <span>Launch Termux</span>
        </button>
        <button
          type="button"
          onClick={() => {
            if (tasks.length > 0) {
              const target = activeTask || tasks[0];
              onToggleTaskUrgent(target.id);
            }
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-800 bg-slate-900/70 hover:bg-slate-800 text-slate-200 transition-colors"
        >
          <Play size={13} />
          <span>Simulate Urgent Task</span>
        </button>
      </div>
    </div>
  );
};
