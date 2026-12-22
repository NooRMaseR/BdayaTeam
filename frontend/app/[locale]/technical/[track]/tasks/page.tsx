import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlined';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';

import NavigationCard from '@/app/components/navigation_card';
import BodyM from '@/app/components/bodyM';
import { Link } from '@/i18n/navigation';
import API from '@/app/utils/api.server';

export async function generateMetadata(): Promise<Metadata> {
    const tr = await getTranslations('tasksPage');

    return {
        title: tr('metaTitle'),
    };
}

export default async function TasksPage() {
    const [tr, { data, response }] = await Promise.all([
        getTranslations('tasksPage'),
        API.GET('/api/technical/tasks/'),
    ]);

    if (!response.ok) {
        return (
            <BodyM>
                <div className="relative min-h-[80svh] flex items-center justify-center p-4 overflow-hidden">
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
                            Something went wrong
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                            Status <span className="font-mono font-semibold">{response.status}</span>
                        </Typography>
                    </Paper>
                </div>
            </BodyM>
        );
    }

    const tasks = data ?? [];

    return (
        <BodyM>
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

                <div className="relative mx-auto flex max-w-5xl flex-col gap-6">
                    {/* Page Header */}
                    <div className="flex items-center gap-3 px-1">
                        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400">
                            <AssignmentOutlinedIcon fontSize="small" />
                        </span>
                        <div className="flex items-center gap-2.5 min-w-0">
                            <h1
                                dir="auto"
                                className="truncate text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white"
                            >
                                {tr('metaTitle')}
                            </h1>
                            <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-slate-200/80 dark:bg-white/10 px-2 text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                                {tasks.length}
                            </span>
                        </div>
                    </div>

                    {/* Tasks Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                        {tasks.map((task) => (
                            <NavigationCard
                                key={task.id}
                                fullWidth
                                url={`tasks/${task.id}`}
                                title={tr('task', { number: task.task_number })}
                                desc={task.description}
                                badgeContent={task.unsigned_tasks_count}
                                transitionName={`task-card-${task.id}`}
                                icon={<AssignmentOutlinedIcon fontSize="small" />}
                            />
                        ))}

                        {/* Distinct dashed tile for creating a new task */}
                        <Link
                            href="tasks/create-task/"
                            className="group flex h-full min-h-40 w-full flex-col items-start justify-start rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white/50 dark:bg-white/2 p-5 text-start transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-sky-500/70 dark:hover:border-sky-400/50 hover:bg-sky-50/70 dark:hover:bg-sky-500/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-100 dark:focus-visible:ring-offset-[#0b0d12]"
                        >
                            <div className="mb-4 flex w-full items-start justify-between gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-dashed border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-400 transition-transform duration-200 group-hover:scale-105">
                                    <AddRoundedIcon fontSize="small" />
                                </div>
                                <ArrowForwardRoundedIcon
                                    aria-hidden
                                    sx={{ fontSize: 18 }}
                                    className="shrink-0 text-slate-400 dark:text-slate-500 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-sky-600 dark:group-hover:text-sky-400 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                                />
                            </div>

                            <Typography
                                component="h2"
                                variant="subtitle1"
                                dir="auto"
                                color="text.primary"
                                className="mb-1 font-bold! tracking-tight leading-snug"
                            >
                                {tr('createTask')}
                            </Typography>

                            <Typography
                                component="p"
                                variant="body2"
                                dir="auto"
                                color="text.secondary"
                                className="leading-relaxed line-clamp-2"
                            >
                                {tr('createTaskDesc')}
                            </Typography>
                        </Link>
                    </div>
                </div>
            </div>
        </BodyM>
    );
}