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
    ownerUid: ownerUid || 'local-device-vault',
    data: dataset,
  };

  const json = JSON.stringify(payload, null, 2);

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
