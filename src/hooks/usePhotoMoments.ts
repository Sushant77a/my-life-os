import { useCallback, useEffect, useState } from 'react';
import { createId, getTodayDateString } from '@/lib/analytics';
import {
  clearDriveToken,
  downloadDriveFile,
  isGoogleDriveConfigured,
  loadDriveToken,
  trashDriveFile,
  updateDriveDescription,
  uploadPhotoToDrive,
  type DriveToken,
} from '@/lib/googleDrive';
import {
  compressAndStorePhoto,
  deleteLocalPhoto,
  localPhotoExists,
  pickPhoto,
  readPhotoBase64,
  writeRestoredPhoto,
  type PhotoSource,
} from '@/lib/photoStorage';
import { useLifeOs } from '@/store/LifeOsContext';
import type { PhotoMoment } from '@/types/lifeOs';

export function usePhotoMoments() {
  const {
    dataset,
    currentMonthKey,
    upsertPhotoMoment,
    patchPhotoMoment,
    removePhotoMoment,
  } = useLifeOs();

  const [driveToken, setDriveToken] = useState<DriveToken | null>(null);
  const [driveLoading, setDriveLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const refreshDriveStatus = useCallback(async () => {
    setDriveLoading(true);
    try {
      const token = await loadDriveToken();
      setDriveToken(token);
    } finally {
      setDriveLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshDriveStatus();
  }, [refreshDriveStatus]);

  const driveConfigured = isGoogleDriveConfigured();
  const driveConnected = Boolean(driveToken);

  const disconnectDrive = useCallback(async () => {
    await clearDriveToken();
    setDriveToken(null);
  }, []);

  const uploadMomentToDrive = useCallback(
    async (moment: PhotoMoment): Promise<PhotoMoment> => {
      if (!moment.localUri || !localPhotoExists(moment.localUri)) {
        return moment;
      }

      await patchPhotoMoment(moment.id, {
        syncStatus: 'uploading',
        syncError: undefined,
      });

      try {
        const base64Jpeg = await readPhotoBase64(moment.localUri);
        const fileName = `${moment.date}_${moment.id}.jpg`;
        const uploaded = await uploadPhotoToDrive({
          base64Jpeg,
          fileName,
          monthKey: moment.monthKey,
          description: moment.caption,
          appProperties: {
            lifeOsId: moment.id,
            monthKey: moment.monthKey,
            ...(moment.areaId ? { areaId: moment.areaId } : {}),
          },
        });

        const updated = await patchPhotoMoment(moment.id, {
          driveFileId: uploaded.fileId,
          driveWebViewLink: uploaded.webViewLink,
          syncStatus: 'synced',
          syncError: undefined,
        });
        return updated ?? moment;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Google Drive upload failed.';
        const failed = await patchPhotoMoment(moment.id, {
          syncStatus: 'error',
          syncError: message,
        });
        return failed ?? moment;
      }
    },
    [patchPhotoMoment]
  );

  const addMoment = useCallback(
    async (params: {
      source: PhotoSource;
      monthKey?: string;
      caption?: string;
      areaId?: string;
    }): Promise<{ moment: PhotoMoment | null; error?: string }> => {
      setAdding(true);
      try {
        const picked = await pickPhoto(params.source);
        if (!picked) return { moment: null };

        const targetMonth = params.monthKey ?? currentMonthKey;
        const id = createId('photo');
        const stored = await compressAndStorePhoto(picked, id, targetMonth);

        const moment: PhotoMoment = {
          id,
          monthKey: targetMonth,
          date: getTodayDateString(),
          caption: (params.caption ?? '').trim(),
          areaId: params.areaId,
          localUri: stored.localUri,
          width: stored.width,
          height: stored.height,
          syncStatus: 'local',
          createdAt: new Date().toISOString(),
        };

        await upsertPhotoMoment(moment);

        const token = await loadDriveToken();
        if (token) {
          setDriveToken(token);
          const synced = await uploadMomentToDrive(moment);
          return { moment: synced };
        }

        return { moment };
      } catch (err) {
        return {
          moment: null,
          error: err instanceof Error ? err.message : 'Could not add photo.',
        };
      } finally {
        setAdding(false);
      }
    },
    [currentMonthKey, uploadMomentToDrive, upsertPhotoMoment]
  );

  const syncMoment = useCallback(
    async (moment: PhotoMoment) => {
      setBusyId(moment.id);
      try {
        return await uploadMomentToDrive(moment);
      } finally {
        setBusyId(null);
      }
    },
    [uploadMomentToDrive]
  );

  const restoreMoment = useCallback(
    async (moment: PhotoMoment): Promise<{ ok: boolean; error?: string }> => {
      if (!moment.driveFileId) {
        return { ok: false, error: 'This photo has not been backed up to Drive yet.' };
      }
      setBusyId(moment.id);
      try {
        const bytes = await downloadDriveFile(moment.driveFileId);
        const localUri = await writeRestoredPhoto(
          moment.id,
          moment.monthKey,
          bytes
        );
        await patchPhotoMoment(moment.id, {
          localUri,
          syncStatus: 'synced',
          syncError: undefined,
        });
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Could not restore photo from Google Drive.',
        };
      } finally {
        setBusyId(null);
      }
    },
    [patchPhotoMoment]
  );

  const syncAllPending = useCallback(async (): Promise<{
    synced: number;
    failed: number;
  }> => {
    const pending = dataset.photoMoments.filter(
      (m) =>
        m.syncStatus !== 'synced' &&
        !m.driveFileId &&
        localPhotoExists(m.localUri)
    );
    let synced = 0;
    let failed = 0;
    for (const moment of pending) {
      const result = await uploadMomentToDrive(moment);
      if (result.syncStatus === 'synced') synced += 1;
      else failed += 1;
    }
    return { synced, failed };
  }, [dataset.photoMoments, uploadMomentToDrive]);

  const updateCaption = useCallback(
    async (moment: PhotoMoment, caption: string) => {
      const trimmed = caption.trim();
      await patchPhotoMoment(moment.id, { caption: trimmed });
      if (moment.driveFileId && driveToken) {
        await updateDriveDescription(moment.driveFileId, trimmed).catch(
          () => undefined
        );
      }
    },
    [driveToken, patchPhotoMoment]
  );

  const deleteMoment = useCallback(
    async (moment: PhotoMoment) => {
      setBusyId(moment.id);
      try {
        if (moment.driveFileId && driveToken) {
          await trashDriveFile(moment.driveFileId).catch(() => undefined);
        }
        deleteLocalPhoto(moment.localUri);
        await removePhotoMoment(moment.id);
      } finally {
        setBusyId(null);
      }
    },
    [driveToken, removePhotoMoment]
  );

  const unsyncedCount = dataset.photoMoments.filter(
    (m) => m.syncStatus !== 'synced' && !m.driveFileId
  ).length;

  return {
    moments: dataset.photoMoments,
    unsyncedCount,
    driveToken,
    driveLoading,
    driveConfigured,
    driveConnected,
    adding,
    busyId,
    refreshDriveStatus,
    setDriveToken,
    disconnectDrive,
    addMoment,
    syncMoment,
    syncAllPending,
    restoreMoment,
    updateCaption,
    deleteMoment,
  };
}
