import { getTranslations } from 'next-intl/server';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import LinkIcon from '@mui/icons-material/Link';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';

import dayjs, { checkLateStatus } from '@/app/utils/dayjs.client';
import type { TaskViewProps } from '../page';
import BodyM from '@/app/components/bodyM';
import API from '@/app/utils/api.server';
import type { Metadata } from 'next';
import dynamic from 'next/dynamic';

const DynamicTaskEditForm = dynamic(() => import('./task_edit_form'));
const DynamicTaskImageGallery = dynamic(() => import('@/app/components/task_image_gallery'));

export async function generateMetadata(): Promise<Metadata> {
    const tr = await getTranslations('taskPage');

    return {
        title: tr('editingTask'),
    };
}

export default async function TaskViewEditPage({ params }: TaskViewProps) {
    const { locale, trackName, taskId } = await params;
    const [tr, { data: task }, { data: extensions }] = await Promise.all([
        getTranslations('taskPage'),
        API.GET('/api/member/edit-task/{sent_task_id}/', {
            params: { path: { sent_task_id: taskId } },
        }),
        API.GET('/api/technical/extension/'),
    ]);

    if (!task) {
        return (
            <BodyM>
                <div className="relative min-h-[80svh] flex items-center justify-center p-4 overflow-hidden bg-slate-50 dark:bg-[#0b0d12]">
                    <div
                        aria-hidden
                        className="pointer-events-none absolute inset-x-0 top-0 h-90 bg-[radial-gradient(ellipse_70%_60%_at_50%_-10%,rgba(239,68,68,0.12),transparent_70%)] dark:bg-[radial-gradient(ellipse_70%_60%_at_50%_-10%,rgba(248,113,113,0.08),transparent_70%)]"
                    />
                    <Paper
                        elevation={0}
                        className="relative w-full max-w-md rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/20 p-8 text-center"
                    >
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400">
                            <ErrorOutlineIcon />
                        </div>
                        <Typography color="error" variant="h6" className='font-bold'>
                            {tr('error')}
                        </Typography>
                    </Paper>
                </div>
            </BodyM>
        );
    }

    const lateStatus = checkLateStatus(task.task.expires_at, locale);
    const lateString = tr(lateStatus.status, { time: lateStatus.from });
    const allowForm = !task.task.expired || task.task.can_recive_tasks_after_expiration;
    const showImages = task.task.images && task.task.images.length > 0;
    const showLinks = task.task.links && task.task.links.length > 0;

    return (
        <BodyM>
            <div className="relative min-h-screen w-full overflow-hidden bg-slate-50 dark:bg-[#0b0d12] py-8 sm:py-10 px-4">
                {/* Ambient top glow tinted by status */}
                <div
                    aria-hidden
                    className={`pointer-events-none absolute inset-x-0 top-0 h-105 ${
                        task.task.expired
                            ? 'bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(244,63,94,0.10),transparent_70%)] dark:bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(244,63,94,0.07),transparent_70%)]'
                            : 'bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(56,189,248,0.12),transparent_70%)] dark:bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(144,202,249,0.09),transparent_70%)]'
                    }`}
                />

                {/* Subtle faded dot texture */}
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(15,23,42,0.08)_1px,transparent_1px)] dark:bg-[radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
                />

                <div className="relative max-w-4xl mx-auto flex flex-col gap-8">
                    {/* Task Details Card */}
                    <Paper
                        elevation={0}
                        className="w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm"
                    >
                        {/* Header Banner */}
                        <div className="relative overflow-hidden border-b border-slate-200/80 dark:border-white/10 bg-linear-to-br from-sky-100/80 via-slate-50 to-blue-100/70 dark:from-[#161c26] dark:via-[#14171f] dark:to-[#181920] p-6 sm:p-8">
                            <div
                                aria-hidden
                                className="absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.04)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-size-[32px_32px]"
                            />
                            <div
                                aria-hidden
                                className={`absolute -top-16 inset-e-8 h-48 w-64 rounded-full blur-3xl ${
                                    task.task.expired
                                        ? 'bg-rose-400/20 dark:bg-rose-500/10'
                                        : 'bg-sky-400/20 dark:bg-sky-300/10'
                                }`}
                            />

                            <div className="relative flex flex-col gap-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <span className="inline-flex h-11 min-w-11 px-2.5 shrink-0 items-center justify-center rounded-xl border border-sky-500/25 bg-sky-500/10 font-mono text-sm font-bold text-sky-700 dark:text-sky-300">
                                            #{task.task.task_number}
                                        </span>
                                        <Typography
                                            variant="h4"
                                            component="h1"
                                            color="text.primary"
                                            className="tracking-tight font-[800px]"
                                        >
                                            {tr('task', { number: task.task.task_number })}
                                        </Typography>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-700 dark:text-sky-300">
                                            <EditOutlinedIcon sx={{ fontSize: 14 }} />
                                            {tr('editingTask')}
                                        </span>

                                        <span
                                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                                                task.task.expired
                                                    ? 'border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300'
                                                    : 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                                            }`}
                                        >
                                            {task.task.expired ? (
                                                <EventBusyOutlinedIcon sx={{ fontSize: 14 }} />
                                            ) : (
                                                <CheckCircleOutlineIcon sx={{ fontSize: 14 }} />
                                            )}
                                            {task.task.expired ? tr('expired') || 'Expired' : 'Active'}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2.5 text-sm text-slate-600 dark:text-slate-400">
                                    <span className="inline-flex items-center gap-1.5 font-medium">
                                        <ScheduleOutlinedIcon sx={{ fontSize: 16 }} className="opacity-75" />
                                        <span>
                                            {tr('expires')}:{' '}
                                            <span className="text-slate-900 dark:text-slate-200 tabular-nums">
                                                {dayjs(task.task.expires_at)
                                                    .locale(locale)
                                                    .format('MMMM D, YYYY • h:mm A')}
                                            </span>
                                        </span>
                                    </span>

                                    <span
                                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                            task.task.expired
                                                ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
                                                : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                        }`}
                                    >
                                        {lateString}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Description */}
                        <div className="p-6 sm:p-8">
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 mb-3">
                                <DescriptionOutlinedIcon sx={{ fontSize: 16 }} />
                                <span>{tr('desc')}</span>
                            </div>
                            <div
                                dir="auto"
                                className="whitespace-pre-wrap text-[15px] leading-relaxed text-slate-700 dark:text-slate-200"
                            >
                                {task.task.description}
                            </div>
                        </div>

                        {/* Links */}
                        {showLinks && (
                            <div className="p-6 sm:p-8 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/2">
                                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 mb-3">
                                    <LinkIcon sx={{ fontSize: 16 }} />
                                    <span>{tr('urls')}</span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {task.task.links.map((url, idx: number) => (
                                        <a
                                            key={idx}
                                            href={url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="group flex items-center gap-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/3 px-4 py-3 text-sky-700 dark:text-sky-300 transition-colors hover:border-sky-400/50 hover:bg-sky-50/70 dark:hover:bg-sky-500/10"
                                        >
                                            <LinkIcon fontSize="small" className="shrink-0 opacity-80" />
                                            <span dir="ltr" className="min-w-0 flex-1 truncate text-sm font-medium">
                                                {url}
                                            </span>
                                            <OpenInNewRoundedIcon
                                                sx={{ fontSize: 16 }}
                                                className="shrink-0 opacity-50 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                                            />
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Images */}
                        {showImages && <DynamicTaskImageGallery images={task.task.images} title={tr('images')} />}
                    </Paper>

                    {/* Submission Section */}
                    <section className="flex flex-col gap-4">
                        <div className="flex items-center gap-2.5 px-1">
                            <Typography variant="h6" component="h2" color="text.primary" className='font-[800px]'>
                                {tr('sub')}
                            </Typography>
                        </div>

                        {task.task.expired && (
                            <div
                                className={`flex items-center justify-center gap-2.5 rounded-2xl border p-5 text-center text-sm font-medium ${
                                    allowForm
                                        ? 'border-amber-300/60 dark:border-amber-500/25 bg-amber-50/80 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300'
                                        : 'border-rose-200 dark:border-rose-500/25 bg-rose-50/80 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300'
                                }`}
                            >
                                <EventBusyOutlinedIcon fontSize="small" className="shrink-0" />
                                <span>{lateString}.</span>
                            </div>
                        )}

                        {allowForm && (
                            <DynamicTaskEditForm
                                task={task}
                                track_name={trackName}
                                extensions={extensions?.extensions ?? []}
                            />
                        )}
                    </section>
                </div>
            </div>
        </BodyM>
    );
}