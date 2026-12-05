import {
  LauncherAppEntry,
  PanelItemCode,
  Tint2Background,
  Tint2Config,
  TrayIconItem,
} from '../types/tint2';

export function hexToRgba(hex: string, alphaPercent: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  const a = Math.max(0, Math.min(100, alphaPercent)) / 100;
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
}

export function getBackgroundStyle(
  backgrounds: Tint2Background[],
  id: number,
  state: 'normal' | 'hover' | 'pressed' = 'normal'
): {
  backgroundColor: string;
  borderColor: string;
  borderWidth: string;
  borderStyle: string;
  borderRadius: string;
} {
  if (id === 0) {
    return {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
      borderWidth: '0px',
      borderStyle: 'solid',
      borderRadius: '0px',
    };
  }
  const bg = backgrounds.find((b) => b.id === id);
  if (!bg) {
    return {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
      borderWidth: '0px',
      borderStyle: 'solid',
      borderRadius: '0px',
    };
  }

  let fill = hexToRgba(bg.backgroundColor, bg.backgroundAlpha);
  let border = hexToRgba(bg.borderColor, bg.borderAlpha);
  if (state === 'hover') {
    fill = hexToRgba(bg.backgroundColorHover, bg.backgroundAlphaHover);
    border = hexToRgba(bg.borderColorHover, bg.borderAlphaHover);
  } else if (state === 'pressed') {
    fill = hexToRgba(bg.backgroundColorPressed, bg.backgroundAlphaPressed);
    border = hexToRgba(bg.borderColorPressed, bg.borderAlphaPressed);
  }

  return {
    backgroundColor: fill,
    borderColor: border,
    borderWidth: `${bg.borderWidth}px`,
    borderStyle: bg.borderWidth > 0 ? 'solid' : 'none',
    borderRadius: `${bg.rounded}px`,
  };
}

export const DEFAULT_LAUNCHER_APPS: LauncherAppEntry[] = [
  {
    id: 'app-terminal',
    label: 'Termux Shell',
    packageName: 'com.termux',
    desktopFile: '/sdcard/tint2/apps/termux.desktop',
    iconKey: 'terminal',
    pinnedToPanel: true,
  },
  {
    id: 'app-files',
    label: 'File Manager',
    packageName: 'org.tint2droid.files',
    desktopFile: '/sdcard/tint2/apps/files.desktop',
    iconKey: 'folder',
    pinnedToPanel: true,
  },
  {
    id: 'app-browser',
    label: 'Fennec Web',
    packageName: 'org.mozilla.fennec_fdroid',
    desktopFile: '/sdcard/tint2/apps/browser.desktop',
    iconKey: 'globe',
    pinnedToPanel: true,
  },
  {
    id: 'app-notes',
    label: 'Markor Notes',
    packageName: 'net.gsantner.markor',
    desktopFile: '/sdcard/tint2/apps/notes.desktop',
    iconKey: 'filetext',
    pinnedToPanel: false,
  },
  {
    id: 'app-music',
    label: 'Vanilla Audio',
    packageName: 'ch.blinkenlights.android.vanilla',
    desktopFile: '/sdcard/tint2/apps/music.desktop',
    iconKey: 'music',
    pinnedToPanel: false,
  },
  {
    id: 'app-settings',
    label: 'Android Settings',
    packageName: 'com.android.settings',
    desktopFile: '/sdcard/tint2/apps/settings.desktop',
    iconKey: 'settings',
    pinnedToPanel: true,
  },
];

export const DEFAULT_TRAY_ICONS: TrayIconItem[] = [
  {
    id: 'tray-wifi',
    label: 'Wi-Fi (5 GHz)',
    packageName: 'com.android.systemui.wifi',
    iconKey: 'wifi',
    visible: true,
    priority: 1,
    statusText: 'Connected · Lab-5G',
    active: true,
  },
  {
    id: 'tray-bt',
    label: 'Bluetooth',
    packageName: 'com.android.bluetooth',
    iconKey: 'bluetooth',
    visible: true,
    priority: 2,
    statusText: 'Idle · Ready to pair',
    active: false,
  },
  {
    id: 'tray-vol',
    label: 'Audio Mixer',
    packageName: 'com.android.audio',
    iconKey: 'volume',
    visible: true,
    priority: 3,
    statusText: 'Media 72%',
    active: true,
  },
  {
    id: 'tray-vpn',
    label: 'WireGuard VPN',
    packageName: 'com.wireguard.android',
    iconKey: 'shield',
    visible: true,
    priority: 4,
    statusText: 'Tunnel active · wg0',
    active: true,
  },
  {
    id: 'tray-dnd',
    label: 'Do Not Disturb',
    packageName: 'com.android.dnd',
    iconKey: 'belloff',
    visible: false,
    priority: 5,
    statusText: 'Notifications enabled',
    active: false,
  },
  {
    id: 'tray-sync',
    label: 'Syncthing Daemon',
    packageName: 'com.nutomic.syncthingandroid',
    iconKey: 'refresh',
    visible: true,
    priority: 6,
    statusText: 'Synced /sdcard/tint2',
    active: true,
  },
];

