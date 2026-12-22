'use client';

import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import WallpaperOutlinedIcon from '@mui/icons-material/WallpaperOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ToggleOnOutlinedIcon from '@mui/icons-material/ToggleOnOutlined';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import MailOutlineIcon from '@mui/icons-material/MailOutlined';
import StarOutlineIcon from '@mui/icons-material/StarOutlined';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Switch from '@mui/material/Switch';

import { type FormState, saveSettingsAction, type Settings } from './actions';
import FilePicker from '@/app/components/file_picker';
import { useAuthStore } from '@/app/utils/store';
import { useTranslations } from 'next-intl';
import BodyM from '@/app/components/bodyM';
import { toast } from 'sonner';
import React from 'react';

type OrganizerCanEditField = {
    key: string;
    label: string;
    icon: React.ReactNode;
};

type FormAction =
    | { type: 'UPDATE_SETTINGS'; payload: Settings }
    | { type: 'SET_SITE_IMAGE'; payload: { file: File | null; url: string | null } }
    | { type: 'SET_HERO_IMAGE'; payload: { file: File | null; url: string | null } }
    | { type: 'CLEAR_PENDING_FILES' }
    | { type: 'SET_LOADING'; payload: boolean };

function formReducer(state: FormState, action: FormAction): FormState {
    switch (action.type) {
        case 'UPDATE_SETTINGS':
            return { ...state, settings: action.payload };
        case 'SET_SITE_IMAGE':
            return { ...state, images: { ...state.images, site: action.payload } };
        case 'SET_HERO_IMAGE':
            return { ...state, images: { ...state.images, hero: action.payload } };
        case 'CLEAR_PENDING_FILES':
            return {
                ...state,
                images: {
                    site: { ...state.images.site, file: null },
                    hero: { ...state.images.hero, file: null },
                },
            };
        case 'SET_LOADING':
            return { ...state, isLoading: action.payload };
        default:
            return state;
    }
}

type SettingsSectionProps = {
    icon: React.ReactNode;
    title: string;
    caption?: string;
    badge?: React.ReactNode;
    children: React.ReactNode;
};

function SettingsSection({ icon, title, caption, badge, children }: SettingsSectionProps) {
    return (
        <section className="overflow-hidden rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#12151c] shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 dark:border-white/10 px-5 py-4 sm:px-6">
                <div className="flex items-start gap-3.5 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400">
                        {icon}
                    </div>
                    <div className="min-w-0">
                        <Typography
                            component="h2"
                            variant="subtitle1"
                            dir="auto"
                            color="text.primary"
                            className="font-bold! tracking-tight leading-snug"
                        >
                            {title}
                        </Typography>
                        {caption && (
                            <Typography
                                variant="body2"
                                dir="auto"
                                color="text.secondary"
                                className="mt-0.5 leading-relaxed"
                            >
                                {caption}
                            </Typography>
                        )}
                    </div>
                </div>
                {badge && <div className="shrink-0 pt-0.5">{badge}</div>}
            </div>

            <div className="p-5 sm:p-6">{children}</div>
        </section>
    );
}

