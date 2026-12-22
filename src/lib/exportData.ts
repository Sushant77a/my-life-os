import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { LifeOsDataset, LifeOsExportPayload } from '@/types/lifeOs';

export async function exportLifeOsBackup(
  dataset: LifeOsDataset,
  ownerUid: string
): Promise<{ ok: boolean; message: string }> {
  const timestamp = new Date().toISOString();
  const dateStamp = timestamp.slice(0, 10);
  const filename = `my-life-os-backup-${dateStamp}.json`;

  const payload: LifeOsExportPayload = {
    schemaVersion: 1,
    app: 'My Life OS',
    exportedAt: timestamp,
    ownerUid: ownerUid || 'local-demo-vault',
    data: dataset,
  };

  const json = JSON.stringify(payload, null, 2);

  if (Platform.OS === 'web') {
    try {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      return { ok: true, message: `Downloaded ${filename}` };
    } catch {
      return { ok: false, message: 'Could not download JSON backup on web.' };
    }
  }

  try {
    const file = new File(Paths.cache, filename);
    file.create({ overwrite: true });
    await file.write(json);

    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
      return {
        ok: true,
        message: `Backup saved locally at ${file.uri}`,
      };
    }

    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Export My Life OS Backup (JSON)',
      UTI: 'public.json',
    });

    return { ok: true, message: `Exported ${filename}` };
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Unknown error';
    return { ok: false, message: `Export failed: ${detail}` };
  }
}