export const TINT2_PRESETS: Tint2Config[] = [
  {
    profileName: 'BunsenLabs Slate',
    backgrounds: [
      {
        id: 1,
        name: 'Panel Base',
        rounded: 0,
        borderWidth: 1,
        backgroundColor: '#11161f',
        backgroundAlpha: 92,
        borderColor: '#242e42',
        borderAlpha: 100,
        backgroundColorHover: '#11161f',
        backgroundAlphaHover: 92,
        borderColorHover: '#242e42',
        borderAlphaHover: 100,
        backgroundColorPressed: '#11161f',
        backgroundAlphaPressed: 92,
        borderColorPressed: '#242e42',
        borderAlphaPressed: 100,
      },
      {
        id: 2,
        name: 'Task Default',
        rounded: 3,
        borderWidth: 1,
        backgroundColor: '#1a2232',
        backgroundAlpha: 75,
        borderColor: '#2a3548',
        borderAlpha: 80,
        backgroundColorHover: '#232e42',
        backgroundAlphaHover: 90,
        borderColorHover: '#3b4a64',
        borderAlphaHover: 100,
        backgroundColorPressed: '#141b27',
        backgroundAlphaPressed: 95,
        borderColorPressed: '#38bdf8',
        borderAlphaPressed: 100,
      },
      {
        id: 3,
        name: 'Task Active',
        rounded: 3,
        borderWidth: 1,
        backgroundColor: '#1e293b',
        backgroundAlpha: 96,
        borderColor: '#38bdf8',
        borderAlpha: 90,
        backgroundColorHover: '#26354d',
        backgroundAlphaHover: 100,
        borderColorHover: '#7dd3fc',
        borderAlphaHover: 100,
        backgroundColorPressed: '#172030',
        backgroundAlphaPressed: 100,
        borderColorPressed: '#0284c7',
        borderAlphaPressed: 100,
      },
      {
        id: 4,
        name: 'Task Urgent',
        rounded: 3,
        borderWidth: 1,
        backgroundColor: '#7f1d1d',
        backgroundAlpha: 88,
        borderColor: '#f87171',
        borderAlpha: 100,
        backgroundColorHover: '#991b1b',
        backgroundAlphaHover: 95,
        borderColorHover: '#fca5a5',
        borderAlphaHover: 100,
        backgroundColorPressed: '#7f1d1d',
        backgroundAlphaPressed: 100,
        borderColorPressed: '#ef4444',
        borderAlphaPressed: 100,
      },
      {
        id: 5,
        name: 'Systray Box',
        rounded: 3,
        borderWidth: 1,
        backgroundColor: '#0c1017',
        backgroundAlpha: 75,
        borderColor: '#1f293a',
        borderAlpha: 85,
        backgroundColorHover: '#141b27',
        backgroundAlphaHover: 85,
        borderColorHover: '#334155',
        borderAlphaHover: 100,
        backgroundColorPressed: '#0c1017',
        backgroundAlphaPressed: 90,
        borderColorPressed: '#38bdf8',
        borderAlphaPressed: 100,
      },
    ],
    panelItems: ['L', 'T', 'E', 'S', 'B', 'C'],
    panelPositionV: 'bottom',
    panelPositionH: 'center',
    panelOrientation: 'horizontal',
    panelWidth: 100,
    panelWidthUnit: '%',
    panelHeight: 36,
    panelMarginX: 0,
    panelMarginY: 0,
    panelPaddingH: 6,
    panelPaddingV: 4,
    panelPaddingGap: 6,
    panelBackgroundId: 1,
    panelLayer: 'top',
    autohide: false,
    autohideShowTimeout: 0.1,
    autohideHideTimeout: 1.5,
    autohideHeight: 2,
    strutPolicy: 'follow_size',

    taskbarMode: 'multi_desktop',
    taskbarHideInactive: false,
    taskbarPaddingH: 2,
    taskbarPaddingV: 0,
    taskbarPaddingGap: 4,
    taskbarBackgroundId: 0,
    taskbarActiveBackgroundId: 0,
    taskbarName: true,
    taskbarNameFontColor: '#64748b',
    taskbarNameActiveFontColor: '#38bdf8',

    taskShowIcon: true,
    taskShowText: true,
    taskMaximumWidth: 150,
    taskMaximumHeight: 28,
    taskPaddingH: 8,
    taskPaddingV: 3,
    taskPaddingGap: 6,
    taskFontSize: 11,
    taskFontColor: '#94a3b8',
    taskActiveFontColor: '#f8fafc',
    taskUrgentFontColor: '#fef2f2',
    taskIconifiedFontColor: '#64748b',
    taskBackgroundId: 2,
    taskActiveBackgroundId: 3,
    taskUrgentBackgroundId: 4,
    taskIconifiedBackgroundId: 2,
    urgentBlink: true,

    systrayPaddingH: 6,
    systrayPaddingV: 2,
    systrayPaddingGap: 6,
    systrayBackgroundId: 5,
    systraySort: 'ascending',
    systrayIconSize: 16,
    systrayIconAlpha: 95,
    systrayIconSaturation: 0,
    systrayIconBrightness: 5,

    launcherPaddingH: 4,
    launcherPaddingV: 2,
    launcherPaddingGap: 4,
    launcherBackgroundId: 0,
    launcherIconSize: 20,

    clockTime1Format: '%H:%M',
    clockTime2Format: '%d %b',
    clockFontColor: '#e2e8f0',
    clockFontSize: 11,
    clockBackgroundId: 5,
    clockPaddingH: 8,
    clockPaddingV: 2,

    batteryLowStatus: 15,
    batteryFontColor: '#94a3b8',
    batteryFontSize: 11,
    batteryBackgroundId: 0,
    batteryPaddingH: 6,
    batteryPaddingV: 2,
    batteryLevel: 84,
    batteryCharging: false,

    execpCommand: 'uname -r | cut -d- -f1',
    execpOutput: '2.1°C · 1.4G free',
    execpInterval: 10,
    execpFontColor: '#94a3b8',
    execpBackgroundId: 0,
    execpPaddingH: 6,
    execpPaddingV: 2,
  },
  {
    profileName: 'Floating Android Dock',
    backgrounds: [
      {
        id: 1,
        name: 'Floating Bar',
        rounded: 10,
        borderWidth: 1,
        backgroundColor: '#0f172a',
        backgroundAlpha: 90,
        borderColor: '#334155',
        borderAlpha: 90,
        backgroundColorHover: '#0f172a',
        backgroundAlphaHover: 95,
        borderColorHover: '#475569',
        borderAlphaHover: 100,
        backgroundColorPressed: '#0f172a',
        backgroundAlphaPressed: 95,
        borderColorPressed: '#38bdf8',
        borderAlphaPressed: 100,
      },
      {
        id: 2,
        name: 'Task Inactive',
        rounded: 6,
        borderWidth: 0,
        backgroundColor: '#1e293b',
        backgroundAlpha: 55,
        borderColor: '#334155',
        borderAlpha: 0,
        backgroundColorHover: '#334155',
        backgroundAlphaHover: 75,
        borderColorHover: '#475569',
        borderAlphaHover: 50,
        backgroundColorPressed: '#0f172a',
        backgroundAlphaPressed: 90,
        borderColorPressed: '#38bdf8',
        borderAlphaPressed: 100,
      },
      {
        id: 3,
        name: 'Task Active',
        rounded: 6,
        borderWidth: 1,
        backgroundColor: '#0284c7',
        backgroundAlpha: 30,
        borderColor: '#38bdf8',
        borderAlpha: 85,
        backgroundColorHover: '#0284c7',
        backgroundAlphaHover: 45,
        borderColorHover: '#7dd3fc',
        borderAlphaHover: 100,
        backgroundColorPressed: '#0369a1',
        backgroundAlphaPressed: 50,
        borderColorPressed: '#38bdf8',
        borderAlphaPressed: 100,
      },
      {
        id: 4,
        name: 'Task Urgent',
        rounded: 6,
        borderWidth: 1,
        backgroundColor: '#dc2626',
        backgroundAlpha: 75,
        borderColor: '#fca5a5',
        borderAlpha: 100,
        backgroundColorHover: '#ef4444',
        backgroundAlphaHover: 85,
        borderColorHover: '#fecaca',
        borderAlphaHover: 100,
        backgroundColorPressed: '#b91c1c',
        backgroundAlphaPressed: 95,
        borderColorPressed: '#f87171',
        borderAlphaPressed: 100,
      },
      {
        id: 5,
        name: 'Tray Well',
        rounded: 6,
        borderWidth: 1,
        backgroundColor: '#090d16',
        backgroundAlpha: 70,
        borderColor: '#1e293b',
        borderAlpha: 80,
        backgroundColorHover: '#111827',
        backgroundAlphaHover: 80,
        borderColorHover: '#334155',
        borderAlphaHover: 100,
        backgroundColorPressed: '#090d16',
        backgroundAlphaPressed: 90,
        borderColorPressed: '#38bdf8',
        borderAlphaPressed: 100,
      },
    ],
    panelItems: ['L', 'T', 'S', 'B', 'C'],
    panelPositionV: 'bottom',
    panelPositionH: 'center',
    panelOrientation: 'horizontal',
    panelWidth: 94,
    panelWidthUnit: '%',
    panelHeight: 42,
    panelMarginX: 12,
    panelMarginY: 10,
    panelPaddingH: 8,
    panelPaddingV: 5,
    panelPaddingGap: 8,
    panelBackgroundId: 1,
    panelLayer: 'top',
    autohide: false,
    autohideShowTimeout: 0.1,
    autohideHideTimeout: 1.5,
    autohideHeight: 2,
    strutPolicy: 'none',

    taskbarMode: 'single_desktop',
    taskbarHideInactive: false,
    taskbarPaddingH: 2,
    taskbarPaddingV: 0,
    taskbarPaddingGap: 6,
    taskbarBackgroundId: 0,
    taskbarActiveBackgroundId: 0,
    taskbarName: false,
    taskbarNameFontColor: '#64748b',
    taskbarNameActiveFontColor: '#38bdf8',

    taskShowIcon: true,
    taskShowText: true,
    taskMaximumWidth: 136,
    taskMaximumHeight: 30,
    taskPaddingH: 8,
    taskPaddingV: 4,
    taskPaddingGap: 6,
    taskFontSize: 11,
    taskFontColor: '#cbd5e1',
    taskActiveFontColor: '#ffffff',
    taskUrgentFontColor: '#ffffff',
    taskIconifiedFontColor: '#64748b',
    taskBackgroundId: 2,
    taskActiveBackgroundId: 3,
    taskUrgentBackgroundId: 4,
    taskIconifiedBackgroundId: 2,
    urgentBlink: true,

    systrayPaddingH: 8,
    systrayPaddingV: 3,
    systrayPaddingGap: 8,
    systrayBackgroundId: 5,
    systraySort: 'left2right',
    systrayIconSize: 16,
    systrayIconAlpha: 100,
    systrayIconSaturation: 0,
    systrayIconBrightness: 0,

    launcherPaddingH: 4,
    launcherPaddingV: 2,
    launcherPaddingGap: 6,
    launcherBackgroundId: 5,
    launcherIconSize: 22,

    clockTime1Format: '%H:%M',
    clockTime2Format: '',
    clockFontColor: '#f1f5f9',
    clockFontSize: 12,
    clockBackgroundId: 5,
    clockPaddingH: 10,
    clockPaddingV: 4,

    batteryLowStatus: 20,
    batteryFontColor: '#cbd5e1',
    batteryFontSize: 11,
    batteryBackgroundId: 0,
    batteryPaddingH: 6,
    batteryPaddingV: 2,
    batteryLevel: 84,
    batteryCharging: true,

    execpCommand: 'dumpsys meminfo',
    execpOutput: 'RAM 3.2G',
    execpInterval: 15,
    execpFontColor: '#94a3b8',
    execpBackgroundId: 0,
    execpPaddingH: 6,
    execpPaddingV: 2,
  },
  {
    profileName: 'Top CrunchBang Rail',
    backgrounds: [
      {
        id: 1,
        name: 'Top Rail',
        rounded: 0,
        borderWidth: 1,
        backgroundColor: '#101010',
        backgroundAlpha: 96,
        borderColor: '#262626',
        borderAlpha: 100,
        backgroundColorHover: '#101010',
        backgroundAlphaHover: 96,
        borderColorHover: '#262626',
        borderAlphaHover: 100,
        backgroundColorPressed: '#101010',
        backgroundAlphaPressed: 96,
        borderColorPressed: '#262626',
        borderAlphaPressed: 100,
      },
      {
        id: 2,
        name: 'Task Flat',
        rounded: 0,
        borderWidth: 0,
        backgroundColor: '#171717',
        backgroundAlpha: 60,
        borderColor: '#404040',
        borderAlpha: 0,
        backgroundColorHover: '#262626',
        backgroundAlphaHover: 80,
        borderColorHover: '#525252',
        borderAlphaHover: 100,
        backgroundColorPressed: '#171717',
        backgroundAlphaPressed: 95,
        borderColorPressed: '#d4d4d4',
        borderAlphaPressed: 100,
      },
      {
        id: 3,
        name: 'Task Focused',
        rounded: 0,
        borderWidth: 1,
        backgroundColor: '#262626',
        backgroundAlpha: 100,
        borderColor: '#a3a3a3',
        borderAlpha: 80,
        backgroundColorHover: '#303030',
        backgroundAlphaHover: 100,
        borderColorHover: '#d4d4d4',
        borderAlphaHover: 100,
        backgroundColorPressed: '#171717',
        backgroundAlphaPressed: 100,
        borderColorPressed: '#ffffff',
        borderAlphaPressed: 100,
      },
      {
        id: 4,
        name: 'Task Urgent',
        rounded: 0,
        borderWidth: 1,
        backgroundColor: '#991b1b',
        backgroundAlpha: 90,
        borderColor: '#ef4444',
        borderAlpha: 100,
        backgroundColorHover: '#b91c1c',
        backgroundAlphaHover: 100,
        borderColorHover: '#f87171',
        borderAlphaHover: 100,
        backgroundColorPressed: '#7f1d1d',
        backgroundAlphaPressed: 100,
        borderColorPressed: '#ef4444',
        borderAlphaPressed: 100,
      },
      {
        id: 5,
        name: 'Tray Minimal',
        rounded: 0,
        borderWidth: 1,
        backgroundColor: '#171717',
        backgroundAlpha: 90,
        borderColor: '#2e2e2e',
        borderAlpha: 100,
        backgroundColorHover: '#262626',
        backgroundAlphaHover: 100,
        borderColorHover: '#404040',
        borderAlphaHover: 100,
        backgroundColorPressed: '#171717',
        backgroundAlphaPressed: 100,
        borderColorPressed: '#a3a3a3',
        borderAlphaPressed: 100,
      },
    ],
    panelItems: ['T', 'S', 'B', 'C'],
    panelPositionV: 'top',
    panelPositionH: 'center',
    panelOrientation: 'horizontal',
    panelWidth: 100,
    panelWidthUnit: '%',
    panelHeight: 28,
    panelMarginX: 0,
    panelMarginY: 0,
    panelPaddingH: 4,
    panelPaddingV: 2,
    panelPaddingGap: 4,
    panelBackgroundId: 1,
    panelLayer: 'top',
    autohide: false,
    autohideShowTimeout: 0.1,
    autohideHideTimeout: 1.0,
    autohideHeight: 2,
    strutPolicy: 'follow_size',

    taskbarMode: 'multi_desktop',
    taskbarHideInactive: false,
    taskbarPaddingH: 2,
    taskbarPaddingV: 0,
    taskbarPaddingGap: 3,
    taskbarBackgroundId: 0,
    taskbarActiveBackgroundId: 0,
    taskbarName: true,
    taskbarNameFontColor: '#737373',
    taskbarNameActiveFontColor: '#f5f5f5',

    taskShowIcon: false,
    taskShowText: true,
    taskMaximumWidth: 140,
    taskMaximumHeight: 22,
    taskPaddingH: 8,
    taskPaddingV: 2,
    taskPaddingGap: 4,
    taskFontSize: 10,
    taskFontColor: '#a3a3a3',
    taskActiveFontColor: '#fafafa',
    taskUrgentFontColor: '#ffffff',
    taskIconifiedFontColor: '#525252',
    taskBackgroundId: 2,
    taskActiveBackgroundId: 3,
    taskUrgentBackgroundId: 4,
    taskIconifiedBackgroundId: 2,
    urgentBlink: true,

    systrayPaddingH: 6,
    systrayPaddingV: 1,
    systrayPaddingGap: 6,
    systrayBackgroundId: 5,
    systraySort: 'ascending',
    systrayIconSize: 14,
    systrayIconAlpha: 90,
    systrayIconSaturation: -30,
    systrayIconBrightness: 0,

    launcherPaddingH: 4,
    launcherPaddingV: 2,
    launcherPaddingGap: 4,
    launcherBackgroundId: 0,
    launcherIconSize: 16,

    clockTime1Format: '%H:%M:%S',
    clockTime2Format: '',
    clockFontColor: '#e5e5e5',
    clockFontSize: 11,
    clockBackgroundId: 5,
    clockPaddingH: 8,
    clockPaddingV: 1,

    batteryLowStatus: 15,
    batteryFontColor: '#a3a3a3',
    batteryFontSize: 10,
    batteryBackgroundId: 0,
    batteryPaddingH: 6,
    batteryPaddingV: 1,
    batteryLevel: 84,
    batteryCharging: false,

    execpCommand: 'uptime -p',
    execpOutput: 'up 4h 18m',
    execpInterval: 30,
    execpFontColor: '#a3a3a3',
    execpBackgroundId: 0,
    execpPaddingH: 6,
    execpPaddingV: 1,
  },
  {
    profileName: 'Vertical Left Rail',
    backgrounds: [
      {
        id: 1,
        name: 'Vertical Sidebar',
        rounded: 0,
        borderWidth: 1,
        backgroundColor: '#131924',
        backgroundAlpha: 94,
        borderColor: '#233044',
        borderAlpha: 100,
        backgroundColorHover: '#131924',
        backgroundAlphaHover: 94,
        borderColorHover: '#233044',
        borderAlphaHover: 100,
        backgroundColorPressed: '#131924',
        backgroundAlphaPressed: 94,
        borderColorPressed: '#233044',
        borderAlphaPressed: 100,
      },
      {
        id: 2,
        name: 'Task Tile',
        rounded: 6,
        borderWidth: 1,
        backgroundColor: '#1a2333',
        backgroundAlpha: 75,
        borderColor: '#29374d',
        borderAlpha: 65,
        backgroundColorHover: '#233044',
        backgroundAlphaHover: 95,
        borderColorHover: '#38bdf8',
        borderAlphaHover: 60,
        backgroundColorPressed: '#111722',
        backgroundAlphaPressed: 95,
        borderColorPressed: '#38bdf8',
        borderAlphaPressed: 100,
      },
      {
        id: 3,
        name: 'Task Tile Active',
        rounded: 6,
        borderWidth: 1,
        backgroundColor: '#1e2c42',
        backgroundAlpha: 100,
        borderColor: '#38bdf8',
        borderAlpha: 95,
        backgroundColorHover: '#273854',
        backgroundAlphaHover: 100,
        borderColorHover: '#7dd3fc',
        borderAlphaHover: 100,
        backgroundColorPressed: '#162133',
        backgroundAlphaPressed: 100,
        borderColorPressed: '#0284c7',
        borderAlphaPressed: 100,
      },
      {
        id: 4,
        name: 'Task Urgent',
        rounded: 6,
        borderWidth: 1,
        backgroundColor: '#7f1d1d',
        backgroundAlpha: 90,
        borderColor: '#f87171',
        borderAlpha: 100,
        backgroundColorHover: '#991b1b',
        backgroundAlphaHover: 100,
        borderColorHover: '#fca5a5',
        borderAlphaHover: 100,
        backgroundColorPressed: '#7f1d1d',
        backgroundAlphaPressed: 100,
        borderColorPressed: '#ef4444',
        borderAlphaPressed: 100,
      },
      {
        id: 5,
        name: 'Tray Well',
        rounded: 6,
        borderWidth: 1,
        backgroundColor: '#0e131c',
        backgroundAlpha: 85,
        borderColor: '#202b3d',
        borderAlpha: 90,
        backgroundColorHover: '#151c29',
        backgroundAlphaHover: 90,
        borderColorHover: '#334155',
        borderAlphaHover: 100,
        backgroundColorPressed: '#0e131c',
        backgroundAlphaPressed: 100,
        borderColorPressed: '#38bdf8',
        borderAlphaPressed: 100,
      },
    ],
    panelItems: ['L', 'T', 'S', 'B', 'C'],
    panelPositionV: 'center',
    panelPositionH: 'left',
    panelOrientation: 'vertical',
    panelWidth: 100,
    panelWidthUnit: '%',
    panelHeight: 50,
    panelMarginX: 0,
    panelMarginY: 0,
    panelPaddingH: 6,
    panelPaddingV: 8,
    panelPaddingGap: 8,
    panelBackgroundId: 1,
    panelLayer: 'top',
    autohide: false,
    autohideShowTimeout: 0.1,
    autohideHideTimeout: 1.5,
    autohideHeight: 2,
    strutPolicy: 'follow_size',

    taskbarMode: 'single_desktop',
    taskbarHideInactive: false,
    taskbarPaddingH: 0,
    taskbarPaddingV: 4,
    taskbarPaddingGap: 6,
    taskbarBackgroundId: 0,
    taskbarActiveBackgroundId: 0,
    taskbarName: false,
    taskbarNameFontColor: '#64748b',
    taskbarNameActiveFontColor: '#38bdf8',

    taskShowIcon: true,
    taskShowText: false,
    taskMaximumWidth: 36,
    taskMaximumHeight: 36,
    taskPaddingH: 6,
    taskPaddingV: 6,
    taskPaddingGap: 4,
    taskFontSize: 10,
    taskFontColor: '#94a3b8',
    taskActiveFontColor: '#ffffff',
    taskUrgentFontColor: '#ffffff',
    taskIconifiedFontColor: '#64748b',
    taskBackgroundId: 2,
    taskActiveBackgroundId: 3,
    taskUrgentBackgroundId: 4,
    taskIconifiedBackgroundId: 2,
    urgentBlink: true,

    systrayPaddingH: 4,
    systrayPaddingV: 6,
    systrayPaddingGap: 6,
    systrayBackgroundId: 5,
    systraySort: 'ascending',
    systrayIconSize: 16,
    systrayIconAlpha: 95,
    systrayIconSaturation: 0,
    systrayIconBrightness: 0,

    launcherPaddingH: 2,
    launcherPaddingV: 4,
    launcherPaddingGap: 6,
    launcherBackgroundId: 0,
    launcherIconSize: 22,

    clockTime1Format: '%H:%M',
    clockTime2Format: '',
    clockFontColor: '#e2e8f0',
    clockFontSize: 10,
    clockBackgroundId: 5,
    clockPaddingH: 4,
    clockPaddingV: 5,

    batteryLowStatus: 15,
    batteryFontColor: '#94a3b8',
    batteryFontSize: 10,
    batteryBackgroundId: 0,
    batteryPaddingH: 4,
    batteryPaddingV: 3,
    batteryLevel: 84,
    batteryCharging: false,

    execpCommand: 'cat /proc/loadavg',
    execpOutput: '0.42',
    execpInterval: 10,
    execpFontColor: '#94a3b8',
    execpBackgroundId: 0,
    execpPaddingH: 4,
    execpPaddingV: 2,
  },
];

