const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** Mengubah notasi Tiptap (`Mod-Shift-S`) menjadi label yang dikenal user (`Ctrl+Shift+S`, atau `Cmd+Shift+S` di macOS). */
export const formatShortcut = (keys: string): string => keys
  .split('-')
  .map((key) => {
    if (key === 'Mod') return isMac ? 'Cmd' : 'Ctrl';
    if (key === 'Alt' && isMac) return 'Option';
    return key;
  })
  .join('+');
