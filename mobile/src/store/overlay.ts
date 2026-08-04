import { create } from 'zustand';
import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

type IconName = ComponentProps<typeof Ionicons>['name'];
type IconTone = 'brand' | 'success' | 'warn' | 'danger' | 'neutral';

export type DialogRequest = {
  id: string;
  title: string;
  message?: string;
  icon?: IconName;
  iconTone?: IconTone;
  primaryLabel?: string;
  secondaryLabel?: string;
  primaryDanger?: boolean;
  resolve: (confirmed: boolean) => void;
  /** Prevents double-resolve from backdrop + button on the same tap */
  settled?: boolean;
};

export type ToastRequest = {
  id: string;
  message: string;
  tone?: 'success' | 'danger' | 'neutral';
};

type OverlayState = {
  dialog: DialogRequest | null;
  toast: ToastRequest | null;
  /** Blocks a new dialog from the same finger-up that closed the last one */
  dialogCooldownUntil: number;
  confirm: (opts: {
    title: string;
    message?: string;
    icon?: IconName;
    iconTone?: IconTone;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
  }) => Promise<boolean>;
  alert: (opts: {
    title: string;
    message?: string;
    icon?: IconName;
    iconTone?: IconTone;
    okLabel?: string;
  }) => Promise<void>;
  toastShow: (message: string, tone?: ToastRequest['tone']) => void;
  closeDialog: (confirmed: boolean) => void;
  clearToast: () => void;
};

let seq = 0;
const nextId = () => `ov-${Date.now()}-${++seq}`;
const COOLDOWN_MS = 350;

export const useOverlayStore = create<OverlayState>((set, get) => ({
  dialog: null,
  toast: null,
  dialogCooldownUntil: 0,

  confirm: ({ title, message, icon, iconTone, confirmLabel, cancelLabel, danger }) => {
    if (get().dialog || Date.now() < get().dialogCooldownUntil) {
      return Promise.resolve(false);
    }
    return new Promise<boolean>((resolve) => {
      set({
        dialog: {
          id: nextId(),
          title,
          message,
          icon: icon ?? (danger ? 'warning-outline' : 'help-circle-outline'),
          iconTone: iconTone ?? (danger ? 'danger' : 'brand'),
          primaryLabel: confirmLabel ?? 'Confirm',
          secondaryLabel: cancelLabel ?? 'Cancel',
          primaryDanger: danger,
          settled: false,
          resolve,
        },
      });
    });
  },

  alert: ({ title, message, icon, iconTone, okLabel }) => {
    if (get().dialog || Date.now() < get().dialogCooldownUntil) {
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      set({
        dialog: {
          id: nextId(),
          title,
          message,
          icon: icon ?? 'information-circle-outline',
          iconTone: iconTone ?? 'brand',
          primaryLabel: okLabel ?? 'OK',
          settled: false,
          resolve: () => resolve(),
        },
      });
    });
  },

  toastShow: (message, tone = 'neutral') => {
    const id = nextId();
    set({ toast: { id, message, tone } });
    setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null });
    }, 2800);
  },

  closeDialog: (confirmed) => {
    const current = get().dialog;
    if (!current || current.settled) return;

    set({
      dialog: null,
      dialogCooldownUntil: Date.now() + COOLDOWN_MS,
    });

    // Defer so the closing touch doesn't hit controls under the modal
    setTimeout(() => {
      current.resolve(confirmed);
    }, 50);
  },

  clearToast: () => set({ toast: null }),
}));

/** Imperative helpers — use instead of Alert.alert */
export const appDialog = {
  confirm: (opts: Parameters<OverlayState['confirm']>[0]) => useOverlayStore.getState().confirm(opts),
  alert: (opts: Parameters<OverlayState['alert']>[0]) => useOverlayStore.getState().alert(opts),
  toast: (message: string, tone?: ToastRequest['tone']) =>
    useOverlayStore.getState().toastShow(message, tone),
};