export function serializeTint2Config(
  config: Tint2Config,
  launcherApps: LauncherAppEntry[]
): string {
  const lines: string[] = [
    `#-------------------------------------`,
    `# Tint2Droid Configuration File`,
    `# Profile: ${config.profileName}`,
    `# Storage Path: /sdcard/tint2/tint2rc`,
    `#-------------------------------------`,
    ``,
    `#-------------------------------------`,
    `# Backgrounds`,
  ];

  for (const bg of config.backgrounds) {
    lines.push(
      `# Background ${bg.id}: ${bg.name}`,
      `rounded = ${bg.rounded}`,
      `border_width = ${bg.borderWidth}`,
      `border_sides = TBLR`,
      `background_color = ${bg.backgroundColor} ${bg.backgroundAlpha}`,
      `border_color = ${bg.borderColor} ${bg.borderAlpha}`,
      `background_color_hover = ${bg.backgroundColorHover} ${bg.backgroundAlphaHover}`,
      `border_color_hover = ${bg.borderColorHover} ${bg.borderAlphaHover}`,
      `background_color_pressed = ${bg.backgroundColorPressed} ${bg.backgroundAlphaPressed}`,
      `border_color_pressed = ${bg.borderColorPressed} ${bg.borderAlphaPressed}`,
      ``
    );
  }

  lines.push(
    `#-------------------------------------`,
    `# Panel`,
    `panel_items = ${config.panelItems.join('')}`,
    `panel_size = ${config.panelWidth}${config.panelWidthUnit} ${config.panelHeight}`,
    `panel_margin = ${config.panelMarginX} ${config.panelMarginY}`,
    `panel_padding = ${config.panelPaddingH} ${config.panelPaddingV} ${config.panelPaddingGap}`,
    `panel_background_id = ${config.panelBackgroundId}`,
    `wm_menu = 1`,
    `panel_dock = 1`,
    `panel_position = ${config.panelPositionV} ${config.panelPositionH} ${config.panelOrientation}`,
    `panel_layer = ${config.panelLayer}`,
    `strut_policy = ${config.strutPolicy}`,
    `autohide = ${config.autohide ? 1 : 0}`,
    `autohide_show_timeout = ${config.autohideShowTimeout}`,
    `autohide_hide_timeout = ${config.autohideHideTimeout}`,
    `autohide_height = ${config.autohideHeight}`,
    ``,
    `#-------------------------------------`,
    `# Taskbar`,
    `taskbar_mode = ${config.taskbarMode}`,
    `taskbar_hide_inactive_tasks = ${config.taskbarHideInactive ? 1 : 0}`,
    `taskbar_padding = ${config.taskbarPaddingH} ${config.taskbarPaddingV} ${config.taskbarPaddingGap}`,
    `taskbar_background_id = ${config.taskbarBackgroundId}`,
    `taskbar_active_background_id = ${config.taskbarActiveBackgroundId}`,
    `taskbar_name = ${config.taskbarName ? 1 : 0}`,
    `taskbar_name_font_color = ${config.taskbarNameFontColor} 100`,
    `taskbar_name_active_font_color = ${config.taskbarNameActiveFontColor} 100`,
    ``,
    `#-------------------------------------`,
    `# Task`,
    `task_text = ${config.taskShowText ? 1 : 0}`,
    `task_icon = ${config.taskShowIcon ? 1 : 0}`,
    `task_centered = 1`,
    `urgent_nb_of_blink = ${config.urgentBlink ? 10 : 0}`,
    `task_maximum_size = ${config.taskMaximumWidth} ${config.taskMaximumHeight}`,
    `task_padding = ${config.taskPaddingH} ${config.taskPaddingV} ${config.taskPaddingGap}`,
    `task_font = Sans ${config.taskFontSize}`,
    `task_font_color = ${config.taskFontColor} 100`,
    `task_active_font_color = ${config.taskActiveFontColor} 100`,
    `task_urgent_font_color = ${config.taskUrgentFontColor} 100`,
    `task_iconified_font_color = ${config.taskIconifiedFontColor} 100`,
    `task_background_id = ${config.taskBackgroundId}`,
    `task_active_background_id = ${config.taskActiveBackgroundId}`,
    `task_urgent_background_id = ${config.taskUrgentBackgroundId}`,
    `task_iconified_background_id = ${config.taskIconifiedBackgroundId}`,
    ``,
    `#-------------------------------------`,
    `# System tray (notification area)`,
    `systray_padding = ${config.systrayPaddingH} ${config.systrayPaddingV} ${config.systrayPaddingGap}`,
    `systray_background_id = ${config.systrayBackgroundId}`,
    `systray_sort = ${config.systraySort}`,
    `systray_icon_size = ${config.systrayIconSize}`,
    `systray_icon_asb = ${config.systrayIconAlpha} ${config.systrayIconSaturation} ${config.systrayIconBrightness}`,
    ``,
    `#-------------------------------------`,
    `# Launcher`,
    `launcher_padding = ${config.launcherPaddingH} ${config.launcherPaddingV} ${config.launcherPaddingGap}`,
    `launcher_background_id = ${config.launcherBackgroundId}`,
    `launcher_icon_size = ${config.launcherIconSize}`,
    `launcher_icon_theme = Tint2Droid-Custom`,
    ...launcherApps
      .filter((a) => a.pinnedToPanel)
      .map((a) => `launcher_item_app = ${a.desktopFile}`),
    ``,
    `#-------------------------------------`,
    `# Clock`,
    `time1_format = ${config.clockTime1Format}`,
    `time2_format = ${config.clockTime2Format}`,
    `clock_font = Sans ${config.clockFontSize}`,
    `clock_font_color = ${config.clockFontColor} 100`,
    `clock_padding = ${config.clockPaddingH} ${config.clockPaddingV}`,
    `clock_background_id = ${config.clockBackgroundId}`,
    ``,
    `#-------------------------------------`,
    `# Battery`,
    `battery_tooltip = 1`,
    `battery_low_status = ${config.batteryLowStatus}`,
    `battery_font = Sans ${config.batteryFontSize}`,
    `battery_font_color = ${config.batteryFontColor} 100`,
    `battery_padding = ${config.batteryPaddingH} ${config.batteryPaddingV}`,
    `battery_background_id = ${config.batteryBackgroundId}`,
    ``,
    `#-------------------------------------`,
    `# Executor`,
    `execp = new`,
    `execp_command = ${config.execpCommand}`,
    `execp_interval = ${config.execpInterval}`,
    `execp_font_color = ${config.execpFontColor} 100`,
    `execp_padding = ${config.execpPaddingH} ${config.execpPaddingV}`,
    `execp_background_id = ${config.execpBackgroundId}`
  );

  return lines.join('\n');
}

