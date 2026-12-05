import React, { useMemo, useState } from 'react';
import { Battery, BatteryCharging, Grid } from 'lucide-react';
import {
  AndroidTaskWindow,
  CustomIconAsset,
  LauncherAppEntry,
  Tint2Config,
  TrayIconItem,
} from '../types/tint2';
import { formatTint2Clock, getBackgroundStyle } from '../utils/tint2Parser';
import { IconResolver } from './IconResolver';

interface Tint2PanelRendererProps {
  config: Tint2Config;
  now: Date;
  tasks: AndroidTaskWindow[];
  activeTaskId: string | null;
  activeDesktop: number;
  launcherApps: LauncherAppEntry[];
  trayIcons: TrayIconItem[];
  customIcons: CustomIconAsset[];
  onSwitchDesktop: (idx: number) => void;
  onSelectTask: (taskId: string) => void;
  onLaunchApp: (app: LauncherAppEntry) => void;
  onToggleDrawer: () => void;
  onToggleTrayItem: (trayId: string) => void;
}

export const Tint2PanelRenderer: React.FC<Tint2PanelRendererProps> = ({
  config,
  now,
  tasks,
  activeTaskId,
  activeDesktop,
  launcherApps,
  trayIcons,
  customIcons,
  onSwitchDesktop,
  onSelectTask,
  onLaunchApp,
  onToggleDrawer,
  onToggleTrayItem,
}) => {
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);
  const [hoveredPanel, setHoveredPanel] = useState(false);
  const [activeTrayPopover, setActiveTrayPopover] = useState<string | null>(null);

  const isVertical = config.panelOrientation === 'vertical';
  const panelStyle = getBackgroundStyle(config.backgrounds, config.panelBackgroundId);

  const sortedTrayIcons = useMemo(() => {
    const visible = trayIcons.filter((t) => t.visible);
    const copy = [...visible];
    switch (config.systraySort) {
      case 'ascending':
        return copy.sort((a, b) => a.label.localeCompare(b.label));
      case 'descending':
        return copy.sort((a, b) => b.label.localeCompare(a.label));
      case 'right2left':
        return copy.sort((a, b) => b.priority - a.priority);
      case 'left2right':
      default:
        return copy.sort((a, b) => a.priority - b.priority);
    }
  }, [trayIcons, config.systraySort]);

  const systrayFilterStyle: React.CSSProperties = {
    opacity: Math.max(0.1, Math.min(1, config.systrayIconAlpha / 100)),
    filter: `saturate(${Math.max(0, 100 + config.systrayIconSaturation)}%) brightness(${Math.max(
      30,
      100 + config.systrayIconBrightness
    )}%)`,
  };

  const autohideCollapsed = config.autohide && !hoveredPanel;

  const positionClasses = useMemo(() => {
    if (isVertical) {
      const horiz = config.panelPositionH === 'right' ? 'right-0' : 'left-0';
      const vert =
        config.panelPositionV === 'top'
          ? 'top-0'
          : config.panelPositionV === 'bottom'
          ? 'bottom-0'
          : 'top-1/2 -translate-y-1/2';
      return `${horiz} ${vert}`;
    }
    const vert = config.panelPositionV === 'top' ? 'top-0' : 'bottom-0';
    const horiz =
      config.panelPositionH === 'left'
        ? 'left-0'
        : config.panelPositionH === 'right'
        ? 'right-0'
        : 'left-1/2 -translate-x-1/2';
    return `${vert} ${horiz}`;
  }, [isVertical, config.panelPositionH, config.panelPositionV]);

  const panelDimensions: React.CSSProperties = useMemo(() => {
    if (isVertical) {
      const hVal =
        config.panelWidthUnit === '%'
          ? `calc(${config.panelWidth}% - ${config.panelMarginY * 2}px)`
          : `${config.panelWidth}px`;
      return {
        height: hVal,
        width: autohideCollapsed ? `${Math.max(4, config.autohideHeight)}px` : `${config.panelHeight}px`,
        marginLeft: `${config.panelMarginX}px`,
        marginRight: `${config.panelMarginX}px`,
        marginTop: config.panelPositionV === 'center' ? '0px' : `${config.panelMarginY}px`,
        marginBottom: config.panelPositionV === 'center' ? '0px' : `${config.panelMarginY}px`,
      };
    }
    const wVal =
      config.panelWidthUnit === '%'
        ? `calc(${config.panelWidth}% - ${config.panelMarginX * 2}px)`
        : `${config.panelWidth}px`;
    return {
      width: wVal,
      height: autohideCollapsed ? `${Math.max(4, config.autohideHeight)}px` : `${config.panelHeight}px`,
      marginLeft: config.panelPositionH === 'center' ? '0px' : `${config.panelMarginX}px`,
      marginRight: config.panelPositionH === 'center' ? '0px' : `${config.panelMarginX}px`,
      marginTop: `${config.panelMarginY}px`,
      marginBottom: `${config.panelMarginY}px`,
    };
  }, [
    isVertical,
    config.panelWidth,
    config.panelWidthUnit,
    config.panelHeight,
    config.panelMarginX,
    config.panelMarginY,
    config.panelPositionH,
    config.panelPositionV,
    autohideCollapsed,
    config.autohideHeight,
  ]);

  const pinnedApps = launcherApps.filter((a) => a.pinnedToPanel);
  const desktopList = config.taskbarMode === 'multi_desktop' ? [0, 1] : [0];

  const renderItem = (code: string, index: number) => {
    switch (code) {
      case 'L': {
        const bgStyle = getBackgroundStyle(config.backgrounds, config.launcherBackgroundId);
        return (
          <div
            key={`L-${index}`}
            style={{
              ...bgStyle,
              padding: `${config.launcherPaddingV}px ${config.launcherPaddingH}px`,
              gap: `${config.launcherPaddingGap}px`,
            }}
            className={`flex items-center shrink-0 ${isVertical ? 'flex-col' : 'flex-row'}`}
          >
            <button
              type="button"
              onClick={onToggleDrawer}
              title="Open App Drawer"
              className="flex items-center justify-center rounded text-slate-200 hover:text-sky-300 hover:bg-white/10 transition-colors p-1"
            >
              <Grid size={Math.max(14, config.launcherIconSize - 2)} />
            </button>
            {pinnedApps.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => onLaunchApp(app)}
                title={`Launch ${app.label}`}
                className="flex items-center justify-center rounded hover:bg-white/10 transition-transform active:scale-95 p-0.5 text-slate-200"
              >
                <IconResolver
                  iconKey={app.iconKey}
                  customIconId={app.customIconId}
                  customIcons={customIcons}
                  size={config.launcherIconSize}
                  alt={app.label}
                />
              </button>
            ))}
          </div>
        );
      }

      case 'T': {
        return (
          <div
            key={`T-${index}`}
            style={{
              gap: `${config.taskbarPaddingGap}px`,
              padding: `${config.taskbarPaddingV}px ${config.taskbarPaddingH}px`,
            }}
            className={`flex flex-1 min-w-0 min-h-0 overflow-hidden ${
              isVertical ? 'flex-col items-center' : 'flex-row items-center'
            }`}
          >
            {desktopList.map((deskIdx) => {
              const deskTasks =
                config.taskbarMode === 'multi_desktop'
                  ? tasks.filter((t) => t.desktopIndex === deskIdx)
                  : tasks;
              const visibleTasks = config.taskbarHideInactive
                ? deskTasks.filter((t) => t.id === activeTaskId)
                : deskTasks;
              const isDeskActive = activeDesktop === deskIdx;
              const tbBg = getBackgroundStyle(
                config.backgrounds,
                isDeskActive ? config.taskbarActiveBackgroundId : config.taskbarBackgroundId
              );

              return (
                <div
                  key={`desk-${deskIdx}`}
                  style={{
                    ...tbBg,
                    gap: `${config.taskPaddingGap}px`,
                  }}
                  className={`flex items-center min-w-0 ${
                    isVertical ? 'flex-col w-full' : 'flex-row flex-1 h-full'
                  }`}
                >
                  {config.taskbarName && (
                    <button
                      type="button"
                      onClick={() => onSwitchDesktop(deskIdx)}
                      style={{
                        color: isDeskActive
                          ? config.taskbarNameActiveFontColor
                          : config.taskbarNameFontColor,
                      }}
                      className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded hover:bg-white/5 shrink-0 whitespace-nowrap"
                      title={`Switch to Desktop ${deskIdx + 1}`}
                    >
                      D{deskIdx + 1}
                    </button>
                  )}

                  {visibleTasks.map((task) => {
                    const isActive = task.id === activeTaskId && !task.minimized;
                    const isUrgent = task.urgent;
                    const isHovered = hoveredTaskId === task.id;
                    const bgId = isUrgent
                      ? config.taskUrgentBackgroundId
                      : isActive
                      ? config.taskActiveBackgroundId
                      : task.minimized
                      ? config.taskIconifiedBackgroundId
                      : config.taskBackgroundId;

                    const tBg = getBackgroundStyle(
                      config.backgrounds,
                      bgId,
                      isHovered ? 'hover' : 'normal'
                    );

                    const fontColor = isUrgent
                      ? config.taskUrgentFontColor
                      : isActive
                      ? config.taskActiveFontColor
                      : task.minimized
                      ? config.taskIconifiedFontColor
                      : config.taskFontColor;

                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => onSelectTask(task.id)}
                        onMouseEnter={() => setHoveredTaskId(task.id)}
                        onMouseLeave={() => setHoveredTaskId(null)}
                        title={`${task.title} (${task.packageName})`}
                        style={{
                          ...tBg,
                          color: fontColor,
                          maxWidth: isVertical ? '100%' : `${config.taskMaximumWidth}px`,
                          maxHeight: `${config.taskMaximumHeight}px`,
                          padding: `${config.taskPaddingV}px ${config.taskPaddingH}px`,
                          gap: `${config.taskPaddingGap}px`,
                          fontSize: `${config.taskFontSize}px`,
                        }}
                        className={`flex items-center min-w-0 transition-colors duration-100 select-none ${
                          isVertical ? 'w-full justify-center' : 'flex-1 h-full justify-start'
                        } ${isUrgent && config.urgentBlink ? 'animate-pulse' : ''}`}
                      >
                        {config.taskShowIcon && (
                          <IconResolver
                            iconKey={task.iconKey}
                            customIconId={task.customIconId}
                            customIcons={customIcons}
                            size={Math.min(16, Math.max(12, config.taskFontSize + 3))}
                            alt={task.title}
                          />
                        )}
                        {config.taskShowText && !isVertical && (
                          <span className="truncate font-medium leading-none">
                            {task.minimized ? `[${task.title}]` : task.title}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        );
      }

      case 'S': {
        const trayBg = getBackgroundStyle(config.backgrounds, config.systrayBackgroundId);
        return (
          <div
            key={`S-${index}`}
            style={{
              ...trayBg,
              padding: `${config.systrayPaddingV}px ${config.systrayPaddingH}px`,
              gap: `${config.systrayPaddingGap}px`,
            }}
            className={`relative flex items-center shrink-0 ${
              isVertical ? 'flex-col' : 'flex-row'
            }`}
          >
            {sortedTrayIcons.length === 0 ? (
              <span className="text-[10px] text-slate-500 px-1 font-mono">0</span>
            ) : (
              sortedTrayIcons.map((tray) => (
                <button
                  key={tray.id}
                  type="button"
                  onClick={() => {
                    onToggleTrayItem(tray.id);
                    setActiveTrayPopover((prev) => (prev === tray.id ? null : tray.id));
                  }}
                  title={`${tray.label}: ${tray.statusText}`}
                  className={`relative flex items-center justify-center rounded p-0.5 transition-colors hover:bg-white/10 ${
                    tray.active ? 'text-slate-100' : 'text-slate-500'
                  }`}
                >
                  <IconResolver
                    iconKey={tray.iconKey}
                    customIconId={tray.customIconId}
                    customIcons={customIcons}
                    size={config.systrayIconSize}
                    filterStyle={systrayFilterStyle}
                    alt={tray.label}
                  />
                </button>
              ))
            )}

            {activeTrayPopover && (
              <div
                className={`absolute z-30 w-52 rounded-md border border-slate-700 bg-slate-900/95 p-2.5 text-left text-xs text-slate-200 shadow-lg backdrop-blur ${
                  config.panelPositionV === 'top' ? 'top-full mt-2 right-0' : 'bottom-full mb-2 right-0'
                }`}
              >
                {(() => {
                  const item = sortedTrayIcons.find((i) => i.id === activeTrayPopover);
                  if (!item) return null;
                  return (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-100 truncate">{item.label}</span>
                        <span className="text-[10px] font-mono text-sky-400 shrink-0">
                          {item.active ? 'ON' : 'OFF'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">{item.statusText}</p>
                      <p className="text-[10px] font-mono text-slate-500 truncate">
                        {item.packageName}
                      </p>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        );
      }

      case 'B': {
        const batBg = getBackgroundStyle(config.backgrounds, config.batteryBackgroundId);
        const isLow = config.batteryLevel <= config.batteryLowStatus;
        return (
          <div
            key={`B-${index}`}
            style={{
              ...batBg,
              color: isLow ? '#f87171' : config.batteryFontColor,
              fontSize: `${config.batteryFontSize}px`,
              padding: `${config.batteryPaddingV}px ${config.batteryPaddingH}px`,
            }}
            className={`flex items-center gap-1 shrink-0 font-mono tabular-nums ${
              isVertical ? 'flex-col text-center' : 'flex-row'
            }`}
            title={`Battery ${config.batteryLevel}% ${config.batteryCharging ? '(Charging)' : ''}`}
          >
            {config.batteryCharging ? (
              <BatteryCharging size={13} className="text-emerald-400 shrink-0" />
            ) : (
              <Battery size={13} className="shrink-0" />
            )}
            <span>{config.batteryLevel}%</span>
          </div>
        );
      }

      case 'C': {
        const clkBg = getBackgroundStyle(config.backgrounds, config.clockBackgroundId);
        const line1 = formatTint2Clock(config.clockTime1Format, now);
        const line2 = formatTint2Clock(config.clockTime2Format, now);
        return (
          <div
            key={`C-${index}`}
            style={{
              ...clkBg,
              color: config.clockFontColor,
              fontSize: `${config.clockFontSize}px`,
              padding: `${config.clockPaddingV}px ${config.clockPaddingH}px`,
            }}
            className="flex flex-col items-center justify-center shrink-0 font-mono tabular-nums leading-tight"
          >
            {line1 && <span className="font-semibold whitespace-nowrap">{line1}</span>}
            {line2 && (
              <span className="text-[9px] opacity-75 whitespace-nowrap">{line2}</span>
            )}
          </div>
        );
      }

      case 'E': {
        const exBg = getBackgroundStyle(config.backgrounds, config.execpBackgroundId);
        return (
          <div
            key={`E-${index}`}
            style={{
              ...exBg,
              color: config.execpFontColor,
              padding: `${config.execpPaddingV}px ${config.execpPaddingH}px`,
            }}
            title={`execp: ${config.execpCommand}`}
            className="hidden sm:flex items-center shrink-0 text-[10px] font-mono tabular-nums whitespace-nowrap"
          >
            {config.execpOutput}
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div
      onMouseEnter={() => setHoveredPanel(true)}
      onMouseLeave={() => setHoveredPanel(false)}
      style={{
        ...panelStyle,
        ...panelDimensions,
        padding: autohideCollapsed
          ? '0px'
          : `${config.panelPaddingV}px ${config.panelPaddingH}px`,
        gap: `${config.panelPaddingGap}px`,
      }}
      className={`absolute z-20 flex transition-all duration-150 ${positionClasses} ${
        isVertical ? 'flex-col items-center' : 'flex-row items-center'
      }`}
    >
      {!autohideCollapsed && config.panelItems.map((code, idx) => renderItem(code, idx))}
    </div>
  );
};
