import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';

import AskNotificationButton from '@/app/components/notification_button';
import { serverGraphQL, fetchSiteImage } from '@/app/utils/gql_applolo';
import type { Get_Member_CodeQuery } from '@/app/generated/graphql';
import { GET_MEMBER_CODE } from '@/app/utils/graphql_helpers';
import NavigationCard from '@/app/components/navigation_card';
import BodyM from '@/app/components/bodyM';

export async function generateMetadata(): Promise<Metadata> {
    const [tr, res] = await Promise.all([
        getTranslations('membersPage'),
        fetchSiteImage(),
    ]);
    const site = res.data.allSettings?.siteImage;

    return {
        title: tr('metaTitle'),
        description: tr('metaDesc'),
        keywords: tr('metaKeys'),
        openGraph: {
            title: tr('metaTitle'),
            description: tr('metaDesc'),
            images: site ? [`${process.env.NEXT_PUBLIC_MEDIA_URL}${site}`] : undefined,
        },
    };
}

export type ParamsProps = {
    params: Promise<{ trackName: string }>;
};

export default async function MemberTrackPage({ params }: ParamsProps) {
    const [tr, paramsPromise, codeRes] = await Promise.all([
        getTranslations('membersPage'),
        params,
        serverGraphQL<Get_Member_CodeQuery>(GET_MEMBER_CODE),
    ]);

    const rawTrack = paramsPromise.trackName;
    const trackName = rawTrack.replaceAll('%20', ' ');
    const displayName = rawTrack;
    const memberCode = codeRes.data.member?.code;

    return (
        <BodyM>
            <div className="relative min-h-[calc(100svh-4rem)] w-full overflow-x-clip px-4 py-8 sm:py-10">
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
                    {/* Notification Banner constrained to container width */}
                    <AskNotificationButton />

                    {/* Page Header */}
                    <div className="flex items-center gap-3 px-1">
                        <span className="inline-flex h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-sky-500/20 bg-sky-500/10 px-2 font-mono text-sm font-bold uppercase text-sky-700 dark:text-sky-300">
                            {displayName.slice(0, 2)}
                        </span>
                        <h1
                            dir="auto"
                            className="truncate text-2xl sm:text-3xl font-extrabold tracking-tight capitalize text-slate-900 dark:text-white"
                        >
                            {displayName}
                        </h1>
                    </div>

                    {/* Balanced 2-column grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
                        <NavigationCard
                            fullWidth
                            url={`/profile/${memberCode}`}
                            title={tr('profile')}
                            desc={tr('profileDesc')}
                            icon={<PersonOutlineIcon fontSize="small" />}
                        />
                        <NavigationCard
                            fullWidth
                            url={`${trackName}/tasks`}
                            title={tr('tasks')}
                            desc={tr('tasksDesc')}
                            icon={<AssignmentOutlinedIcon fontSize="small" />}
                        />
                        <NavigationCard
                            fullWidth
                            url={`${trackName}/material`}
                            title={tr('materials')}
                            desc={tr('materialsDesc')}
                            icon={<FolderOpenOutlinedIcon fontSize="small" />}
                        />
                    </div>
                </div>
            </div>
        </BodyM>
    );
}