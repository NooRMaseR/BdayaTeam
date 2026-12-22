'use client';

import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CircularProgress from '@mui/material/CircularProgress';
import DialogContentText from '@mui/material/DialogContentText';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Tooltip from '@mui/material/Tooltip';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';

import { type AttendanceDay, deleteDayAction, saveDayAction, updateDayAction } from './actions';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { useLocale, useTranslations } from 'next-intl';
import { DatePicker } from '@mui/x-date-pickers';
import dayjs from '@/app/utils/dayjs.client';
import { toast } from 'sonner';
import React from 'react';

const dialogSlotProps = {
    backdrop: {
        sx: {
            bgcolor: 'rgba(5, 7, 12, 0.72)',
            backdropFilter: 'blur(4px)',
        },
    },
    paper: {
        elevation: 0,
        className:
            'rounded-2xl! border border-slate-200 dark:border-white/10 bg-white! dark:bg-[#12151c]! shadow-2xl!',
        sx: { backgroundImage: 'none' },
    },
};

function formatTrackLabel(raw: string) {
    let decoded = raw;
    try {
        decoded = decodeURIComponent(raw);
    } catch {
        decoded = raw;
    }
    return decoded.replace(/-/g, ' ');
}

type DayCardProps = {
    day: AttendanceDay;
    track_name: string;
    onDelete: (date: string) => void;
    onUpdate: (oldDate: string, newDate: string) => void;
};

