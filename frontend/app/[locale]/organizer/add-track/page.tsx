'use client';

import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CircularProgress from '@mui/material/CircularProgress';
import FormHelperText from '@mui/material/FormHelperText';
import Button from '@mui/material/Button';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import LocaledTextField from '@/app/components/localed_textField';
import { addTrackAction, type TrackCreate } from './actions';
import FilePicker from '@/app/components/file_picker';
import BodyM from '@/app/components/bodyM';

const VALID_FIELDS = [
    'name',
    'en_description',
    'ar_description',
    'prefix',
    'image',
] as const;

export default function AddTrackPage() {
    const {
        register,
        handleSubmit,
        setError,
        clearErrors,
        reset,
        formState: { errors },
    } = useForm<TrackCreate>();

    const [trackPreviewImage, setTrackPreviewImage] = useState<string | null>(null);
    const [trackFormImage, setTrackFormImage] = useState<File | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [pickerKey, setPickerKey] = useState<number>(0);
    const tr = useTranslations('createTrackPage');

    useEffect(() => {
        return () => {
            if (trackPreviewImage) URL.revokeObjectURL(trackPreviewImage);
        };
    }, [trackPreviewImage]);

    const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setTrackFormImage(file);
        setTrackPreviewImage(URL.createObjectURL(file));
        clearErrors('image');
    };

    const onSubmit = (data: TrackCreate) => {
        setIsLoading(true);

        toast.promise(
            async () => {
                const res = await addTrackAction(data, trackFormImage as unknown as string);

                if (res.success) {
                    reset({
                        name: '',
                        en_description: '',
                        ar_description: '',
                        prefix: '',
                    });
                    setTrackFormImage(null);
                    setTrackPreviewImage(null);
                    setPickerKey((k) => k + 1);
                    return data.name;
                }

                if (res.status === 400) {
                    Object.entries(res.error || {}).forEach(([rawKey, rawValue]) => {
                        const key = rawKey as keyof TrackCreate;
                        const value = rawValue as unknown as string;

                        if ((VALID_FIELDS as readonly string[]).includes(key)) {
                            setError(key, { message: value });
                        } else {
                            toast.error(key, { description: value });
                        }
                    });
                }

                return Promise.reject(res.error);
            },
            {
                loading: tr('creating'),
                success: (track) => tr('success', { track }),
                error: tr('error'),
                finally() {
                    setIsLoading(false);
                },
            }
        );
    };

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

                <div className="relative mx-auto flex max-w-3xl flex-col gap-6">
                    {/* Page Header */}
                    <div className="flex items-start gap-3.5 px-1">
                        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400">
                            <LayersOutlinedIcon fontSize="small" />
                        </span>
                        <div className="min-w-0">
                            <h1
                                dir="auto"
                                className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white"
                            >
                                {tr('enterDetails')}
                            </h1>
                            <p
                                dir="auto"
                                className="mt-1 text-sm text-slate-600 dark:text-slate-400"
                            >
                                {tr('enterDesc')}
                            </p>
                        </div>
                    </div>

                    {/* Form Card */}
                    <form
                        onSubmit={handleSubmit(onSubmit)}
                        className="overflow-hidden rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#12151c] shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none"
                    >
                        {/* Media Upload Band */}
                        <div className="flex flex-col items-center border-b border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/2 p-5 sm:p-6">
                            <div className="w-full max-w-md">
                                <FilePicker
                                    key={pickerKey}
                                    accept="image/png,image/webp,image/jpeg,image/jpg,image/ico"
                                    preview={trackPreviewImage}
                                    onChange={handleImage}
                                    required
                                />
                            </div>
                            {errors.image?.message && (
                                <FormHelperText error className="mt-2! text-center!">
                                    {errors.image.message}
                                </FormHelperText>
                            )}
                        </div>

                        {/* Track Fields */}
                        <div className="flex flex-col gap-5 p-5 sm:p-6">
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
                                <div className="sm:col-span-3">
                                    <LocaledTextField
                                        label={tr('name')}
                                        {...register('name', {
                                            required: true,
                                        })}
                                        required
                                        fullWidth
                                        error={!!errors.name}
                                        helperText={errors.name?.message}
                                    />
                                </div>

                                <div className="sm:col-span-1">
                                    <LocaledTextField
                                        label={tr('pre')}
                                        {...register('prefix', {
                                            required: true,
                                            pattern: {
                                                value: /^[A-Za-z\u0621-\u064A\s\-_]+$/,
                                                message: tr('err_invalid_letters'),
                                            },
                                            maxLength: {
                                                value: 2,
                                                message: tr('err_max_pre'),
                                            },
                                        })}
                                        required
                                        fullWidth
                                        error={!!errors.prefix}
                                        helperText={errors.prefix?.message}
                                    />
                                </div>
                            </div>

                            <LocaledTextField
                                label={tr('en_desc')}
                                {...register('en_description', { required: true })}
                                required
                                minRows={3}
                                multiline
                                fullWidth
                                error={!!errors.en_description}
                                helperText={errors.en_description?.message}
                            />

                            <LocaledTextField
                                label={tr('ar_desc')}
                                {...register('ar_description', { required: true })}
                                required
                                minRows={3}
                                multiline
                                fullWidth
                                error={!!errors.ar_description}
                                helperText={errors.ar_description?.message}
                            />
                        </div>

                        {/* Footer Action Row */}
                        <div className="flex items-center justify-end border-t border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/2 px-5 py-4 sm:px-6">
                            <Button
                                type="submit"
                                variant="contained"
                                size="large"
                                disabled={isLoading}
                                startIcon={
                                    isLoading ? (
                                        <CircularProgress size={18} color="inherit" />
                                    ) : (
                                        <AddRoundedIcon fontSize="small" />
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
                                {isLoading ? tr('creating') : tr('create')}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </BodyM>
    );
}