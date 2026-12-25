export type NavView = 'workspace' | 'preview' | 'config' | 'source' | 'guide';

export type LayoutMode = 'split' | 'slot1' | 'slot2';

export type PackageTarget = 'all' | 'both' | 'portable' | 'electron' | 'android';

export type ThemePreference = 'light' | 'dark';

export type SlotId = 1 | 2;

export type SplitRatio = '50-50' | '60-40' | '40-60';

export interface AppConfig {
  appName: string;
  phoneLabel: string;
  slot1Label: string;
  slot2Label: string;
  packageTarget: PackageTarget;
  defaultLayout: LayoutMode;
  splitRatio: SplitRatio;
  zoomPercent: number;
  enableNotifications: boolean;
  enableSound: boolean;
  minimizeToTray: boolean;
  autoStartWindows: boolean;
  alwaysOnTop: boolean;
  memorySaver: boolean;
  hardwareAcceleration: boolean;
  browserChoice: 'edge' | 'chrome';
}

export interface MessageReaction {
  emoji: string;
  count: number;
  mine: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'in' | 'out';
  text: string;
  timestamp: string;
  originSlot?: SlotId;
  status?: 'sent' | 'delivered' | 'read';
  replyTo?: {
    id: string;
    senderName: string;
    text: string;
  };
  reactions?: MessageReaction[];
}

export interface ChatThread {
  id: string;
  name: string;
  initials: string;
  role: string;
  avatarBg: string;
  messages: ChatMessage[];
  unreadSlot1: number;
  unreadSlot2: number;
  lastTime: string;
}

export interface ToastNotification {
  id: string;
  slotId: SlotId;
  slotLabel: string;
  threadId: string;
  senderName: string;
  preview: string;
  timestamp: string;
}

export interface GeneratedFile {
  path: string;
  name: string;
  group: 'portable' | 'electron' | 'android' | 'docs';
  language: 'bat' | 'ps1' | 'js' | 'json' | 'html' | 'md' | 'kt' | 'xml' | 'kts' | 'yml' | 'properties';
  description: string;
  content: string;
}