function DayCard({ day, track_name, onDelete, onUpdate }: DayCardProps) {
    const [draftDate, setDraftDate] = React.useState<string>(day.day);
    const [isSaving, setIsSaving] = React.useState<boolean>(false);
    const [dlgOpen, setDlgOpen] = React.useState<boolean>(false);
    const tr = useTranslations('trackDayAddPage');
    const dtr = useTranslations('weekDays');
    const locale = useLocale();

    const parsed = dayjs(day.day);
    const isValidDate = parsed.isValid();
    const weekdayKey = isValidDate ? parsed.locale('en').format('dddd') : '';
    const monthShort = isValidDate ? parsed.locale(locale).format('MMM') : '—';
    const dayNum = isValidDate ? parsed.format('DD') : '—';

    const openEdit = () => {
        setDraftDate(day.day);
        setDlgOpen(true);
    };

    const closeEdit = () => {
        if (isSaving) return;
        setDlgOpen(false);
        setDraftDate(day.day);
    };

    const updateDay = () => {
        if (!draftDate || draftDate === day.day) return;
        setIsSaving(true);

        toast.promise<string | undefined>(
            async () => {
                const res = await updateDayAction(track_name, day.day, draftDate);
                if (res.success) {
                    onUpdate(day.day, draftDate);
                    setDlgOpen(false);
                    return draftDate;
                }
                return Promise.reject(draftDate);
            },
            {
                loading: tr('updating'),
                success: (date) => tr('updated', { date: date || '' }),
                error: tr('wrong'),
                finally: () => setIsSaving(false),
            }
        );
    };

    return (
        <>
            <Dialog
                open={dlgOpen}
                onClose={closeEdit}
                maxWidth="xs"
                fullWidth
                slotProps={dialogSlotProps}
            >
                <DialogTitle className="flex items-center gap-3 pb-2 pt-6 px-6">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                        <EditOutlinedIcon fontSize="small" />
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white truncate">
                        {tr('editing', { dayState: draftDate || day.day })}
                    </span>
                </DialogTitle>

                <DialogContent className="px-6 pt-3! pb-2 overflow-visible!">
                    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale={locale}>
                        <DatePicker
                            value={draftDate ? dayjs(draftDate) : null}
                            onChange={(value) =>
                                setDraftDate(value?.isValid() ? value.format('YYYY-MM-DD') : '')
                            }
                            slotProps={{
                                textField: { fullWidth: true },
                            }}
                        />
                    </LocalizationProvider>
                </DialogContent>

                <DialogActions className="px-6 py-5 gap-2.5">
                    <Button
                        variant="outlined"
                        onClick={closeEdit}
                        disabled={isSaving}
                        className="rounded-xl! border-slate-300! dark:border-white/15! text-slate-700! dark:text-slate-200! normal-case! font-semibold! px-4!"
                    >
                        {tr('cancel')}
                    </Button>
                    <Button
                        variant="contained"
                        onClick={updateDay}
                        disabled={isSaving || !draftDate || draftDate === day.day}
                        startIcon={
                            isSaving ? (
                                <CircularProgress size={16} color="inherit" />
                            ) : undefined
                        }
                        sx={{
                            borderRadius: '0.75rem',
                            textTransform: 'none',
                            fontWeight: 700,
                            px: 2.5,
                            boxShadow: 'none',
                            '&:hover': { boxShadow: 'none' },
                        }}
                    >
                        {isSaving ? tr('updating') : tr('save')}
                    </Button>
                </DialogActions>
            </Dialog>

            <div className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#12151c] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none transition-all duration-200 hover:border-sky-400/60 dark:hover:border-sky-400/35">
                <div className="flex items-center gap-3.5 min-w-0">
                    {/* Calendar date tile */}
                    <div className="flex h-13 w-13 shrink-0 flex-col items-center justify-center rounded-xl border border-sky-500/20 bg-sky-500/10 leading-none">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                            {monthShort}
                        </span>
                        <span className="mt-1 text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">
                            {dayNum}
                        </span>
                    </div>

                    <div className="min-w-0">
                        <div className="font-bold text-[15px] text-slate-900 dark:text-white truncate">
                            {weekdayKey ? dtr(weekdayKey) : day.day}
                        </div>
                        <div
                            dir="ltr"
                            className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate w-fit"
                        >
                            {day.day}
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                    <Tooltip title={tr('editing', { dayState: day.day })} placement="top">
                        <IconButton
                            size="small"
                            onClick={openEdit}
                            aria-label={tr('editing', { dayState: day.day })}
                            className="text-slate-500! dark:text-slate-400! hover:bg-sky-500/10! hover:text-sky-600! dark:hover:text-sky-400!"
                        >
                            <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>

                    <Tooltip title={tr('delete')} placement="top">
                        <IconButton
                            size="small"
                            onClick={() => onDelete(day.day)}
                            aria-label={tr('delete')}
                            className="text-slate-500! dark:text-slate-400! hover:bg-rose-500/10! hover:text-rose-600! dark:hover:text-rose-400!"
                        >
                            <DeleteOutlineRoundedIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </div>
            </div>
        </>
    );
}