export function parseTint2Rc(raw: string, base: Tint2Config): Tint2Config {
  const next: Tint2Config = JSON.parse(JSON.stringify(base));
  const lines = raw.split(/\r?\n/);

  const parsedBackgrounds: Tint2Background[] = [];
  let currentBg: Tint2Background | null = null;

  const parseColorPair = (val: string): [string, number] => {
    const parts = val.trim().split(/\s+/);
    const hex = parts[0]?.startsWith('#') ? parts[0] : '#11161f';
    const alpha = parts[1] !== undefined ? Number(parts[1]) : 100;
    return [hex, Number.isFinite(alpha) ? alpha : 100];
  };

  for (const lineRaw of lines) {
    const line = lineRaw.trim();
    if (!line || line.startsWith('#')) {
      if (line.startsWith('# Profile:')) {
        next.profileName = line.replace('# Profile:', '').trim() || next.profileName;
      }
      continue;
    }

    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim();

    if (key === 'rounded') {
      if (currentBg) parsedBackgrounds.push(currentBg);
      const id = parsedBackgrounds.length + 1;
      currentBg = {
        id,
        name: `Background ${id}`,
        rounded: Number(val) || 0,
        borderWidth: 0,
        backgroundColor: '#11161f',
        backgroundAlpha: 90,
        borderColor: '#334155',
        borderAlpha: 100,
        backgroundColorHover: '#1e293b',
        backgroundAlphaHover: 95,
        borderColorHover: '#475569',
        borderAlphaHover: 100,
        backgroundColorPressed: '#0f172a',
        backgroundAlphaPressed: 100,
        borderColorPressed: '#38bdf8',
        borderAlphaPressed: 100,
      };
      continue;
    }

    if (currentBg) {
      if (key === 'border_width') {
        currentBg.borderWidth = Number(val) || 0;
        continue;
      }
      if (key === 'background_color') {
        const [c, a] = parseColorPair(val);
        currentBg.backgroundColor = c;
        currentBg.backgroundAlpha = a;
        continue;
      }
      if (key === 'border_color') {
        const [c, a] = parseColorPair(val);
        currentBg.borderColor = c;
        currentBg.borderAlpha = a;
        continue;
      }
      if (key === 'background_color_hover') {
        const [c, a] = parseColorPair(val);
        currentBg.backgroundColorHover = c;
        currentBg.backgroundAlphaHover = a;
        continue;
      }
      if (key === 'border_color_hover') {
        const [c, a] = parseColorPair(val);
        currentBg.borderColorHover = c;
        currentBg.borderAlphaHover = a;
        continue;
      }
      if (key === 'background_color_pressed') {
        const [c, a] = parseColorPair(val);
        currentBg.backgroundColorPressed = c;
        currentBg.backgroundAlphaPressed = a;
        continue;
      }
      if (key === 'border_color_pressed') {
        const [c, a] = parseColorPair(val);
        currentBg.borderColorPressed = c;
        currentBg.borderAlphaPressed = a;
        continue;
      }
    }

    switch (key) {
      case 'panel_items': {
        const items = val
          .toUpperCase()
          .split('')
          .filter((c): c is PanelItemCode =>
            ['L', 'T', 'S', 'B', 'C', 'E'].includes(c)
          );
        if (items.length > 0) next.panelItems = items;
        break;
      }
      case 'panel_size': {
        const parts = val.split(/\s+/);
        if (parts[0]) {
          if (parts[0].endsWith('%')) {
            next.panelWidthUnit = '%';
            next.panelWidth = Math.max(10, Math.min(100, parseInt(parts[0], 10) || 100));
          } else {
            next.panelWidthUnit = 'px';
            next.panelWidth = Math.max(80, parseInt(parts[0], 10) || 360);
          }
        }
        if (parts[1]) {
          next.panelHeight = Math.max(20, Math.min(96, parseInt(parts[1], 10) || 36));
        }
        break;
      }
      case 'panel_margin': {
        const [mx, my] = val.split(/\s+/).map(Number);
        if (Number.isFinite(mx)) next.panelMarginX = mx;
        if (Number.isFinite(my)) next.panelMarginY = my;
        break;
      }
      case 'panel_padding': {
        const [ph, pv, pg] = val.split(/\s+/).map(Number);
        if (Number.isFinite(ph)) next.panelPaddingH = ph;
        if (Number.isFinite(pv)) next.panelPaddingV = pv;
        if (Number.isFinite(pg)) next.panelPaddingGap = pg;
        break;
      }
      case 'panel_background_id':
        next.panelBackgroundId = Number(val) || 0;
        break;
      case 'panel_position': {
        const parts = val.split(/\s+/);
        if (parts[0] === 'top' || parts[0] === 'center' || parts[0] === 'bottom') {
          next.panelPositionV = parts[0];
        }
        if (parts[1] === 'left' || parts[1] === 'center' || parts[1] === 'right') {
          next.panelPositionH = parts[1];
        }
        if (parts[2] === 'horizontal' || parts[2] === 'vertical') {
          next.panelOrientation = parts[2];
        }
        break;
      }
      case 'panel_layer':
        if (val === 'top' || val === 'normal' || val === 'bottom') {
          next.panelLayer = val;
        }
        break;
      case 'autohide':
        next.autohide = val === '1';
        break;
      case 'taskbar_mode':
        if (val === 'single_desktop' || val === 'multi_desktop') {
          next.taskbarMode = val;
        }
        break;
      case 'taskbar_hide_inactive_tasks':
        next.taskbarHideInactive = val === '1';
        break;
      case 'taskbar_padding': {
        const [th, tv, tg] = val.split(/\s+/).map(Number);
        if (Number.isFinite(th)) next.taskbarPaddingH = th;
        if (Number.isFinite(tv)) next.taskbarPaddingV = tv;
        if (Number.isFinite(tg)) next.taskbarPaddingGap = tg;
        break;
      }
      case 'taskbar_background_id':
        next.taskbarBackgroundId = Number(val) || 0;
        break;
      case 'taskbar_name':
        next.taskbarName = val === '1';
        break;
      case 'task_text':
        next.taskShowText = val === '1';
        break;
      case 'task_icon':
        next.taskShowIcon = val === '1';
        break;
      case 'task_maximum_size': {
        const [tw, th] = val.split(/\s+/).map(Number);
        if (Number.isFinite(tw)) next.taskMaximumWidth = tw;
        if (Number.isFinite(th)) next.taskMaximumHeight = th;
        break;
      }
      case 'task_padding': {
        const [ph, pv, pg] = val.split(/\s+/).map(Number);
        if (Number.isFinite(ph)) next.taskPaddingH = ph;
        if (Number.isFinite(pv)) next.taskPaddingV = pv;
        if (Number.isFinite(pg)) next.taskPaddingGap = pg;
        break;
      }
      case 'task_font_color':
        next.taskFontColor = parseColorPair(val)[0];
        break;
      case 'task_active_font_color':
        next.taskActiveFontColor = parseColorPair(val)[0];
        break;
      case 'task_urgent_font_color':
        next.taskUrgentFontColor = parseColorPair(val)[0];
        break;
      case 'task_background_id':
        next.taskBackgroundId = Number(val) || 0;
        break;
      case 'task_active_background_id':
        next.taskActiveBackgroundId = Number(val) || 0;
        break;
      case 'task_urgent_background_id':
        next.taskUrgentBackgroundId = Number(val) || 0;
        break;
      case 'task_iconified_background_id':
        next.taskIconifiedBackgroundId = Number(val) || 0;
        break;
      case 'systray_padding': {
        const [sh, sv, sg] = val.split(/\s+/).map(Number);
        if (Number.isFinite(sh)) next.systrayPaddingH = sh;
        if (Number.isFinite(sv)) next.systrayPaddingV = sv;
        if (Number.isFinite(sg)) next.systrayPaddingGap = sg;
        break;
      }
      case 'systray_background_id':
        next.systrayBackgroundId = Number(val) || 0;
        break;
      case 'systray_sort':
        if (
          val === 'ascending' ||
          val === 'descending' ||
          val === 'left2right' ||
          val === 'right2left'
        ) {
          next.systraySort = val;
        }
        break;
      case 'systray_icon_size':
        next.systrayIconSize = Math.max(10, Math.min(36, Number(val) || 16));
        break;
      case 'systray_icon_asb': {
        const [a, s, b] = val.split(/\s+/).map(Number);
        if (Number.isFinite(a)) next.systrayIconAlpha = a;
        if (Number.isFinite(s)) next.systrayIconSaturation = s;
        if (Number.isFinite(b)) next.systrayIconBrightness = b;
        break;
      }
      case 'launcher_padding': {
        const [lh, lv, lg] = val.split(/\s+/).map(Number);
        if (Number.isFinite(lh)) next.launcherPaddingH = lh;
        if (Number.isFinite(lv)) next.launcherPaddingV = lv;
        if (Number.isFinite(lg)) next.launcherPaddingGap = lg;
        break;
      }
      case 'launcher_background_id':
        next.launcherBackgroundId = Number(val) || 0;
        break;
      case 'launcher_icon_size':
        next.launcherIconSize = Math.max(12, Math.min(40, Number(val) || 20));
        break;
      case 'time1_format':
        next.clockTime1Format = val;
        break;
      case 'time2_format':
        next.clockTime2Format = val;
        break;
      case 'clock_font_color':
        next.clockFontColor = parseColorPair(val)[0];
        break;
      case 'clock_background_id':
        next.clockBackgroundId = Number(val) || 0;
        break;
      case 'battery_low_status':
        next.batteryLowStatus = Number(val) || 15;
        break;
      case 'battery_font_color':
        next.batteryFontColor = parseColorPair(val)[0];
        break;
      case 'battery_background_id':
        next.batteryBackgroundId = Number(val) || 0;
        break;
      case 'execp_command':
        next.execpCommand = val;
        break;
    }
  }

  if (currentBg) parsedBackgrounds.push(currentBg);
  if (parsedBackgrounds.length > 0) {
    next.backgrounds = parsedBackgrounds;
  }

  return next;
}

export function formatTint2Clock(format: string, now: Date): string {
  if (!format.trim()) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const h24 = now.getHours();
  const h12 = h24 % 12 || 12;

  return format
    .replace(/%H/g, pad(h24))
    .replace(/%I/g, pad(h12))
    .replace(/%M/g, pad(now.getMinutes()))
    .replace(/%S/g, pad(now.getSeconds()))
    .replace(/%p/g, h24 >= 12 ? 'PM' : 'AM')
    .replace(/%a/g, days[now.getDay()])
    .replace(/%b/g, months[now.getMonth()])
    .replace(/%d/g, pad(now.getDate()))
    .replace(/%m/g, pad(now.getMonth() + 1))
    .replace(/%Y/g, String(now.getFullYear()));
}