export default function SettingsClient({ recivedSettings }: { recivedSettings: Settings }) {
    const tr = useTranslations('settingsPage');
    const isAdmin = useAuthStore((state) => state.user?.is_admin);
    const [savedSettings, setSavedSettings] = React.useState<Settings>(recivedSettings);

    const initialFormState: FormState = {
        settings: recivedSettings,
        images: {
            site: { file: null, url: null },
            hero: { file: null, url: null },
        },
        isLoading: false,
    };

    const [state, dispatch] = React.useReducer(formReducer, initialFormState);

    React.useEffect(() => {
        return () => {
            if (state.images.site.url) URL.revokeObjectURL(state.images.site.url);
            if (state.images.hero.url) URL.revokeObjectURL(state.images.hero.url);
        };
    }, [state.images.site.url, state.images.hero.url]);

    const currentFields = state.settings.organizer_can_edit ?? [];

    const handleEditFieldsChange = (field: string, checked: boolean) => {
        const newSettings: Settings = {
            ...state.settings,
            organizer_can_edit: checked
                ? (Array.from(new Set([...currentFields, field])) as Settings['organizer_can_edit'])
                : (currentFields.filter((s) => s !== field) as Settings['organizer_can_edit']),
        };
        dispatch({ type: 'UPDATE_SETTINGS', payload: newSettings });
    };

    const handleRegisterToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
        dispatch({
            type: 'UPDATE_SETTINGS',
            payload: { ...state.settings, is_register_enabled: e.target.checked },
        });
    };

    const handleSiteImage = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        dispatch({
            type: 'SET_SITE_IMAGE',
            payload: { file, url: URL.createObjectURL(file) },
        });
    };

    const handleHeroImage = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        dispatch({
            type: 'SET_HERO_IMAGE',
            payload: { file, url: URL.createObjectURL(file) },
        });
    };

    const saveSettings = () => {
        dispatch({ type: 'SET_LOADING', payload: true });

        const snapshot = state.settings;

        const submissionPromise = async () => {
            const res = await saveSettingsAction(state, isAdmin ?? false);
            if (res.success) {
                setSavedSettings(snapshot);
                dispatch({ type: 'CLEAR_PENDING_FILES' });
                return res;
            }
            return Promise.reject(res);
        };

        toast.promise(submissionPromise, {
            loading: tr('saving'),
            success: tr('saved'),
            error: tr('notSaved'),
            finally: () => dispatch({ type: 'SET_LOADING', payload: false }),
        });
    };

    const editableFields: OrganizerCanEditField[] = [
        { key: 'name', label: tr('name'), icon: <PersonOutlineIcon fontSize="small" /> },
        { key: 'status', label: tr('status'), icon: <ToggleOnOutlinedIcon fontSize="small" /> },
        { key: 'track', label: tr('track'), icon: <SchoolOutlinedIcon fontSize="small" /> },
        { key: 'bonus', label: tr('bonus'), icon: <StarOutlineIcon fontSize="small" /> },
        { key: 'email', label: tr('email'), icon: <MailOutlineIcon fontSize="small" /> },
        { key: 'phone', label: tr('phone'), icon: <PhoneOutlinedIcon fontSize="small" /> },
    ];

    const enabledCount = editableFields.filter((f) => currentFields.includes(f.key)).length;

    const baselineSorted = [...(savedSettings.organizer_can_edit ?? [])].sort().join('|');
    const currentSorted = [...currentFields].sort().join('|');
    const hasChanges =
        Boolean(state.images.site.file) ||
        Boolean(state.images.hero.file) ||
        Boolean(state.settings.is_register_enabled) !== Boolean(savedSettings.is_register_enabled) ||
        baselineSorted !== currentSorted;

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

                <div className="relative mx-auto flex max-w-4xl flex-col gap-6">
                    {/* Page Header */}
                    <div className="flex items-start gap-3.5 px-1">
                        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400">
                            <SettingsOutlinedIcon fontSize="small" />
                        </span>
                        <div className="min-w-0">
                            <h1
                                dir="auto"
                                className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white"
                            >
                                {tr('settings')}
                            </h1>
                            <p
                                dir="auto"
                                className="mt-1 text-sm text-slate-600 dark:text-slate-400"
                            >
                                {tr('settingsDesc')}
                            </p>
                        </div>
                    </div>

                    {/* Admin Access Section */}
                    {isAdmin && (
                        <SettingsSection
                            icon={<AdminPanelSettingsOutlinedIcon fontSize="small" />}
                            title={tr('access')}
                        >
                            <label
                                className={`flex cursor-pointer select-none items-center justify-between gap-4 rounded-xl border p-4 transition-colors ${
                                    state.settings.is_register_enabled
                                        ? 'border-sky-400/50 bg-sky-50/70 dark:border-sky-400/35 dark:bg-sky-500/10'
                                        : 'border-slate-200/80 bg-slate-50/70 hover:border-slate-300 dark:border-white/10 dark:bg-white/2 dark:hover:border-white/20'
                                }`}
                            >
                                <span
                                    dir="auto"
                                    className="text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-white"
                                >
                                    {tr('memberCan')}
                                </span>
                                <Switch
                                    color="primary"
                                    checked={Boolean(state.settings.is_register_enabled)}
                                    onChange={handleRegisterToggle}
                                />
                            </label>
                        </SettingsSection>
                    )}

                    {/* Organizer Permissions */}
                    <SettingsSection
                        icon={<TuneOutlinedIcon fontSize="small" />}
                        title={tr('orgEdit')}
                        caption={tr('orgEditDesc')}
                        badge={
                            <span className="inline-flex h-6 items-center rounded-full bg-slate-200/80 dark:bg-white/10 px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                                {enabledCount} / {editableFields.length}
                            </span>
                        }
                    >
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {editableFields.map((field) => {
                                const isChecked = currentFields.includes(field.key);
                                return (
                                    <label
                                        key={field.key}
                                        className={`flex cursor-pointer select-none items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
                                            isChecked
                                                ? 'border-sky-400/50 bg-sky-50/70 dark:border-sky-400/35 dark:bg-sky-500/10'
                                                : 'border-slate-200/80 bg-slate-50/70 hover:border-slate-300 dark:border-white/10 dark:bg-white/2 dark:hover:border-white/20'
                                        }`}
                                    >
                                        <span className="flex items-center gap-2.5 min-w-0">
                                            <span
                                                className={`shrink-0 transition-colors ${
                                                    isChecked
                                                        ? 'text-sky-600 dark:text-sky-400'
                                                        : 'text-slate-400 dark:text-slate-500'
                                                }`}
                                            >
                                                {field.icon}
                                            </span>
                                            <span
                                                dir="auto"
                                                className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100"
                                            >
                                                {field.label}
                                            </span>
                                        </span>

                                        <Switch
                                            size="small"
                                            color="primary"
                                            checked={isChecked}
                                            onChange={(e) =>
                                                handleEditFieldsChange(field.key, e.target.checked)
                                            }
                                        />
                                    </label>
                                );
                            })}
                        </div>
                    </SettingsSection>

                    {/* Branding Assets */}
                    <SettingsSection
                        icon={<PaletteOutlinedIcon fontSize="small" />}
                        title={tr('branding')}
                    >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="flex flex-col gap-2.5">
                                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                                    <ImageOutlinedIcon
                                        sx={{ fontSize: 18 }}
                                        className="text-sky-600 dark:text-sky-400"
                                    />
                                    <span>{tr('logo')}</span>
                                </div>
                                <FilePicker
                                    accept="image/png,image/jpg,image/jpeg,image/ico,image/webp"
                                    onChange={handleSiteImage}
                                    preview={state.images.site.url || state.settings.site_image}
                                />
                            </div>

                            <div className="flex flex-col gap-2.5">
                                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                                    <WallpaperOutlinedIcon
                                        sx={{ fontSize: 18 }}
                                        className="text-sky-600 dark:text-sky-400"
                                    />
                                    <span>{tr('hero')}</span>
                                </div>
                                <FilePicker
                                    accept="image/png,image/jpg,image/jpeg,image/webp"
                                    onChange={handleHeroImage}
                                    preview={state.images.hero.url || state.settings.hero_image}
                                />
                            </div>
                        </div>
                    </SettingsSection>

                    {/* Action Bar */}
                    <div className="flex items-center justify-end rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-[#12151c]/90 backdrop-blur-md px-5 py-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)] dark:shadow-none">
                        <Button
                            onClick={saveSettings}
                            disabled={state.isLoading || !hasChanges}
                            variant="contained"
                            size="large"
                            startIcon={
                                state.isLoading ? (
                                    <CircularProgress size={18} color="inherit" />
                                ) : (
                                    <SaveRoundedIcon fontSize="small" />
                                )
                            }
                            sx={{
                                px: 4,
                                py: 1.25,
                                borderRadius: 2.5,
                                fontWeight: 700,
                                textTransform: 'none',
                                boxShadow: 'none',
                                '&:hover': { boxShadow: 'none' },
                            }}
                        >
                            {state.isLoading ? tr('saving') : tr('save')}
                        </Button>
                    </div>
                </div>
            </div>
        </BodyM>
    );
}