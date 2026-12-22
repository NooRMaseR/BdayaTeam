'use client';

import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';

import TaskShowCase, { type MemberTaskItemProps } from '@/app/components/task_show_case/task_show_case';
import type { components } from '@/app/generated/api_types';
import { checkLateStatus } from '@/app/utils/dayjs.client';
import { useLocale, useTranslations } from 'next-intl';
import { useAuthStore } from '@/app/utils/store';
import { Link } from '@/i18n/navigation';
import { useState } from 'react';

type MemberTasksProps = {
    memberProfile: components['schemas']['MemberProfileMSGSerializer'];
    track: string;
}

type Task = MemberTaskItemProps['tasksRecived'][0] | null;

export default function MemberTasks({ memberProfile, track }: MemberTasksProps) {
    const tr = useTranslations('memebersTasksPage');
    const trTask = useTranslations('taskPage');
    const locale = useLocale();
    const userRole = useAuthStore((state) => state.user?.role);

    const [open, setOpen] = useState<boolean>(false);
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);
    const isMember = userRole === 'member';

    const onOpen = (task: Task) => {
        setSelectedTask(task);
        setOpen(true);
    };

    const onClose = () => {
        setSelectedTask(null);
        setOpen(false);
    };

    if (!memberProfile?.tasks || memberProfile.tasks.length === 0) {
        return (
            <Paper
                elevation={0}
                className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-transparent px-6 py-14 text-center"
            >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-200/70 dark:bg-white/5 text-slate-500 dark:text-slate-400">
                    <InboxOutlinedIcon />
                </div>
                <Typography color="text.secondary" variant="body2">
                    No tasks available for this member yet.
                </Typography>
            </Paper>
        );
    }

    return (
        <>
            <TaskShowCase open={open} onClose={onClose} task={selectedTask} editable={false} />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {memberProfile.tasks.map((task) => {
                    const late = checkLateStatus(task.task.expires_at, locale, task.recived_at, true);
                    const canEdit =
                        isMember && (!task.task.expired || task.task.can_recive_tasks_after_expiration);

                    return (
                        <Paper
                            key={task.id}
                            elevation={0}
                            className="group relative overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 transition-all hover:border-sky-400/60 dark:hover:border-sky-400/40 hover:-translate-y-0.5 hover:shadow-md"
                        >
                            {/* Full-card button kept separate from the Edit Link (valid HTML, no bubbling) */}
                            <button
                                type="button"
                                onClick={() => onOpen(task)}
                                className={`flex w-full flex-col gap-4 p-5 text-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500 ${
                                    canEdit ? 'pe-14' : ''
                                }`}
                            >
                                <div className="flex items-center gap-3.5">
                                    <div className="flex h-11 min-w-11 px-2 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 font-mono text-sm font-bold">
                                        #{task.task.task_number}
                                    </div>
                                    <div className="min-w-0">
                                        <div className="font-semibold text-base text-slate-900 dark:text-white truncate">
                                            {tr('task', { number: task.task.task_number })}
                                        </div>
                                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                            {task.signed && (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                                    <CheckCircleOutlineIcon sx={{ fontSize: 13 }} />
                                                    Signed
                                                </span>
                                            )}
                                            {late.status === 'late' && (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-400">
                                                    <AccessTimeOutlinedIcon sx={{ fontSize: 13 }} />
                                                    {trTask('late', { time: late.from })}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </button>

                            {canEdit && (
                                <Link
                                    href={`/member/${track}/tasks/${task.id}/edit`}
                                    title="Edit"
                                    aria-label="Edit"
                                    className="absolute top-4 inset-e-4 z-10 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-slate-500 dark:text-slate-400 transition-colors hover:border-slate-200 dark:hover:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-sky-600 dark:hover:text-sky-400"
                                >
                                    <EditOutlinedIcon fontSize="small" />
                                </Link>
                            )}
                        </Paper>
                    );
                })}
            </div>
        </>
    );
}