import { ActionSheetIOS } from 'react-native';

/** Shows a native action sheet and reports the option picked, if any. */
export function choose<T>(title: string, options: readonly { label: string; value: T }[], onPick: (value: T) => void) {
  ActionSheetIOS.showActionSheetWithOptions(
    {
      title,
      options: [...options.map((o) => o.label), 'Cancel'],
      cancelButtonIndex: options.length,
      userInterfaceStyle: 'dark',
    },
    (index) => {
      const picked = options[index];
      if (picked) onPick(picked.value);
    },
  );
}
