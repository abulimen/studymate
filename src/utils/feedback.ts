import { Alert } from 'react-native';

export function confirmAction(opts: {
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
}) {
  Alert.alert(opts.title, opts.message, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: opts.confirmLabel ?? 'Confirm',
      style: opts.destructive ? 'destructive' : 'default',
      onPress: () => {
        Promise.resolve(opts.onConfirm()).catch((e) => showError(e));
      },
    },
  ]);
}

export function showError(e: unknown, title = 'Something went wrong') {
  Alert.alert(title, e instanceof Error ? e.message : String(e));
}

export function showInfo(title: string, message?: string) {
  Alert.alert(title, message);
}
