import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  ImagePlus,
  Pin,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AndroidPermissionsState,
  CustomIconAsset,
  LauncherAppEntry,
  PanelItemCode,
  Tint2Background,
  Tint2Config,
  TrayIconItem,
} from '../types/tint2';
import { TINT2_PRESETS } from '../utils/tint2Parser';
import {
  generateAndroidManifestXml,
  generateTint2OverlayServiceKt,
} from '../utils/androidExporter';
import { BUILTIN_ICON_KEYS, IconResolver } from './IconResolver';

export type InspectorTab = 'panel' | 'tray' | 'storage' | 'code';

interface PanelInspectorProps {
  activeTab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  config: Tint2Config;
  onChangeConfig: (updater: (prev: Tint2Config) => Tint2Config) => void;
  onApplyPreset: (preset: Tint2Config) => void;
  launcherApps: LauncherAppEntry[];
  onUpdateLauncherApps: (updater: (prev: LauncherAppEntry[]) => LauncherAppEntry[]) => void;
  trayIcons: TrayIconItem[];
  onUpdateTrayIcons: (updater: (prev: TrayIconItem[]) => TrayIconItem[]) => void;
  customIcons: CustomIconAsset[];
  onAddCustomIcon: (asset: CustomIconAsset) => void;
  onDeleteCustomIcon: (id: string) => void;
  permissions: AndroidPermissionsState;
  onTogglePermission: (perm: keyof AndroidPermissionsState) => void;
  tint2RcText: string;
  onApplyRawTint2Rc: (raw: string) => void;
  savedProfiles: { name: string; rc: string; updatedAt: string }[];
  onSaveProfile: (name: string) => void;
  onLoadProfile: (rc: string) => void;
  onDeleteProfile: (name: string) => void;
  onDownloadFile: (filename: string, content: string, mime?: string) => void;
}

const ITEM_LABELS: Record<PanelItemCode, string> = {
  L: 'Launcher',
  T: 'Taskbar',
  S: 'System Tray',
  B: 'Battery',
  C: 'Clock',
  E: 'Executor',
};

