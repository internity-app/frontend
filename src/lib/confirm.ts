export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'default' | 'destructive' | 'navy' | 'outline' | 'ghost' | 'secondary' | 'link';
}

export const confirmDialog = (options: ConfirmOptions): Promise<boolean> => {
  return new Promise((resolve) => {
    const event = new CustomEvent('app:confirm', {
      detail: {
        ...options,
        resolve
      }
    });
    window.dispatchEvent(event);
  });
};

/** Menampilkan dialog konfirmasi lalu menjalankan aksi hanya bila pengguna menyetujui. */
export const confirmThen = async (options: ConfirmOptions, onConfirm: () => void): Promise<void> => {
  if (await confirmDialog(options)) onConfirm();
};
