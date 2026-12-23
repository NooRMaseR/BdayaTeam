'use client';

import InsertDriveFileOutlinedIcon from '@mui/icons-material/InsertDriveFileOutlined';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CircularProgress from '@mui/material/CircularProgress';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Dialog from '@mui/material/Dialog';
import Button from '@mui/material/Button';

import {
  addMaterialAction,
  deleteMaterialAction,
  editMaterialAction,
  type TrackMaterialItem,
} from '../[locale]/technical/[track]/material/actions';
import { useFormatter, useTranslations } from 'next-intl';
import LocaledTextField from './localed_textField';
import { useRouter } from '@/i18n/navigation';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

type MaterialsClientProps = {
  trackName: string;
  displayName: string;
  materials: TrackMaterialItem[];
  canManage?: boolean;
};

function getFileExtension(path: string) {
  const clean = path.split('?')[0];
  const parts = clean.split('.');
  return parts.length > 1 ? parts.pop()!.toUpperCase() : null;
}

function renderFileIcon(path: string) {
  const ext = getFileExtension(path);
  if (ext === 'PDF') return <PictureAsPdfOutlinedIcon fontSize="small" />;
  if (ext && ['DOC', 'DOCX', 'TXT', 'MD', 'PPT', 'PPTX'].includes(ext)) {
    return <DescriptionOutlinedIcon fontSize="small" />;
  }
  return <InsertDriveFileOutlinedIcon fontSize="small" />;
}