export const PanelInspector: React.FC<PanelInspectorProps> = ({
  activeTab,
  onTabChange,
  config,
  onChangeConfig,
  onApplyPreset,
  launcherApps,
  onUpdateLauncherApps,
  trayIcons,
  onUpdateTrayIcons,
  customIcons,
  onAddCustomIcon,
  onDeleteCustomIcon,
  permissions,
  onTogglePermission,
  tint2RcText,
  onApplyRawTint2Rc,
  savedProfiles,
  onSaveProfile,
  onLoadProfile,
  onDeleteProfile,
  onDownloadFile,
}) => {
  const [selectedBgId, setSelectedBgId] = useState<number>(1);
  const [rawDraft, setRawDraft] = useState<string>(tint2RcText);
  const [rawDirty, setRawDirty] = useState(false);
  const [codeSubView, setCodeSubView] = useState<'tint2rc' | 'manifest' | 'kotlin'>('tint2rc');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [profileNameInput, setProfileNameInput] = useState('');
  const [newAppLabel, setNewAppLabel] = useState('');
  const [newAppPackage, setNewAppPackage] = useState('');
  const [iconError, setIconError] = useState<string | null>(null);

  const iconInputRef = useRef<HTMLInputElement>(null);
  const rcInputRef = useRef<HTMLInputElement>(null);

  // Sync rawDraft when user hasn't edited it manually
  React.useEffect(() => {
    if (!rawDirty) {
      setRawDraft(tint2RcText);
    }
  }, [tint2RcText, rawDirty]);

  const selectedBg: Tint2Background | undefined =
    config.backgrounds.find((b) => b.id === selectedBgId) || config.backgrounds[0];

  const updateBackground = (patch: Partial<Tint2Background>) => {
    if (!selectedBg) return;
    onChangeConfig((prev) => ({
      ...prev,
      backgrounds: prev.backgrounds.map((bg) =>
        bg.id === selectedBg.id ? { ...bg, ...patch } : bg
      ),
    }));
  };

  const movePanelItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= config.panelItems.length) return;
    onChangeConfig((prev) => {
      const next = [...prev.panelItems];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...prev, panelItems: next };
    });
  };

  const togglePanelItem = (code: PanelItemCode) => {
    onChangeConfig((prev) => {
      const exists = prev.panelItems.includes(code);
      if (exists && prev.panelItems.length === 1) return prev;
      return {
        ...prev,
        panelItems: exists
          ? prev.panelItems.filter((c) => c !== code)
          : [...prev.panelItems, code],
      };
    });
  };

  const handleUploadIcon = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIconError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!permissions.storageAccess) {
      setIconError('Grant Storage access first to write to /sdcard/tint2/icons.');
      e.target.value = '';
      return;
    }
    if (file.size > 512 * 1024) {
      setIconError('Icon file must be under 512 KB.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const cleanName = file.name.replace(/\.[^/.]+$/, '');
        onAddCustomIcon({
          id: `icon-${Date.now()}`,
          name: cleanName,
          filename: file.name,
          dataUrl: reader.result,
          mimeType: file.type || 'image/png',
          sizeBytes: file.size,
          createdAt: new Date().toISOString(),
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleImportRcFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawDraft(reader.result);
        setRawDirty(false);
        onApplyRawTint2Rc(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Clipboard blocked in some embedded contexts
    }
  };

  const handleAddLauncherApp = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newAppLabel.trim();
    const pkg = newAppPackage.trim() || `org.custom.${label.toLowerCase().replace(/\s+/g, '')}`;
    if (!label) return;
    onUpdateLauncherApps((prev) => [
      ...prev,
      {
        id: `app-${Date.now()}`,
        label,
        packageName: pkg,
        desktopFile: `/sdcard/tint2/apps/${label.toLowerCase().replace(/\s+/g, '_')}.desktop`,
        iconKey: 'window',
        pinnedToPanel: true,
      },
    ]);
    setNewAppLabel('');
    setNewAppPackage('');
  };

  const manifestXml = generateAndroidManifestXml();
  const overlayServiceKt = generateTint2OverlayServiceKt(config);

  return (
    <div className="flex flex-col h-full bg-[#111622] border border-slate-800 rounded-xl overflow-hidden">
      {/* Segmented Navigation Bar */}
      <div className="flex items-center gap-1 p-1.5 bg-[#0c1018] border-b border-slate-800 overflow-x-auto">
        {(
          [
            ['panel', 'Panel & Style'],
            ['tray', 'Tray & Taskbar'],
            ['storage', 'Icons & Storage'],
            ['code', 'tint2rc & Android'],
          ] as [InspectorTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => onTabChange(id)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeTab === id
                ? 'bg-slate-800 text-slate-100 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {activeTab === 'panel' && (
          <>
            {/* Presets */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-200">
                  Preset Layouts
                </h3>
                <span className="text-[11px] font-mono text-slate-400">
                  {config.profileName}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {TINT2_PRESETS.map((preset) => (
                  <button
                    key={preset.profileName}
                    type="button"
                    onClick={() => onApplyPreset(preset)}
                    className={`px-3 py-2 rounded-lg border text-left text-xs transition-colors ${
                      config.profileName === preset.profileName
                        ? 'border-sky-500/60 bg-sky-500/10 text-sky-200'
                        : 'border-slate-800 bg-slate-900/50 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <div className="font-medium truncate">{preset.profileName}</div>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                      {preset.panelPositionV} {preset.panelOrientation} · {preset.panelItems.join('')}
                    </div>
                  </button>
                ))}
              </div>
            </section>

            <hr className="border-slate-800/80" />

            {/* Panel Items Order (panel_items) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-200">
                  Panel Modules (panel_items)
                </h3>
                <code className="text-xs font-mono text-sky-400">
                  {config.panelItems.join('')}
                </code>
              </div>

              {/* Active ordered items */}
              <div className="space-y-1.5">
                {config.panelItems.map((code, idx) => (
                  <div
                    key={`${code}-${idx}`}
                    className="flex items-center justify-between px-3 py-1.5 rounded-md border border-slate-800 bg-slate-900/60 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-semibold text-sky-400 w-4">{code}</span>
                      <span className="text-slate-200">{ITEM_LABELS[code]}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => movePanelItem(idx, -1)}
                        disabled={idx === 0}
                        title="Move earlier"
                        className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => movePanelItem(idx, 1)}
                        disabled={idx === config.panelItems.length - 1}
                        title="Move later"
                        className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePanelItem(code)}
                        disabled={config.panelItems.length <= 1}
                        title="Remove module"
                        className="p-1 rounded text-slate-400 hover:text-rose-300 hover:bg-slate-800 disabled:opacity-30"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add inactive modules */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(['L', 'T', 'S', 'B', 'C', 'E'] as PanelItemCode[])
                  .filter((c) => !config.panelItems.includes(c))
                  .map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => togglePanelItem(c)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-dashed border-slate-700 text-[11px] text-slate-300 hover:border-sky-500/60 hover:text-sky-300"
                    >
                      <Plus size={12} />
                      <span>
                        {c} ({ITEM_LABELS[c]})
                      </span>
                    </button>
                  ))}
              </div>
            </section>

            <hr className="border-slate-800/80" />

            {/* Panel Geometry & Dock Edge */}
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-200">
                Geometry &amp; Screen Edge
              </h3>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-slate-400 block">Edge Dock</span>
                  <select
                    value={`${config.panelPositionV}-${config.panelPositionH}-${config.panelOrientation}`}
                    onChange={(e) => {
                      const [v, h, o] = e.target.value.split('-') as [
                        Tint2Config['panelPositionV'],
                        Tint2Config['panelPositionH'],
                        Tint2Config['panelOrientation']
                      ];
                      onChangeConfig((prev) => ({
                        ...prev,
                        panelPositionV: v,
                        panelPositionH: h,
                        panelOrientation: o,
                      }));
                    }}
                    className="w-full rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100"
                  >
                    <option value="bottom-center-horizontal">Bottom Center (Horizontal)</option>
                    <option value="top-center-horizontal">Top Center (Horizontal)</option>
                    <option value="bottom-left-horizontal">Bottom Left (Horizontal)</option>
                    <option value="top-left-horizontal">Top Left (Horizontal)</option>
                    <option value="center-left-vertical">Left Edge (Vertical)</option>
                    <option value="center-right-vertical">Right Edge (Vertical)</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">Thickness ({config.panelHeight}px)</span>
                  <input
                    type="range"
                    min={24}
                    max={64}
                    value={config.panelHeight}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({ ...prev, panelHeight: Number(e.target.value) }))
                    }
                    className="w-full accent-sky-500 mt-2"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">
                    Length ({config.panelWidth}
                    {config.panelWidthUnit})
                  </span>
                  <input
                    type="range"
                    min={config.panelWidthUnit === '%' ? 40 : 180}
                    max={config.panelWidthUnit === '%' ? 100 : 800}
                    value={config.panelWidth}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({ ...prev, panelWidth: Number(e.target.value) }))
                    }
                    className="w-full accent-sky-500 mt-2"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">
                    Margin X / Y ({config.panelMarginX} / {config.panelMarginY})
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={32}
                      value={config.panelMarginX}
                      onChange={(e) =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          panelMarginX: Math.max(0, Number(e.target.value)),
                        }))
                      }
                      className="w-1/2 rounded border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-slate-100"
                    />
                    <input
                      type="number"
                      min={0}
                      max={32}
                      value={config.panelMarginY}
                      onChange={(e) =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          panelMarginY: Math.max(0, Number(e.target.value)),
                        }))
                      }
                      className="w-1/2 rounded border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-slate-100"
                    />
                  </div>
                </label>
              </div>

              <label className="flex items-center justify-between pt-1 text-xs text-slate-300 cursor-pointer">
                <span>Autohide panel when unfocused (hover edge to reveal)</span>
                <input
                  type="checkbox"
                  checked={config.autohide}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({ ...prev, autohide: e.target.checked }))
                  }
                  className="accent-sky-500 h-4 w-4"
                />
              </label>
            </section>

            <hr className="border-slate-800/80" />

            {/* Background Layer Editor */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-200">
                  Background Definitions
                </h3>
                <select
                  value={selectedBg?.id || 1}
                  onChange={(e) => setSelectedBgId(Number(e.target.value))}
                  className="rounded border border-slate-800 bg-slate-900 px-2 py-1 text-xs text-slate-200"
                >
                  {config.backgrounds.map((bg) => (
                    <option key={bg.id} value={bg.id}>
                      #{bg.id} · {bg.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedBg && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-slate-400 block">
                      Corner Radius ({selectedBg.rounded}px)
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={18}
                      value={selectedBg.rounded}
                      onChange={(e) => updateBackground({ rounded: Number(e.target.value) })}
                      className="w-full accent-sky-500"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400 block">
                      Border Width ({selectedBg.borderWidth}px)
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={4}
                      value={selectedBg.borderWidth}
                      onChange={(e) => updateBackground({ borderWidth: Number(e.target.value) })}
                      className="w-full accent-sky-500"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400 block">Fill Color &amp; Alpha</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={selectedBg.backgroundColor}
                        onChange={(e) => updateBackground({ backgroundColor: e.target.value })}
                        className="h-7 w-9 rounded border border-slate-700 bg-transparent cursor-pointer"
                      />
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={selectedBg.backgroundAlpha}
                        onChange={(e) =>
                          updateBackground({ backgroundAlpha: Number(e.target.value) })
                        }
                        className="flex-1 accent-sky-500"
                      />
                      <span className="font-mono text-[11px] w-7 text-right tabular-nums text-slate-300">
                        {selectedBg.backgroundAlpha}
                      </span>
                    </div>
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400 block">Border Color &amp; Alpha</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={selectedBg.borderColor}
                        onChange={(e) => updateBackground({ borderColor: e.target.value })}
                        className="h-7 w-9 rounded border border-slate-700 bg-transparent cursor-pointer"
                      />
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={selectedBg.borderAlpha}
                        onChange={(e) =>
                          updateBackground({ borderAlpha: Number(e.target.value) })
                        }
                        className="flex-1 accent-sky-500"
                      />
                      <span className="font-mono text-[11px] w-7 text-right tabular-nums text-slate-300">
                        {selectedBg.borderAlpha}
                      </span>
                    </div>
                  </label>
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'tray' && (
          <>
            {/* System Tray Settings */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-200">
                  System Tray (Notification Area)
                </h3>
                <span className="text-[11px] font-mono text-slate-400">
                  {trayIcons.filter((t) => t.visible).length}/{trayIcons.length} visible
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-slate-400 block">Sort Order (systray_sort)</span>
                  <select
                    value={config.systraySort}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        systraySort: e.target.value as Tint2Config['systraySort'],
                      }))
                    }
                    className="w-full rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100"
                  >
                    <option value="ascending">ascending (A-Z)</option>
                    <option value="descending">descending (Z-A)</option>
                    <option value="left2right">left2right (priority)</option>
                    <option value="right2left">right2left (reverse)</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">
                    Icon Size ({config.systrayIconSize}px)
                  </span>
                  <input
                    type="range"
                    min={12}
                    max={28}
                    value={config.systrayIconSize}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        systrayIconSize: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-sky-500 mt-2"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">
                    Tray Alpha ({config.systrayIconAlpha}%)
                  </span>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={config.systrayIconAlpha}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        systrayIconAlpha: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-sky-500"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">
                    Saturation ({config.systrayIconSaturation})
                  </span>
                  <input
                    type="range"
                    min={-100}
                    max={50}
                    value={config.systrayIconSaturation}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        systrayIconSaturation: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-sky-500"
                  />
                </label>
              </div>

              {/* Tray Icon List */}
              <div className="space-y-1.5 pt-2">
                {trayIcons.map((tray) => (
                  <div
                    key={tray.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-slate-800 bg-slate-900/50 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <IconResolver
                        iconKey={tray.iconKey}
                        customIconId={tray.customIconId}
                        customIcons={customIcons}
                        size={16}
                        className={tray.active ? 'text-sky-300' : 'text-slate-500'}
                        alt={tray.label}
                      />
                      <div className="min-w-0">
                        <div className="font-medium text-slate-200 truncate">{tray.label}</div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">
                          {tray.statusText}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {customIcons.length > 0 && (
                        <select
                          value={tray.customIconId || ''}
                          onChange={(e) =>
                            onUpdateTrayIcons((prev) =>
                              prev.map((item) =>
                                item.id === tray.id
                                  ? { ...item, customIconId: e.target.value || undefined }
                                  : item
                              )
                            )
                          }
                          title="Assign custom icon"
                          className="max-w-[96px] rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-300"
                        >
                          <option value="">Default</option>
                          {customIcons.map((ci) => (
                            <option key={ci.id} value={ci.id}>
                              {ci.name}
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateTrayIcons((prev) =>
                            prev.map((item) =>
                              item.id === tray.id ? { ...item, visible: !item.visible } : item
                            )
                          )
                        }
                        title={tray.visible ? 'Hide from tray' : 'Show in tray'}
                        className={`p-1.5 rounded border text-xs transition-colors ${
                          tray.visible
                            ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                            : 'border-slate-800 bg-slate-900 text-slate-500'
                        }`}
                      >
                        {tray.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <hr className="border-slate-800/80" />

            {/* Taskbar Settings */}
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-200">
                Taskbar &amp; Clock Behavior
              </h3>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-slate-400 block">taskbar_mode</span>
                  <select
                    value={config.taskbarMode}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        taskbarMode: e.target.value as Tint2Config['taskbarMode'],
                      }))
                    }
                    className="w-full rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100"
                  >
                    <option value="single_desktop">single_desktop</option>
                    <option value="multi_desktop">multi_desktop</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">
                    Task Max Width ({config.taskMaximumWidth}px)
                  </span>
                  <input
                    type="range"
                    min={40}
                    max={240}
                    value={config.taskMaximumWidth}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        taskMaximumWidth: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-sky-500 mt-2"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">time1_format</span>
                  <input
                    type="text"
                    value={config.clockTime1Format}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({ ...prev, clockTime1Format: e.target.value }))
                    }
                    className="w-full rounded border border-slate-800 bg-slate-900 px-2.5 py-1 font-mono text-slate-100"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">time2_format</span>
                  <input
                    type="text"
                    value={config.clockTime2Format}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({ ...prev, clockTime2Format: e.target.value }))
                    }
                    placeholder="Optional (e.g. %d %b)"
                    className="w-full rounded border border-slate-800 bg-slate-900 px-2.5 py-1 font-mono text-slate-100"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-slate-300">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.taskShowIcon}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({ ...prev, taskShowIcon: e.target.checked }))
                    }
                    className="accent-sky-500"
                  />
                  <span>Show task icons</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.taskShowText}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({ ...prev, taskShowText: e.target.checked }))
                    }
                    className="accent-sky-500"
                  />
                  <span>Show task labels</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.taskbarName}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({ ...prev, taskbarName: e.target.checked }))
                    }
                    className="accent-sky-500"
                  />
                  <span>Show desktop badge</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.batteryCharging}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({ ...prev, batteryCharging: e.target.checked }))
                    }
                    className="accent-sky-500"
                  />
                  <span>Battery charging</span>
                </label>
              </div>
            </section>
          </>
        )}

        {activeTab === 'storage' && (
          <>
            {/* Storage Permission Gate Notice */}
            {!permissions.storageAccess && (
              <div className="flex items-center justify-between gap-3 p-3 rounded-lg border border-amber-500/40 bg-amber-950/40 text-xs text-amber-200">
                <span>
                  Storage access is disabled. Enable it to store custom icons and{' '}
                  <code>tint2rc</code> profiles in <code>/sdcard/tint2/</code>.
                </span>
                <button
                  type="button"
                  onClick={() => onTogglePermission('storageAccess')}
                  className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 font-medium shrink-0"
                >
                  Allow Storage
                </button>
              </div>
            )}

            {/* Custom Icons Uploader */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-semibold text-slate-200">
                    Custom Icons (/sdcard/tint2/icons)
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Upload PNG, SVG, or WebP icons for launcher pins or system tray items.
                  </p>
                </div>
                <input
                  ref={iconInputRef}
                  type="file"
                  accept="image/png,image/svg+xml,image/webp,image/jpeg"
                  onChange={handleUploadIcon}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => iconInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium shrink-0 transition-colors"
                >
                  <ImagePlus size={14} />
                  <span>Upload Icon</span>
                </button>
              </div>

              {iconError && <p className="text-xs text-rose-400">{iconError}</p>}

              {customIcons.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-800 p-4 text-center text-xs text-slate-400">
                  No custom icons uploaded yet. Upload a PNG or SVG to replace any built-in
                  launcher or tray icon.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {customIcons.map((icon) => (
                    <div
                      key={icon.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-slate-800 bg-slate-900/50 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={icon.dataUrl}
                          alt={icon.name}
                          referrerPolicy="no-referrer"
                          className="w-5 h-5 object-contain shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-medium text-slate-200 truncate">{icon.name}</div>
                          <div className="text-[10px] font-mono text-slate-400">
                            {Math.round(icon.sizeBytes / 1024) || 1} KB
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomIcon(icon.id)}
                        title="Delete custom icon"
                        className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <hr className="border-slate-800/80" />

            {/* Launcher Apps & Icon Assignment */}
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-200">
                Launcher Apps &amp; Panel Pins
              </h3>

              <div className="space-y-1.5">
                {launcherApps.map((app) => (
                  <div
                    key={app.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-slate-800 bg-slate-900/50 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <IconResolver
                        iconKey={app.iconKey}
                        customIconId={app.customIconId}
                        customIcons={customIcons}
                        size={16}
                        alt={app.label}
                      />
                      <div className="min-w-0">
                        <div className="font-medium text-slate-200 truncate">{app.label}</div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">
                          {app.packageName}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <select
                        value={app.customIconId ? `custom:${app.customIconId}` : app.iconKey}
                        onChange={(e) => {
                          const val = e.target.value;
                          onUpdateLauncherApps((prev) =>
                            prev.map((a) =>
                              a.id === app.id
                                ? val.startsWith('custom:')
                                  ? { ...a, customIconId: val.replace('custom:', '') }
                                  : { ...a, iconKey: val, customIconId: undefined }
                                : a
                            )
                          );
                        }}
                        className="max-w-[100px] rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-200"
                      >
                        {BUILTIN_ICON_KEYS.map((k) => (
                          <option key={k} value={k}>
                            {k}
                          </option>
                        ))}
                        {customIcons.map((ci) => (
                          <option key={ci.id} value={`custom:${ci.id}`}>
                            ★ {ci.name}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateLauncherApps((prev) =>
                            prev.map((a) =>
                              a.id === app.id ? { ...a, pinnedToPanel: !a.pinnedToPanel } : a
                            )
                          )
                        }
                        title={app.pinnedToPanel ? 'Unpin from L module' : 'Pin to L module'}
                        className={`p-1.5 rounded border transition-colors ${
                          app.pinnedToPanel
                            ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                            : 'border-slate-800 bg-slate-900 text-slate-500'
                        }`}
                      >
                        <Pin size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddLauncherApp} className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={newAppLabel}
                  onChange={(e) => setNewAppLabel(e.target.value)}
                  placeholder="App name (e.g. Kitty)"
                  className="flex-1 rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500"
                />
                <input
                  type="text"
                  value={newAppPackage}
                  onChange={(e) => setNewAppPackage(e.target.value)}
                  placeholder="Package (optional)"
                  className="w-36 rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-100 placeholder-slate-500"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 shrink-0"
                >
                  Add
                </button>
              </form>
            </section>

            <hr className="border-slate-800/80" />

            {/* Config File Storage (/sdcard/tint2/tint2rc) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-200">
                  Saved tint2rc Profiles
                </h3>
                <div className="flex items-center gap-2">
                  <input
                    ref={rcInputRef}
                    type="file"
                    accept=".tint2rc,.rc,.conf,.txt"
                    onChange={handleImportRcFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => rcInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] text-slate-200"
                  >
                    <Upload size={12} />
                    <span>Import File</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={profileNameInput}
                  onChange={(e) => setProfileNameInput(e.target.value)}
                  placeholder="Profile filename (e.g. work-dock.tint2rc)"
                  className="flex-1 rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-100 placeholder-slate-500"
                />
                <button
                  type="button"
                  disabled={!permissions.storageAccess || !profileNameInput.trim()}
                  onClick={() => {
                    onSaveProfile(profileNameInput.trim());
                    setProfileNameInput('');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-xs font-medium text-white shrink-0"
                >
                  <Save size={13} />
                  <span>Save</span>
                </button>
              </div>

              {savedProfiles.length > 0 && (
                <div className="space-y-1.5">
                  {savedProfiles.map((prof) => (
                    <div
                      key={prof.name}
                      className="flex items-center justify-between px-3 py-2 rounded border border-slate-800 bg-slate-900/50 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => onLoadProfile(prof.rc)}
                        className="text-left font-mono text-sky-300 hover:underline truncate"
                      >
                        {prof.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProfile(prof.name)}
                        className="p-1 text-slate-400 hover:text-rose-400"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'code' && (
          <div className="flex flex-col h-full space-y-3">
            {/* Sub-switch between tint2rc, AndroidManifest.xml, Tint2OverlayService.kt */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="inline-flex items-center gap-1 p-1 rounded-md bg-slate-900 border border-slate-800">
                {(
                  [
                    ['tint2rc', 'tint2rc'],
                    ['manifest', 'AndroidManifest.xml'],
                    ['kotlin', 'Tint2OverlayService.kt'],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setCodeSubView(k)}
                    className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
                      codeSubView === k
                        ? 'bg-slate-800 text-sky-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      codeSubView,
                      codeSubView === 'tint2rc'
                        ? rawDraft
                        : codeSubView === 'manifest'
                        ? manifestXml
                        : overlayServiceKt
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs text-slate-200"
                >
                  {copiedKey === codeSubView ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedKey === codeSubView ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (codeSubView === 'tint2rc') {
                      onDownloadFile('tint2rc', rawDraft);
                    } else if (codeSubView === 'manifest') {
                      onDownloadFile('AndroidManifest.xml', manifestXml, 'application/xml');
                    } else {
                      onDownloadFile('Tint2OverlayService.kt', overlayServiceKt);
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-xs font-medium text-white"
                >
                  <Download size={13} />
                  <span>Download</span>
                </button>
              </div>
            </div>

            {codeSubView === 'tint2rc' ? (
              <>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Edit raw tint2rc directives and apply live to the launcher panel.</span>
                  {rawDirty && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRawDraft(tint2RcText);
                          setRawDirty(false);
                        }}
                        className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-200"
                      >
                        <RotateCcw size={12} />
                        <span>Revert</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onApplyRawTint2Rc(rawDraft);
                          setRawDirty(false);
                        }}
                        className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
                      >
                        Apply tint2rc
                      </button>
                    </div>
                  )}
                </div>
                <textarea
                  value={rawDraft}
                  onChange={(e) => {
                    setRawDraft(e.target.value);
                    setRawDirty(true);
                  }}
                  spellCheck={false}
                  className="w-full h-[460px] rounded-lg border border-slate-800 bg-[#090d14] p-3.5 text-xs font-mono text-slate-200 leading-relaxed focus:outline-none focus:border-sky-500/60 resize-none"
                />
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 px-3 py-2 rounded-md border border-slate-800 bg-slate-900/60 text-xs text-slate-300">
                  <ShieldCheck size={15} className="text-emerald-400 shrink-0" />
                  <span>
                    {codeSubView === 'manifest'
                      ? 'Declares Draw over apps, the taskbar (Usage access) and tray (Notification access) hooks, plus the HOME launcher intent.'
                      : 'Kotlin WindowManager TYPE_APPLICATION_OVERLAY service synced with your current panel geometry.'}
                  </span>
                </div>
                <pre className="w-full h-[440px] overflow-auto rounded-lg border border-slate-800 bg-[#090d14] p-3.5 text-xs font-mono text-slate-200 leading-relaxed">
                  {codeSubView === 'manifest' ? manifestXml : overlayServiceKt}
                </pre>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
