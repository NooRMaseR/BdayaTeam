import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Avatar from '@mui/material/Avatar';
import TagIcon from '@mui/icons-material/Tag';
import Typography from '@mui/material/Typography';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import TaskAltOutlinedIcon from '@mui/icons-material/TaskAltOutlined';
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined';
import AssignmentLateOutlinedIcon from '@mui/icons-material/AssignmentLateOutlined';

import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import MemberTasks from './member_tasks';
import BodyM from '@/app/components/bodyM';
import API from '../../../utils/api.server';
import { getTranslations } from 'next-intl/server';
import { fetchSiteImage } from '@/app/utils/gql_applolo';

export async function generateMetadata(): Promise<Metadata> {
    const [tr, res] = await Promise.all([
        getTranslations('profilePage'),
        fetchSiteImage(),
    ]);
    const site = res.data.allSettings?.siteImage;

    return {
        title: tr('metaTitle'),
        description: tr('metaDesc'),
        robots: { index: false, follow: false },
        openGraph: {
            title: tr('metaTitle'),
            description: tr('metaDesc'),
            images: site
                ? [`${process.env.NEXT_PUBLIC_API_URL}${process.env.NEXT_PUBLIC_MEDIA_URL}${site}`]
                : undefined,
        },
    };
}

type StatCardProps = {
    label: string;
    value: number | string;
    icon: ReactNode;
    valueClass: string;
    iconBgClass: string;
};