export default function MaterialsClient({
  trackName,
  displayName,
  materials,
  canManage = false,
}: MaterialsClientProps) {
  const tr = useTranslations('materialsPage');
  const format = useFormatter();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<TrackMaterialItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TrackMaterialItem | null>(null);

  const [fileName, setFileName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const openCreateDialog = () => {
    setEditingItem(null);
    setFileName('');
    setSelectedFile(null);
    setDialogOpen(true);
  };

  const openEditDialog = (item: TrackMaterialItem) => {
    setEditingItem(item);
    setFileName(item.file_name ?? '');
    setSelectedFile(null);
    setDialogOpen(true);
  };

  const closeFormDialog = () => {
    if (submitting) return;
    setDialogOpen(false);
    setEditingItem(null);
    setSelectedFile(null);
    setFileName('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem && !selectedFile) {
      toast.warning(tr('selectFileWarning'));
      return;
    }

    setSubmitting(true);
    const task = async () => {
      const res = editingItem
        ? await editMaterialAction(trackName, editingItem.id, {
          ...(selectedFile ? { file: selectedFile as unknown as string } : {}),
          ...(fileName.trim() ? { file_name: fileName.trim() } : {}),
        })
        : await addMaterialAction(trackName, {
          file: selectedFile! as unknown as string,
          ...(fileName.trim() ? { file_name: fileName.trim() } : {}),
        });

      if (!res.success) {
        throw new Error(
          typeof res.error === 'string' ? res.error : tr('operationFailed')
        );
      }

      closeFormDialog();
      router.refresh();
    };

    toast.promise(task(), {
      loading: editingItem ? tr('updating') : tr('uploading'),
      success: editingItem ? tr('updated') : tr('uploaded'),
      error: (err) => err?.message || tr('operationFailed'),
      finally: () => setSubmitting(false),
    });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    setSubmitting(true);
    const task = async () => {
      const res = await deleteMaterialAction(trackName, deleteTarget.id);
      if (!res.success) {
        throw new Error(
          typeof res.error === 'string' ? res.error : tr('deleteFailed')
        );
      }
      setDeleteTarget(null);
      router.refresh();
    };

    toast.promise(task(), {
      loading: tr('deleting'),
      success: tr('deleted'),
      error: (err) => err?.message || tr('deleteFailed'),
      finally: () => setSubmitting(false),
    });
  };

  return (
    <div className="relative min-h-[calc(100svh-4rem)] w-full overflow-x-clip px-4 py-8 sm:py-10">
      {/* Ambient top glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-95 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(56,189,248,0.12),transparent_70%)] dark:bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(144,202,249,0.08),transparent_70%)]"
      />

      {/* Faded dot texture */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(15,23,42,0.07)_1px,transparent_1px)] dark:bg-[radial-gradient(rgba(255,255,255,0.045)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
      />

      <div className="relative mx-auto flex max-w-5xl flex-col gap-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-1">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-sky-500/20 bg-sky-500/10 px-2 font-mono text-sm font-bold uppercase text-sky-700 dark:text-sky-300">
              {displayName.slice(0, 2)}
            </span>
            <div className="min-w-0">
              <h1
                dir="auto"
                className="truncate text-2xl sm:text-3xl font-extrabold tracking-tight capitalize text-slate-900 dark:text-white"
              >
                {tr('title', { track: displayName })}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {tr('filesCount', { count: materials.length })}
              </p>
            </div>
          </div>

          {canManage && (
            <Button
              variant="contained"
              startIcon={<AddRoundedIcon />}
              onClick={openCreateDialog}
              sx={{
                borderRadius: 2.5,
                fontWeight: 700,
                textTransform: 'none',
                boxShadow: 'none',
                '&:hover': { boxShadow: 'none' },
              }}
            >
              {tr('addMaterial')}
            </Button>
          )}
        </div>

        {/* Empty State */}
        {materials.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white/70 dark:bg-[#12151c]/70 px-6 py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-white/5 text-slate-400">
              <FolderOpenOutlinedIcon />
            </span>
            <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
              {tr('emptyTitle')}
            </p>
            {canManage && (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {tr('emptyHint')}
              </p>
            )}
          </div>
        ) : (
          /* Materials Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {materials.map((item) => {
              const ext = getFileExtension(item.file) ?? tr('fileBadge');
              const label =
                item.file_name ||
                item.file.split('/').pop() ||
                tr('fallbackName', { id: item.id });

              const updatedDateObj = item.updated_at ? new Date(item.updated_at) : null;
              const isValidDate = updatedDateObj && !Number.isNaN(updatedDateObj.getTime());
              const shortDate = isValidDate
                ? format.dateTime(updatedDateObj, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })
                : null;
              const fullDate = isValidDate
                ? format.dateTime(updatedDateObj, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })
                : null;

              return (
                <div
                  key={item.id}
                  className="group flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#12151c] p-5 shadow-[0_6px_20px_rgba(15,23,42,0.05)] dark:shadow-[0_6px_20px_rgba(0,0,0,0.35)] transition-colors hover:border-sky-400/50 dark:hover:border-sky-500/40"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                      {renderFileIcon(item.file)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        dir="auto"
                        className="truncate text-sm font-bold text-slate-900 dark:text-white"
                        title={label}
                      >
                        {label}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <span className="inline-block rounded-md bg-slate-100 dark:bg-white/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          {ext}
                        </span>
                        {shortDate && (
                          <Tooltip title={tr('updatedAt', { date: fullDate ?? shortDate })}>
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                              <ScheduleOutlinedIcon sx={{ fontSize: 13 }} />
                              {tr('updatedAt', { date: shortDate })}
                            </span>
                          </Tooltip>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-200/70 dark:border-white/10 pt-3">
                    <a
                      href={`${process.env.NEXT_PUBLIC_API_URL}/api/technical/protected_media/materials/${item.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                    >
                      <VisibilityOutlinedIcon fontSize="small" />
                      {tr('view')}
                    </a>

                    {canManage && (
                      <div className="flex items-center gap-1">
                        <Tooltip title={tr('edit')}>
                          <IconButton size="small" onClick={() => openEditDialog(item)}>
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={tr('delete')}>
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => setDeleteTarget(item)}
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onClose={closeFormDialog} fullWidth maxWidth="xs">
        <form onSubmit={handleSave}>
          <DialogTitle>
            {editingItem ? tr('editMaterial') : tr('addMaterial')}
          </DialogTitle>
          <DialogContent className="flex flex-col gap-4 pt-2!">
            <LocaledTextField
              label={tr('fileNameLabel')}
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              fullWidth
              variant="outlined"
            />

            <input
              ref={fileInputRef}
              type="file"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                setSelectedFile(f);
                if (f && !fileName.trim()) {
                  setFileName(f.name.replace(/\.[^/.]+$/, ''));
                }
              }}
            />

            <Button
              variant="outlined"
              startIcon={<UploadFileIcon />}
              onClick={() => fileInputRef.current?.click()}
              sx={{
                py: 1.5,
                borderRadius: 2,
                textTransform: 'none',
                borderStyle: 'dashed',
              }}
            >
              {selectedFile
                ? selectedFile.name
                : editingItem
                  ? tr('replaceFile')
                  : tr('chooseFile')}
            </Button>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={closeFormDialog} disabled={submitting} sx={{ textTransform: 'none' }}>
              {tr('cancel')}
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={submitting}
              startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
              sx={{ textTransform: 'none', fontWeight: 700, boxShadow: 'none' }}
            >
              {editingItem ? tr('saveChanges') : tr('upload')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!deleteTarget}
        onClose={() => !submitting && setDeleteTarget(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>{tr('deleteTitle')}</DialogTitle>
        <DialogContent>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {tr.rich('deleteConfirm', {
              name: deleteTarget?.file_name || tr('thisMaterial'),
              strong: (chunks) => <strong>{chunks}</strong>,
            })}
          </p>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setDeleteTarget(null)}
            disabled={submitting}
            sx={{ textTransform: 'none' }}
          >
            {tr('cancel')}
          </Button>
          <Button
            color="error"
            variant="contained"
            disabled={submitting}
            onClick={handleDelete}
            startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
            sx={{ textTransform: 'none', fontWeight: 700, boxShadow: 'none' }}
          >
            {tr('delete')}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}