export type PanelItemCode = 'L' | 'T' | 'S' | 'B' | 'C' | 'E';

export type PanelOrientation = 'horizontal' | 'vertical';
export type PanelVerticalPos = 'top' | 'center' | 'bottom';
export type PanelHorizontalPos = 'left' | 'center' | 'right';

export interface Tint2Background {
  id: number;
  name: string;
  rounded: number;
  borderWidth: number;
  backgroundColor: string;
  backgroundAlpha: number;
  borderColor: string;
  borderAlpha: number;
  backgroundColorHover: string;
  backgroundAlphaHover: number;
  borderColorHover: string;
  borderAlphaHover: number;
  backgroundColorPressed: string;
  backgroundAlphaPressed: number;
  borderColorPressed: string;
  borderAlphaPressed: number;
}

export interface CustomIconAsset {
  id: string;
  name: string;
  filename: string;
  dataUrl: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface LauncherAppEntry {
  id: string;
  label: string;
  packageName: string;
  desktopFile: string;
  iconKey: string;
  customIconId?: string;
  pinnedToPanel: boolean;
}

export interface TrayIconItem {
  id: string;
  label: string;
  packageName: string;
  iconKey: string;
  customIconId?: string;
  visible: boolean;
  priority: number;
  statusText: string;
  active: boolean;
}

export interface AndroidTaskWindow {
  id: string;
  appId: string;
  title: string;
  packageName: string;
  desktopIndex: number;
  minimized: boolean;
  urgent: boolean;
  iconKey: string;
  customIconId?: string;
  simulatedScreen: 'terminal' | 'files' | 'browser' | 'settings' | 'notes' | 'music';
}

export interface Tint2Config {
  profileName: string;
  backgrounds: Tint2Background[];
  panelItems: PanelItemCode[];
  panelPositionV: PanelVerticalPos;
  panelPositionH: PanelHorizontalPos;
  panelOrientation: PanelOrientation;
  panelWidth: number;
  panelWidthUnit: '%' | 'px';
  panelHeight: number;
  panelMarginX: number;
  panelMarginY: number;
  panelPaddingH: number;
  panelPaddingV: number;
  panelPaddingGap: number;
  panelBackgroundId: number;
  panelLayer: 'top' | 'normal' | 'bottom';
  autohide: boolean;
  autohideShowTimeout: number;
  autohideHideTimeout: number;
  autohideHeight: number;
  strutPolicy: 'follow_size' | 'minimum' | 'none';

  taskbarMode: 'single_desktop' | 'multi_desktop';
  taskbarHideInactive: boolean;
  taskbarPaddingH: number;
  taskbarPaddingV: number;
  taskbarPaddingGap: number;
  taskbarBackgroundId: number;
  taskbarActiveBackgroundId: number;
  taskbarName: boolean;
  taskbarNameFontColor: string;
  taskbarNameActiveFontColor: string;

  taskShowIcon: boolean;
  taskShowText: boolean;
  taskMaximumWidth: number;
  taskMaximumHeight: number;
  taskPaddingH: number;
  taskPaddingV: number;
  taskPaddingGap: number;
  taskFontSize: number;
  taskFontColor: string;
  taskActiveFontColor: string;
  taskUrgentFontColor: string;
  taskIconifiedFontColor: string;
  taskBackgroundId: number;
  taskActiveBackgroundId: number;
  taskUrgentBackgroundId: number;
  taskIconifiedBackgroundId: number;
  urgentBlink: boolean;

  systrayPaddingH: number;
  systrayPaddingV: number;
  systrayPaddingGap: number;
  systrayBackgroundId: number;
  systraySort: 'ascending' | 'descending' | 'left2right' | 'right2left';
  systrayIconSize: number;
  systrayIconAlpha: number;
  systrayIconSaturation: number;
  systrayIconBrightness: number;

  launcherPaddingH: number;
  launcherPaddingV: number;
  launcherPaddingGap: number;
  launcherBackgroundId: number;
  launcherIconSize: number;

  clockTime1Format: string;
  clockTime2Format: string;
  clockFontColor: string;
  clockFontSize: number;
  clockBackgroundId: number;
  clockPaddingH: number;
  clockPaddingV: number;

  batteryLowStatus: number;
  batteryFontColor: string;
  batteryFontSize: number;
  batteryBackgroundId: number;
  batteryPaddingH: number;
  batteryPaddingV: number;
  batteryLevel: number;
  batteryCharging: boolean;

  execpCommand: string;
  execpOutput: string;
  execpInterval: number;
  execpFontColor: string;
  execpBackgroundId: number;
  execpPaddingH: number;
  execpPaddingV: number;
}

export interface AndroidPermissionsState {
  drawOverOtherApps: boolean;
  storageAccess: boolean;
}
