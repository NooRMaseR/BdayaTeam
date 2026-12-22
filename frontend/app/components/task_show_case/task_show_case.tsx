'use client';

import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Toolbar from '@mui/material/Toolbar';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import AppBar from '@mui/material/AppBar';
import Dialog from '@mui/material/Dialog';
import Slide from '@mui/material/Slide';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import InsertDriveFileOutlinedIcon from '@mui/icons-material/InsertDriveFileOutlined';
import StickyNote2OutlinedIcon from '@mui/icons-material/StickyNote2Outlined';
import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import GradingOutlinedIcon from '@mui/icons-material/GradingOutlined';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';

import type { TransitionProps } from '@mui/material/transitions';
import TaskShowButton from '@/app/components/task_show_button';
import type { components } from '../../generated/api_types';
import { type SignTask, signTaskAction } from './actions';
import LocaledTextField from '../localed_textField';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import React from 'react';

export type MemberTaskItemProps = {
    tasksRecived: components['schemas']['RecivedTaskMSGSerializer'][];
    track?: string;
};

export type TaskShowCaseProps = {
    open: boolean;
    editable?: boolean;
    task: MemberTaskItemProps['tasksRecived'][0] | null;
    onSuccess?: (signedId: number) => void;
    onClose: () => void;
};

const Transition = React.forwardRef(function Transition(
    props: TransitionProps & { children: React.ReactElement<unknown> },
    ref: React.Ref<unknown>
) {
    return <Slide direction="up" ref={ref} {...props} />;
});

