'use client';

import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import Typography from '@mui/material/Typography';
import ListItem from '@mui/material/ListItem';
import Tooltip from '@mui/material/Tooltip';
import Avatar from '@mui/material/Avatar';
import Paper from '@mui/material/Paper';
import List from '@mui/material/List';

import type { MemberTaskItemProps, TaskShowCaseProps } from '@/app/components/task_show_case/task_show_case';
import TaskShowCase from '@/app/components/task_show_case/task_show_case';
import { checkLateStatus } from '@/app/utils/dayjs.client';
import { useLocale, useTranslations } from 'next-intl';
import useWebSocket from 'react-use-websocket';
import React from 'react';

type MembersRecivedTaskItemProps = {
    task: MemberTaskItemProps['tasksRecived'][0];
    onClick: (task: MemberTaskItemProps['tasksRecived'][0]) => void;
    showSigned?: boolean;
    overrideText?: { primary?: React.ReactNode; secondary?: React.ReactNode };
    viewer?: string;
};

export function MembersRecivedTaskItem({
    task,
    onClick,
    showSigned = false,
    overrideText,
    viewer,
}: MembersRecivedTaskItemProps) {
    const tr = useTranslations('taskPage');
    const locale = useLocale();
    const late = checkLateStatus(task.task.expires_at, locale, task.recived_at, true);
    const lateString = tr('late', { time: late.from });
    const initial = task.member.name?.trim()?.[0]?.toUpperCase() || '?';

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick(task);
        }
    };

    return (
        <ListItem disablePadding className="border-b border-slate-200/80 dark:border-white/10 last:border-0">
            <div
                role="button"
                tabIndex={0}
                onClick={() => onClick(task)}
                onKeyDown={handleKeyDown}
                className={`flex w-full flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500 ${
                    viewer
                        ? 'bg-amber-50/70 dark:bg-amber-500/8 hover:bg-amber-100/70 dark:hover:bg-amber-500/12'
                        : 'hover:bg-slate-50 dark:hover:bg-white/4'
                }`}
            >
                <div className="flex items-center gap-3.5 min-w-0">
                    {showSigned && task.signed && (
                        <CheckCircleOutlineIcon
                            fontSize="small"
                            className="shrink-0 text-emerald-600 dark:text-emerald-400"
                        />
                    )}

                    <Avatar
                        sx={{
                            width: 40,
                            height: 40,
                            fontSize: '1rem',
                            fontWeight: 700,
                            bgcolor: viewer ? 'warning.main' : 'primary.main',
                            color: viewer ? 'warning.contrastText' : 'primary.contrastText',
                        }}
                    >
                        {initial}
                    </Avatar>

                    <div className="min-w-0">
                        <div className="font-semibold text-[15px] text-slate-900 dark:text-white capitalize truncate">
                            {overrideText?.primary ?? task.member.name}
                        </div>
                        <div className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400 truncate">
                            {overrideText?.secondary ?? task.member.code}
                        </div>
                    </div>
                </div>

                {(late.status === 'late' || viewer) && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0 sm:justify-end">
                        {late.status === 'late' && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/25 bg-rose-500/10 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                                <AccessTimeOutlinedIcon sx={{ fontSize: 13 }} />
                                {lateString}
                            </span>
                        )}

                        {viewer && (
                            <Tooltip title={`${viewer} is currently grading this task`} placement="top">
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/12 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                                    <VisibilityOutlinedIcon sx={{ fontSize: 14 }} />
                                    <span>{viewer} is reviewing...</span>
                                </span>
                            </Tooltip>
                        )}
                    </div>
                )}
            </div>
        </ListItem>
    );
}

export default function MembersRecivedTasks({ tasksRecived, track }: MemberTaskItemProps) {
    const [selectedTask, setSelectedTask] = React.useState<TaskShowCaseProps['task'] | null>(null);
    const [tasks, setTasks] = React.useState<MemberTaskItemProps['tasksRecived']>(tasksRecived);
    const [viewers, setViewers] = React.useState<Record<number, string>>({});
    const [open, setOpen] = React.useState<boolean>(false);
    const tr = useTranslations('taskPage');

    const { sendJsonMessage } = useWebSocket(
        `${process.env.NEXT_PUBLIC_WEBSOCKET_URL}/technical/live-online-tasks/${track}/`,
        {
            shouldReconnect: () => true,
            reconnectAttempts: 4,
            reconnectInterval: 3000,
            onMessage(event) {
                try {
                    const payload = JSON.parse(event.data);

                    if (
                        payload &&
                        payload.type === 'view' &&
                        payload.data &&
                        payload.data.task_id &&
                        payload.viewer
                    ) {
                        const data = payload.data;
                        setViewers((pre) => {
                            const newViewer = { ...pre };
                            if (data.viewing) {
                                newViewer[data.task_id] = payload.viewer;
                            } else {
                                delete newViewer[data.task_id];
                            }
                            return newViewer;
                        });
                    } else if (payload && payload.type === 'delete' && payload.data && payload.data.task_id) {
                        const data = payload.data;
                        setTasks((pre) => pre.filter((task) => task.id !== data.task_id));
                        setViewers((prevViewers) => {
                            const newViewers = { ...prevViewers };
                            delete newViewers[data.task_id];
                            return newViewers;
                        });
                    }
                } catch {
                    console.error('Faild to parse json');
                }
            },
        }
    );

    const openDlg = (task: MembersRecivedTaskItemProps['task']) => {
        setSelectedTask(task);
        setOpen(true);
        sendJsonMessage({
            type: 'view',
            data: {
                task_id: task.id,
                viewing: true,
            },
        });
    };

    const closeDlg = () => {
        setOpen(false);
        if (selectedTask) {
            sendJsonMessage({
                type: 'view',
                data: {
                    task_id: selectedTask.id,
                    viewing: false,
                },
            });
        }
        setSelectedTask(null);
    };

    const onSign = (signedId: number) => {
        closeDlg();
        sendJsonMessage({
            type: 'delete',
            data: {
                task_id: signedId,
                viewing: false,
            },
        });
    };

    return (
        <section>
            <TaskShowCase open={open} task={selectedTask} onSuccess={onSign} onClose={closeDlg} />

            <div className="flex items-center gap-2.5 mb-4 px-1">
                <Typography variant="h6" component="h2" className='font-bold' color="text.primary">
                    {tr('submited')}
                </Typography>
                <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-slate-200/80 dark:bg-white/10 px-2 text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                    {tasks.length}
                </span>
            </div>

            {tasks.length === 0 ? (
                <Paper
                    elevation={0}
                    className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-transparent px-6 py-12 text-center"
                >
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-200/70 dark:bg-white/5 text-slate-500 dark:text-slate-400">
                        <InboxOutlinedIcon />
                    </div>
                    <Typography color="text.secondary" variant="body2">
                        No submissions waiting for review.
                    </Typography>
                </Paper>
            ) : (
                <Paper
                    elevation={0}
                    className="w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm"
                >
                    <List disablePadding>
                        {tasks.map((task) => (
                            <MembersRecivedTaskItem
                                key={task.id}
                                task={task}
                                onClick={openDlg}
                                viewer={viewers[task.id]}
                            />
                        ))}
                    </List>
                </Paper>
            )}
        </section>
    );
}