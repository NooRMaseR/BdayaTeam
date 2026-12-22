import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import Typography from "@mui/material/Typography";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";

import NavigationCard from "../../components/navigation_card";
import { fetchSiteImage } from "@/app/utils/gql_applolo";
import { fetchTracks } from "../../utils/api.server";
import BodyM from "@/app/components/bodyM";
import { Link } from "@/i18n/navigation";
import { AdminCard } from "./admin_card";
import ResetAll from "./reset_all";

export async function generateMetadata(): Promise<Metadata> {
    const [tr, res] = await Promise.all([
        getTranslations("organizerPage"),
        fetchSiteImage(),
    ]);
    const site = res.data.allSettings?.siteImage;

    return {
        title: tr("metaTitle"),
        description: tr("metaDesc"),
        keywords: tr("metaKeys"),
        openGraph: {
            title: tr("metaTitle"),
            description: tr("metaDesc"),
            images: site ? [`${process.env.NEXT_PUBLIC_MEDIA_URL}${site}`] : undefined,
        },
    };
}

export default async function OrganizerPage({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const [tr, tracks, { locale }] = await Promise.all([
        getTranslations("organizerPage"),
        fetchTracks(),
        params,
    ]);

    const trackList = tracks.data ?? [];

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

                <div className="relative mx-auto flex max-w-5xl flex-col gap-8">
                    {/* Page Header */}
                    <div className="flex items-center gap-3 px-1">
                        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400">
                            <LayersOutlinedIcon fontSize="small" />
                        </span>
                        <div className="flex items-center gap-2.5 min-w-0">
                            <h1
                                dir="auto"
                                className="truncate text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white"
                            >
                                {tr("metaTitle")}
                            </h1>
                            <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-slate-200/80 dark:bg-white/10 px-2 text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                                {trackList.length}
                            </span>
                        </div>
                    </div>

                    {/* Track Image Cards */}
                    {trackList.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                            {trackList.map((track) => (
                                <NavigationCard
                                    key={track.id}
                                    fullWidth
                                    url={`organizer/${track.slug}`}
                                    title={track.name}
                                    desc={
                                        locale === "ar"
                                            ? track.ar_description
                                            : track.en_description
                                    }
                                    imageUrl={
                                        track.image
                                            ? `${process.env.NEXT_PUBLIC_MEDIA_URL}/${track.image}`
                                            : undefined
                                    }
                                />
                            ))}
                        </div>
                    )}

                    {/* Actions & Settings Section (separated from tall image cards) */}
                    <div
                        className={
                            trackList.length > 0
                                ? "border-t border-slate-200/80 dark:border-white/10 pt-8"
                                : ""
                        }
                    >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
                            <Link
                                href="organizer/add-track"
                                className="group flex h-full min-h-32 w-full flex-col items-start justify-start rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white/50 dark:bg-white/2 p-5 text-start transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-sky-500/70 dark:hover:border-sky-400/50 hover:bg-sky-50/70 dark:hover:bg-sky-500/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-100 dark:focus-visible:ring-offset-[#0b0d12]"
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
                                    className="font-bold! tracking-tight leading-snug"
                                >
                                    {tr("add")}
                                </Typography>
                            </Link>

                            <NavigationCard
                                fullWidth
                                url="organizer/settings"
                                title={tr("settings")}
                                desc={tr("settingsDesc")}
                                icon={<SettingsOutlinedIcon fontSize="small" />}
                            />

                            <AdminCard />
                            <ResetAll />
                        </div>
                    </div>
                </div>
            </div>
        </BodyM>
    );
}