export default function TaskShowCase({
    open,
    task,
    onSuccess,
    onClose,
    editable = true,
}: TaskShowCaseProps) {
    const tr = useTranslations('taskPage');
    const [isSigning, setIsSigning] = React.useState(false);
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<SignTask>();
    const onCloseRef = React.useRef(onClose);

    React.useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    React.useEffect(() => {
        reset();
    }, [task?.id, reset]);

    React.useEffect(() => {
        if (!open) return;
        window.history.pushState({ dialogOpen: true }, '');

        const handleBackState = () => {
            onCloseRef.current();
        };

        window.addEventListener('popstate', handleBackState);
        return () => {
            window.removeEventListener('popstate', handleBackState);
            if (window.history.state?.dialogOpen === true) {
                window.history.back();
            }
        };
    }, [open]);

    const handleForm = async (dataToSend: SignTask) => {
        if (!task) {
            toast.warning('No Task Selected');
            return;
        }

        setIsSigning(true);

        const submissionPromise = async () => {
            const res = await signTaskAction(dataToSend, task.id);
            if (res.success) {
                return await Promise.resolve();
            }
            return await Promise.reject();
        };

        toast.promise(submissionPromise, {
            loading: tr('signing'),
            success: () => {
                reset();
                if (onSuccess) onSuccess(task.id);
                return tr('signed');
            },
            error: tr('error'),
            finally: () => setIsSigning(false),
        });
    };

    if (!task) return null;

    const initial = task.member.name?.trim()?.[0]?.toUpperCase() || '?';
    const fileCount = task.files?.length || 0;

    return (
        <Dialog
            open={open}
            fullScreen
            onClose={() => {
                if (!isSigning) onClose();
            }}
            slots={{ transition: Transition }}
            slotProps={{
                paper: {
                    elevation: 0,
                    className: 'flex flex-col bg-slate-50! dark:bg-[#0b0d12]! bg-none!',
                    sx: { backgroundImage: 'none' },
                },
            }}
        >
            {/* Frosted Top Bar */}
            <AppBar
                position="static"
                elevation={0}
                className="shrink-0 bg-white/90! dark:bg-[#0b0d12]/85! backdrop-blur-md border-b border-slate-200 dark:border-white/10"
                sx={{ backgroundImage: 'none', color: 'text.primary' }}
            >
                <Toolbar className="min-h-16! px-4 sm:px-6 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                        <Avatar
                            sx={{
                                width: 40,
                                height: 40,
                                fontWeight: 700,
                                bgcolor: 'primary.main',
                                color: 'primary.contrastText',
                                flexShrink: 0,
                            }}
                        >
                            {initial}
                        </Avatar>

                        <div className="min-w-0">
                            <div className="flex items-center gap-2 min-w-0">
                                <Typography
                                    variant="subtitle1"
                                    color="text.primary"
                                    className="leading-tight capitalize truncate font-[700px]"
                                >
                                    {task.member.name}
                                </Typography>

                                {task.signed && (
                                    <span className="hidden sm:inline-flex items-center gap-1 shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                                        <CheckCircleOutlineIcon sx={{ fontSize: 13 }} />
                                        {tr('signed')}
                                    </span>
                                )}
                            </div>
                            <div className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {task.member.code}
                            </div>
                        </div>
                    </div>

                    <IconButton
                        onClick={onClose}
                        disabled={isSigning}
                        aria-label="close"
                        className="shrink-0 text-slate-500! dark:text-slate-400! hover:bg-slate-100! dark:hover:bg-white/10! hover:text-slate-900! dark:hover:text-white!"
                    >
                        <CloseRoundedIcon />
                    </IconButton>
                </Toolbar>
            </AppBar>

            {/* Main Split Body */}
            <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden">
                {/* Media Pane */}
                <div className="relative flex-1 min-w-0 md:overflow-y-auto p-5 sm:p-8">
                    {/* Ambient glow & subtle dot texture */}
                    <div
                        aria-hidden
                        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(56,189,248,0.10),transparent_70%)] dark:bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(144,202,249,0.07),transparent_70%)]"
                    />
                    <div
                        aria-hidden
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(15,23,42,0.07)_1px,transparent_1px)] dark:bg-[radial-gradient(rgba(255,255,255,0.04)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
                    />

                    <div className="relative max-w-4xl mx-auto">
                        <div className="flex items-center gap-2.5 mb-5">
                            <Typography variant="h6" component="h2" color="text.primary" className='font-[700px]'>
                                {tr('media')}
                            </Typography>
                            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-slate-200/80 dark:bg-white/10 px-2 text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                                {fileCount}
                            </span>
                        </div>

                        {fileCount > 0 ? (
                            <div className="flex flex-col gap-3">
                                {task.files!.map((file, idx) => (
                                    <div
                                        key={file.id}
                                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151c] p-4 sm:p-5 transition-colors hover:border-sky-400/50"
                                    >
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400">
                                                <InsertDriveFileOutlinedIcon fontSize="small" />
                                            </div>
                                            <div className="min-w-0">
                                                <div
                                                    dir="auto"
                                                    className="font-semibold text-sm sm:text-[15px] text-slate-900 dark:text-white truncate"
                                                >
                                                    {file.file_name ?? `File #${idx + 1}`}
                                                </div>
                                                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                                    #{idx + 1}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="shrink-0">
                                            <TaskShowButton
                                                task_id={file.id}
                                                fileName={`File ${file.file_name ?? 'unknown'}`}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 dark:border-white/15 px-6 py-14 text-center">
                                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-200/70 dark:bg-white/5 text-slate-500 dark:text-slate-400">
                                    <InboxOutlinedIcon />
                                </div>
                                <Typography color="text.secondary" variant="body2">
                                    No files submitted.
                                </Typography>
                            </div>
                        )}
                    </div>
                </div>

                {/* Info & Evaluation Sidebar */}
                <aside className="w-full md:w-96 lg:w-100 shrink-0 bg-white dark:bg-[#0e1118] border-t md:border-t-0 md:border-s border-slate-200 dark:border-white/10 md:overflow-y-auto">
                    <div className="p-6 flex flex-col gap-6">
                        {/* Member Notes */}
                        <div>
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 mb-2.5">
                                <StickyNote2OutlinedIcon sx={{ fontSize: 16 }} />
                                <span>{tr('notes')}</span>
                            </div>
                            <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-white/3 p-4 min-h-24">
                                {task.notes?.trim() ? (
                                    <div
                                        dir="auto"
                                        className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200"
                                    >
                                        {task.notes}
                                    </div>
                                ) : (
                                    <p className="text-sm italic text-slate-400 dark:text-slate-500">
                                        No notes provided.
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Technical Notes */}
                        <div>
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-2.5">
                                <RateReviewOutlinedIcon sx={{ fontSize: 16 }} />
                                <span>{tr('techNotes')}</span>
                            </div>
                            <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-white/3 p-4 min-h-24">
                                {task.technical_notes?.trim() ? (
                                    <div
                                        dir="auto"
                                        className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200"
                                    >
                                        {task.technical_notes}
                                    </div>
                                ) : (
                                    <p className="text-sm italic text-slate-400 dark:text-slate-500">
                                        No technical notes yet.
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Evaluation Form */}
                        {editable && (
                            <form
                                onSubmit={handleSubmit(handleForm)}
                                className="flex flex-col gap-4 pt-6 border-t border-slate-200/80 dark:border-white/10"
                            >
                                <div className="flex items-center gap-2">
                                    <GradingOutlinedIcon
                                        fontSize="small"
                                        className="text-sky-600 dark:text-sky-400"
                                    />
                                    <Typography variant="h6" component="h3" color="text.primary" className='font-[700px]'>
                                        {tr('eval')}
                                    </Typography>
                                </div>

                                <LocaledTextField
                                    {...register('degree', {
                                        required: true,
                                        valueAsNumber: true,
                                        min: { message: tr('min_degree'), value: 0 },
                                    })}
                                    label={tr('degree')}
                                    type="number"
                                    inputMode="numeric"
                                    error={!!errors.degree}
                                    helperText={errors.degree?.message}
                                    fullWidth
                                    variant="outlined"
                                    required
                                />

                                <LocaledTextField
                                    {...register('technical_notes')}
                                    label={tr('memMessage')}
                                    fullWidth
                                    variant="outlined"
                                    multiline
                                    minRows={3}
                                />

                                <Button
                                    variant="contained"
                                    type="submit"
                                    size="large"
                                    disabled={isSigning}
                                    startIcon={
                                        isSigning ? (
                                            <CircularProgress size={18} color="inherit" />
                                        ) : (
                                            <CheckCircleOutlineIcon fontSize="small" />
                                        )
                                    }
                                    sx={{
                                        py: 1.5,
                                        mt: 1,
                                        borderRadius: 2.5,
                                        fontWeight: 700,
                                        boxShadow: 'none',
                                        '&:hover': { boxShadow: 'none' },
                                    }}
                                >
                                    {isSigning ? tr('signing') : tr('sign')}
                                </Button>
                            </form>
                        )}
                    </div>
                </aside>
            </div>
        </Dialog>
    );
}