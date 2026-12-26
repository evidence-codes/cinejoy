import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Paths } from 'expo-file-system';

const read = () => ({ free: Paths.availableDiskSpace, total: Paths.totalDiskSpace });

/** Device storage, read again each time the screen gains focus. */
export function useStorageSpace() {
  const [space, setSpace] = useState(read);
  useFocusEffect(useCallback(() => setSpace(read()), []));
  return space;
}
