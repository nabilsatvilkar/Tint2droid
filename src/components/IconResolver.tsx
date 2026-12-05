import React from 'react';
import {
  AppWindow,
  BellOff,
  Bluetooth,
  Cpu,
  FileText,
  Folder,
  Globe,
  HardDrive,
  Layers,
  Music,
  RefreshCw,
  Settings,
  Shield,
  Terminal,
  Volume2,
  Wifi,
} from 'lucide-react';
import { CustomIconAsset } from '../types/tint2';

interface IconResolverProps {
  iconKey: string;
  customIconId?: string;
  customIcons: CustomIconAsset[];
  size?: number;
  className?: string;
  filterStyle?: React.CSSProperties;
  alt?: string;
}

export const BUILTIN_ICON_KEYS = [
  'terminal',
  'folder',
  'globe',
  'filetext',
  'music',
  'settings',
  'wifi',
  'bluetooth',
  'volume',
  'shield',
  'belloff',
  'refresh',
  'cpu',
  'layers',
  'harddrive',
  'window',
] as const;

export const IconResolver: React.FC<IconResolverProps> = ({
  iconKey,
  customIconId,
  customIcons,
  size = 18,
  className = '',
  filterStyle,
  alt = 'icon',
}) => {
  const custom = customIconId
    ? customIcons.find((c) => c.id === customIconId)
    : undefined;

  if (custom) {
    return (
      <img
        src={custom.dataUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          objectFit: 'contain',
          ...filterStyle,
        }}
        className={`shrink-0 select-none ${className}`}
      />
    );
  }

  const props = {
    size,
    className: `shrink-0 ${className}`,
    style: filterStyle,
    strokeWidth: 1.85,
  };

  switch (iconKey) {
    case 'terminal':
      return <Terminal {...props} />;
    case 'folder':
      return <Folder {...props} />;
    case 'globe':
      return <Globe {...props} />;
    case 'filetext':
      return <FileText {...props} />;
    case 'music':
      return <Music {...props} />;
    case 'settings':
      return <Settings {...props} />;
    case 'wifi':
      return <Wifi {...props} />;
    case 'bluetooth':
      return <Bluetooth {...props} />;
    case 'volume':
      return <Volume2 {...props} />;
    case 'shield':
      return <Shield {...props} />;
    case 'belloff':
      return <BellOff {...props} />;
    case 'refresh':
      return <RefreshCw {...props} />;
    case 'cpu':
      return <Cpu {...props} />;
    case 'layers':
      return <Layers {...props} />;
    case 'harddrive':
      return <HardDrive {...props} />;
    default:
      return <AppWindow {...props} />;
  }
};