function StatCard({ label, value, icon, valueClass, iconBgClass }: StatCardProps) {
    return (
        <div className="flex items-center gap-4 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-white/3 p-4 sm:p-5 transition-colors hover:border-slate-300 dark:hover:border-white/20">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBgClass}`}>
                {icon}
            </div>
            <div className="min-w-0">
                <div className={`text-2xl sm:text-3xl font-bold tabular-nums leading-none ${valueClass}`}>
                    {value}
                </div>
                <Typography
                    variant="caption"
                    color="text.secondary"
                    component="div"
                    className="mt-1.5 uppercase tracking-wider font-semibold truncate"
                >
                    {label}
                </Typography>
            </div>
        </div>
    );
}

export default async function ProfilePage({
    params,
}: {
    params: Promise<{ code: `${string}-${number}` }>;
}) {
    const [tr, { code }] = await Promise.all([
        getTranslations('profilePage'),
        params,
    ]);

    const { response, data: user } = await API.GET('/api/member/profile/{member_code}/', {
        params: { path: { member_code: code } },
    });

    if (!response.ok || !user) {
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
                        <Typography variant="h6" color="error" className='font-bold'>
                            {tr('error')}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                            We couldn&apos;t load the profile for{' '}
                            <span className="font-mono font-semibold">{code}</span>.
                        </Typography>
                    </Paper>
                </div>
            </BodyM>
        );
    }

    const totalTasks = user.total_tasks_sent + user.missing_tasks;
    const completionRate =
        totalTasks > 0 ? Math.round((user.total_tasks_sent / totalTasks) * 100) : 0;
    const initial = user.name?.trim()?.[0]?.toUpperCase() || '?';
    const hasHighAbsents = user.absents > 3;
    const hasMissing = user.missing_tasks > 0;

    return (
        <BodyM>
            <div className="relative min-h-screen w-full overflow-hidden bg-slate-50 dark:bg-[#0b0d12] py-8 sm:py-10 px-4">
                {/* Ambient top glow */}
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 top-0 h-105 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(56,189,248,0.12),transparent_70%)] dark:bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(144,202,249,0.09),transparent_70%)]"
                />

                {/* Subtle faded dot texture */}
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(15,23,42,0.08)_1px,transparent_1px)] dark:bg-[radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
                />

                <div className="relative max-w-5xl mx-auto flex flex-col gap-8">
                    {/* Profile Card */}
                    <Paper
                        elevation={0}
                        className="w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm"
                    >
                        {/* Banner with subtle line grid and soft glows */}
                        <div className="relative h-28 sm:h-36 w-full overflow-hidden bg-linear-to-br from-sky-100 via-slate-50 to-blue-100 dark:from-[#161c26] dark:via-[#14171f] dark:to-[#181920] border-b border-slate-200/70 dark:border-white/10">
                            <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.05)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-size-[32px_32px]" />
                            <div className="absolute -top-16 inset-s-12 h-48 w-72 rounded-full bg-sky-400/20 dark:bg-sky-300/10 blur-3xl" />
                            <div className="absolute -bottom-16 inset-e-12 h-44 w-64 rounded-full bg-indigo-400/15 dark:bg-indigo-400/10 blur-3xl" />
                        </div>

                        <div className="px-6 sm:px-10 pb-8">
                            {/* Avatar pulled up independently so the name never hits the banner */}
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
                                <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-5 min-w-0">
                                    <div className="-mt-12 sm:-mt-14 shrink-0 self-start">
                                        <Avatar
                                            sx={{
                                                width: { xs: 88, sm: 104 },
                                                height: { xs: 88, sm: 104 },
                                                fontSize: { xs: '2.25rem', sm: '2.75rem' },
                                                fontWeight: 700,
                                                bgcolor: 'primary.main',
                                                color: 'primary.contrastText',
                                                border: '4px solid',
                                                borderColor: 'background.paper',
                                                boxShadow: '0 8px 24px -6px rgb(0 0 0 / 0.35)',
                                            }}
                                        >
                                            {initial}
                                        </Avatar>
                                    </div>

                                    <div className="pt-1 sm:pt-4 min-w-0">
                                        <Typography
                                            variant="h4"
                                            component="h1"
                                            color="text.primary"
                                            className="capitalize tracking-tight wrap-break-word font-[800px]"
                                        >
                                            {user.name}
                                        </Typography>

                                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                            <Chip
                                                icon={<SchoolOutlinedIcon sx={{ fontSize: 16 }} />}
                                                label={tr('track', { name: user.track.name })}
                                                color="primary"
                                                variant="outlined"
                                                size="small"
                                            />
                                            <Chip
                                                icon={<TagIcon sx={{ fontSize: 15 }} />}
                                                label={tr('code', { code: user.code || '' })}
                                                size="small"
                                                sx={{
                                                    fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                                                    fontWeight: 600,
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {totalTasks > 0 && (
                                    <div className="sm:pt-5 shrink-0">
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/25 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-700 dark:text-sky-300 tabular-nums">
                                            {user.total_tasks_sent} / {totalTasks} · {completionRate}%
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Task completion bar */}
                            {totalTasks > 0 && (
                                <div className="mb-6">
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
                                        <div
                                            className="h-full rounded-full bg-linear-to-r from-sky-500 to-blue-500 dark:from-sky-400 dark:to-blue-400 transition-all duration-500"
                                            style={{ width: `${completionRate}%` }}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Separate stat cards — clean corners in LTR & RTL */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <StatCard
                                    label={tr('abs')}
                                    value={user.absents}
                                    icon={<EventBusyOutlinedIcon fontSize="small" />}
                                    valueClass={
                                        hasHighAbsents
                                            ? 'text-rose-600 dark:text-rose-400'
                                            : 'text-slate-900 dark:text-white'
                                    }
                                    iconBgClass={
                                        hasHighAbsents
                                            ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                            : 'bg-slate-500/10 text-slate-600 dark:text-slate-300'
                                    }
                                />
                                <StatCard
                                    label={tr('sent')}
                                    value={user.total_tasks_sent}
                                    icon={<TaskAltOutlinedIcon fontSize="small" />}
                                    valueClass="text-sky-600 dark:text-sky-400"
                                    iconBgClass="bg-sky-500/10 text-sky-600 dark:text-sky-400"
                                />
                                <StatCard
                                    label={tr('missing')}
                                    value={user.missing_tasks}
                                    icon={<AssignmentLateOutlinedIcon fontSize="small" />}
                                    valueClass={
                                        hasMissing
                                            ? 'text-amber-600 dark:text-amber-400'
                                            : 'text-emerald-600 dark:text-emerald-400'
                                    }
                                    iconBgClass={
                                        hasMissing
                                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                            : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                    }
                                />
                            </div>
                        </div>
                    </Paper>

                    {/* Tasks Section */}
                    <section>
                        <div className="flex items-center justify-between mb-4 px-1">
                            <div className="flex items-center gap-2.5">
                                <Typography variant="h6" component="h2" color="text.primary" className='font-bold'>
                                    {tr('sent')}
                                </Typography>
                                <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-slate-200/80 dark:bg-white/10 px-2 text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                                    {user.tasks?.length ?? 0}
                                </span>
                            </div>
                        </div>

                        <MemberTasks memberProfile={user} track={user.track.name} />
                    </section>
                </div>
            </div>
        </BodyM>
    );
}