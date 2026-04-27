import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage, logError } from '@/lib/errors';
import { haptic } from '@/lib/haptics';
import {
  extractReceiptData,
  pickReceiptImage,
  type PickerSource,
  type ReceiptData,
} from '@/lib/receiptOcr';
import { useState } from 'react';

type ScanResult = {
  data: ReceiptData;
  imageUri: string;
};

export function useReceiptScanner() {
  const toast = useToast();
  const [scanning, setScanning] = useState(false);

  const scan = async (source: PickerSource): Promise<ScanResult | null> => {
    if (scanning) return null;
    setScanning(true);
    try {
      const uri = await pickReceiptImage(source);
      if (!uri) {
        return null; // utilisateur a annulé
      }

      const data = await extractReceiptData(uri);

      const hasAnything = data.amount !== null || data.date !== null || data.merchant !== null;
      if (!hasAnything) {
        haptic.warning();
        toast.warning("Impossible de lire le ticket. Réessaie avec une photo plus nette.");
        return null;
      }

      haptic.success();
      const parts: string[] = [];
      if (data.amount !== null) parts.push(`${data.amount.toFixed(2)}€`);
      if (data.merchant) parts.push(data.merchant);
      toast.success(parts.length > 0 ? `Ticket scanné : ${parts.join(' · ')}` : 'Ticket scanné');

      return { data, imageUri: uri };
    } catch (err: unknown) {
      haptic.error();
      const message = getErrorMessage(err);
      toast.error(message);
      logError(err instanceof Error ? err : new Error(message), 'useReceiptScanner');
      return null;
    } finally {
      setScanning(false);
    }
  };

  return { scan, scanning };
}