export default function Days({ data, track }: { data?: AttendanceDay[]; track: string }) {
    const [days, setDays] = React.useState<AttendanceDay[]>(data || []);
    const [confDlgOpen, setConfDlgOpen] = React.useState<boolean>(false);
    const [confDlgDate, setConfDlgDate] = React.useState<string>('');
    const [isDeleting, setIsDeleting] = React.useState<boolean>(false);
    const [isAdding, setIsAdding] = React.useState<boolean>(false);
    const [dlgDate, setDlgDate] = React.useState<{ open: boolean; date: string }>({
        open: false,
        date: '',
    });
    const tr = useTranslations('trackDayAddPage');
    const locale = useLocale();
    const trackLabel = formatTrackLabel(track);

    const openAddDialog = () => setDlgDate({ open: true, date: '' });
    const closeAddDialog = () => {
        if (isAdding) return;
        setDlgDate({ open: false, date: '' });
    };

    const closeDeleteDialog = () => {
        if (isDeleting) return;
        setConfDlgOpen(false);
    };

    const handleDayUpdated = (oldDate: string, newDate: string) => {
        setDays((pre) =>
            pre
                .map((item) => (item.day === oldDate ? { ...item, day: newDate } : item))
                .sort((a, b) => a.day.localeCompare(b.day))
        );
    };

    const saveDay = () => {
        if (!dlgDate.date) return;
        setIsAdding(true);

        const targetDate = dlgDate.date;

        toast.promise<string | undefined>(
            async () => {
                const res = await saveDayAction(track, targetDate);
                if (res.success) {
                    setDlgDate({ open: false, date: '' });
                    setDays((pre) =>
                        [...pre, res.data].sort((a, b) => a.day.localeCompare(b.day))
                    );
                    return targetDate;
                }
                return Promise.reject(targetDate);
            },
            {
                loading: tr('adding'),
                success: (date) => tr('dayCreated', { date: date || '' }),
                error: tr('wrong'),
                finally: () => setIsAdding(false),
            }
        );
    };

    const deleteDay = () => {
        setIsDeleting(true);

        toast.promise(
            async () => {
                const { success } = await deleteDayAction(track, confDlgDate);
                if (success) {
                    setConfDlgOpen(false);
                    setDays((pre) => pre.filter((p) => p.day !== confDlgDate));
                    return;
                }
                return Promise.reject();
            },
            {
                loading: tr('deleting'),
                success: tr('dayDeleted'),
                error: tr('wrong'),
                finally: () => setIsDeleting(false),
            }
        );
    };

    return (
        <div className="relative min-h-[calc(100svh-4rem)] w-full overflow-hidden px-4 py-8 sm:py-10">
            {/* Subtle ambient top glow */}
            <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-95 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(56,189,248,0.12),transparent_70%)] dark:bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(144,202,249,0.08),transparent_70%)]"
            />

            {/* Subtle faded dot texture */}
            <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(15,23,42,0.07)_1px,transparent_1px)] dark:bg-[radial-gradient(rgba(255,255,255,0.045)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
            />

            {/* Delete Confirmation Dialog */}
            <Dialog
                open={confDlgOpen}
                onClose={closeDeleteDialog}
                maxWidth="xs"
                fullWidth
                slotProps={dialogSlotProps}
            >
                <DialogTitle className="flex items-center gap-3 pb-2 pt-6 px-6">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                        <DeleteOutlineRoundedIcon fontSize="small" />
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                        {tr('deleteConf')}
                    </span>
                </DialogTitle>

                <DialogContent className="px-6 pb-2">
                    <DialogContentText className="text-slate-600! dark:text-slate-400!">
                        {tr('deleteConfDesc')}
                    </DialogContentText>
                    {confDlgDate && (
                        <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-1.5 font-mono text-xs font-semibold text-rose-700 dark:text-rose-300 tabular-nums">
                            <CalendarMonthOutlinedIcon sx={{ fontSize: 15 }} />
                            <span dir="ltr">{confDlgDate}</span>
                        </div>
                    )}
                </DialogContent>

                <DialogActions className="px-6 py-5 gap-2.5">
                    <Button
                        variant="outlined"
                        onClick={closeDeleteDialog}
                        disabled={isDeleting}
                        className="rounded-xl! border-slate-300! dark:border-white/15! text-slate-700! dark:text-slate-200! normal-case! font-semibold! px-4!"
                    >
                        {tr('cancel')}
                    </Button>
                    <Button
                        variant="contained"
                        color="error"
                        onClick={deleteDay}
                        disabled={isDeleting}
                        startIcon={
                            isDeleting ? (
                                <CircularProgress size={16} color="inherit" />
                            ) : undefined
                        }
                        sx={{
                            borderRadius: '0.75rem',
                            textTransform: 'none',
                            fontWeight: 700,
                            px: 2.5,
                            boxShadow: 'none',
                            '&:hover': { boxShadow: 'none' },
                        }}
                    >
                        {isDeleting ? tr('deleting') : tr('delete')}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Add Day Dialog */}
            <Dialog
                open={dlgDate.open}
                onClose={closeAddDialog}
                maxWidth="xs"
                fullWidth
                slotProps={dialogSlotProps}
            >
                <DialogTitle className="flex items-center gap-3 pb-2 pt-6 px-6">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                        <CalendarMonthOutlinedIcon fontSize="small" />
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                        {tr('addAtten')}
                    </span>
                </DialogTitle>

                <DialogContent className="px-6 pt-3! pb-2 overflow-visible!">
                    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale={locale}>
                        <DatePicker
                            minDate={dayjs()}
                            value={dlgDate.date ? dayjs(dlgDate.date) : null}
                            onChange={(value) =>
                                setDlgDate({
                                    open: true,
                                    date: value?.isValid() ? value.format('YYYY-MM-DD') : '',
                                })
                            }
                            slotProps={{
                                textField: { fullWidth: true },
                            }}
                        />
                    </LocalizationProvider>
                </DialogContent>

                <DialogActions className="px-6 py-5 gap-2.5">
                    <Button
                        variant="outlined"
                        onClick={closeAddDialog}
                        disabled={isAdding}
                        className="rounded-xl! border-slate-300! dark:border-white/15! text-slate-700! dark:text-slate-200! normal-case! font-semibold! px-4!"
                    >
                        {tr('cancel')}
                    </Button>
                    <Button
                        variant="contained"
                        onClick={saveDay}
                        disabled={isAdding || !dlgDate.date}
                        startIcon={
                            isAdding ? (
                                <CircularProgress size={16} color="inherit" />
                            ) : undefined
                        }
                        sx={{
                            borderRadius: '0.75rem',
                            textTransform: 'none',
                            fontWeight: 700,
                            px: 2.5,
                            boxShadow: 'none',
                            '&:hover': { boxShadow: 'none' },
                        }}
                    >
                        {isAdding ? tr('adding') : tr('save')}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Main Content */}
            <div className="relative mx-auto flex max-w-5xl flex-col gap-6">
                {/* Page Header with Add Action */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-1">
                    <div className="flex items-center gap-3 min-w-0">
                        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400">
                            <CalendarMonthOutlinedIcon fontSize="small" />
                        </span>
                        <div className="flex items-center gap-2.5 min-w-0">
                            <h1
                                dir="auto"
                                className="truncate text-2xl sm:text-3xl font-extrabold tracking-tight capitalize text-slate-900 dark:text-white"
                            >
                                {trackLabel}
                            </h1>
                            <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-slate-200/80 dark:bg-white/10 px-2 text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                                {days.length}
                            </span>
                        </div>
                    </div>

                    <Button
                        variant="contained"
                        onClick={openAddDialog}
                        startIcon={<AddRoundedIcon fontSize="small" />}
                        sx={{
                            alignSelf: { xs: 'flex-start', sm: 'auto' },
                            borderRadius: '0.75rem',
                            textTransform: 'none',
                            fontWeight: 700,
                            px: 2.5,
                            py: 1,
                            boxShadow: 'none',
                            '&:hover': { boxShadow: 'none' },
                        }}
                    >
                        {tr('add')}
                    </Button>
                </div>

                {/* Days Grid or Empty State */}
                {days.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white/40 dark:bg-white/2 px-6 py-14 text-center">
                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-200/70 dark:bg-white/5 text-slate-500 dark:text-slate-400">
                            <EventBusyOutlinedIcon />
                        </div>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            {tr('addAtten')}
                        </Typography>
                        <Button
                            variant="outlined"
                            onClick={openAddDialog}
                            startIcon={<AddRoundedIcon fontSize="small" />}
                            className="rounded-xl! normal-case! font-semibold!"
                        >
                            {tr('add')}
                        </Button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {days.map((day) => (
                            <DayCard
                                key={day.id}
                                day={day}
                                track_name={track}
                                onUpdate={handleDayUpdated}
                                onDelete={(date) => {
                                    setConfDlgDate(date);
                                    setConfDlgOpen(true);
                                }}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}