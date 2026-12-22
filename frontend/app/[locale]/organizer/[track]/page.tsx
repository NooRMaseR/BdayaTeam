import PersonRemoveOutlinedIcon from "@mui/icons-material/PersonRemoveOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";

import type { Get_Track_ImageQuery } from "@/app/generated/graphql";
import NavigationCard from "@/app/components/navigation_card";
import { GET_TRACK_IMAGE } from "@/app/utils/graphql_helpers";
import { serverGraphQL } from "@/app/utils/gql_applolo";
import BodyM from "@/app/components/bodyM";
import DeleteTrack from "./delete-track";

type Props = {
    params: Promise<{ track: string }>;
};

function decodeTrackLabel(raw: string) {
    try {
        return decodeURIComponent(raw);
    } catch {
        return raw.replaceAll("%20", " ");
    }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { track } = await params;
    const readableTrack = track.replaceAll("%20", " ");

    const trackRes = await serverGraphQL<Get_Track_ImageQuery>(GET_TRACK_IMAGE, {
        track: readableTrack,
    });
    const image = trackRes.success ? trackRes.data.track?.image : undefined;
    const imageUrl = image
        ? `${process.env.NEXT_PUBLIC_MEDIA_URL}${image}`
        : undefined;

    return {
        title: `Track ${readableTrack}`,
        description: `Manage members, attendance, and days for the ${readableTrack} track.`,
        openGraph: {
            title: `Organizer: ${readableTrack} Track`,
            description: `Manage ${readableTrack} track members and attendance.`,
            images: imageUrl ? [imageUrl] : undefined,
        },
    };
}

export default async function OrganizerTrackPage({ params }: Props) {
    const [{ track }, tr] = await Promise.all([
        params,
        getTranslations("trackPage"),
    ]);
    const readableTrack = track.replaceAll("%20", " ");
    const displayName = decodeTrackLabel(track);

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

                    {/* Balanced 3-column navigation grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                        <NavigationCard
                            fullWidth
                            url={`${track}/members`}
                            title={tr("members")}
                            desc={tr("membersDesc")}
                            icon={<GroupOutlinedIcon fontSize="small" />}
                        />
                        <NavigationCard
                            fullWidth
                            url={`${track}/members-fired`}
                            title={tr("membersF")}
                            desc={tr("membersFDesc")}
                            icon={<PersonRemoveOutlinedIcon fontSize="small" />}
                        />
                        <NavigationCard
                            fullWidth
                            url={`${track}/days`}
                            title={tr("days")}
                            desc={tr("daysDesc")}
                            icon={<CalendarMonthOutlinedIcon fontSize="small" />}
                        />
                    </div>

                    {/* Destructive action separated from regular navigation */}
                    <div className="border-t border-slate-200/80 dark:border-white/10 pt-6">
                        <DeleteTrack name={readableTrack} />
                    </div>
                </div>
            </div>
        </BodyM>
    );
}