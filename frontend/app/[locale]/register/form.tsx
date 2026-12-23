'use client';

import LocationSearchingOutlinedIcon from '@mui/icons-material/LocationSearchingOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import AssignmentIndOutlinedIcon from '@mui/icons-material/AssignmentIndOutlined';
import HowToRegOutlinedIcon from '@mui/icons-material/HowToRegOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import CircularProgress from '@mui/material/CircularProgress';
import InputAdornment from '@mui/material/InputAdornment';
import FormHelperText from '@mui/material/FormHelperText';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Button from '@mui/material/Button';

import { useAuthStore, useSettingsStore } from '../../utils/store';
import LocaledTextField from '@/app/components/localed_textField';
import type { components } from '../../generated/api_types';
import { Controller, useForm } from 'react-hook-form';
import { formatTime } from '../../utils/api.client';
import { Link, useRouter } from '@/i18n/navigation';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { registerAction } from './actions';
import { toast } from 'sonner';
import Image from 'next/image';

type RegisterFormProps = {
  tracks: components['schemas']['TrackNameOnlyMSGSerializer'][];
  canRegister?: boolean | null;
};

type SendRegister = components['schemas']['RegisterRequestMSG'];

export default function RegisterForm({ tracks, canRegister = false }: RegisterFormProps) {
  const {
    control,
    handleSubmit,
    register,
    setError,
    formState: { errors },
  } = useForm<SendRegister>({
    defaultValues: {
      phone_number: '+20',
      request_track_id: '' as unknown as number,
    },
  });

  const siteImage = useSettingsStore((state) => state.site_image);
  const setCredentials = useAuthStore((state) => state.setCredentials);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const tr = useTranslations('registerPage');
  const router = useRouter();

  const onSubmit = async (data: SendRegister) => {
    setIsLoading(true);

    const submitRegister = async () => {
      const editedData: SendRegister = {
        ...data,
        collage_code: data.collage_code.toUpperCase(),
        phone_number: data.phone_number.startsWith('+2')
          ? data.phone_number
          : `+2${data.phone_number}`,
      };

      const res = await registerAction(editedData);

      if (res.success) {
        setCredentials({
          isLoading: false,
          isAuthed: true,
          user: {
            username: res.data.name,
            role: 'member',
            track: res.data.track,
            is_admin: false,
          },
        });
        router.replace(`/member/${res.data.track?.slug}`);
        return res.data;
      }

      if (res.status === 422 && typeof res.error.detail[0] !== 'string') {
        for (let i = 0; i < res.error.detail.length; i++) {
          const errorObj = res.error.detail[i];
          if (typeof errorObj !== 'string') {
            const [field, errorMsg] = errorObj.msg.split(': ', 2);
            setError(field.split('.')[1] as keyof SendRegister, {
              message: errorMsg,
            });
          }
        }
      } else if (res.status === 400 && res.error) {
        Object.entries(res.error).forEach(([key, val]) => {
          const fieldKey = key === 'phone' ? 'phone_number' : key;
          setError(fieldKey as keyof SendRegister, {
            message: val as unknown as string,
          });
        });
      } else if (res.status === 429) {
        const time = formatTime(res.retryAfter ?? 0);
        toast.warning(
          tr('blocked', { duration: time.duration, unit: tr(time.unit) }),
          { duration: 5000 }
        );
      }

      return Promise.reject();
    };

    toast.promise(submitRegister(), {
      loading: tr('loading'),
      success: (validated) =>
        validated ? tr('welcome', { username: validated.name }) : 'no name detected',
      error: tr('wrong'),
      finally() {
        setIsLoading(false);
      },
    });
  };

  useEffect(() => {
    if (errors?.request_track_id && errors.request_track_id.type === 'required') {
      toast.warning(tr('selTrack'));
    }
  }, [errors?.request_track_id, tr]);

  return (
    <div className="relative flex min-h-svh w-full items-center justify-center overflow-x-clip bg-slate-100/80 dark:bg-[#0b0d12] px-4 pt-24 pb-10">
      {/* Subtle ambient top glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-105 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(56,189,248,0.16),transparent_70%)] dark:bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(144,202,249,0.1),transparent_70%)]"
      />

      {/* Subtle faded dot texture */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(15,23,42,0.07)_1px,transparent_1px)] dark:bg-[radial-gradient(rgba(255,255,255,0.045)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
      />

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="relative flex w-full max-w-md flex-col gap-5 overflow-hidden rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#12151c] p-6 sm:p-8 shadow-[0_10px_30px_rgba(15,23,42,0.08)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
      >
        {/* Header / Logo */}
        <div className="flex flex-col items-center gap-3 text-center">
          {siteImage && (
            <div className="inline-flex items-center justify-center rounded-xl bg-[#505058] px-4 py-2 dark:bg-transparent dark:p-0">
              <Image
                src={siteImage}
                alt="Team Bdaya"
                width={140}
                height={44}
                loading="eager"
                unoptimized={process.env.NEXT_PUBLIC_UNOPTIMIZED === 'true'}
                className="h-auto w-32 sm:w-36 object-contain"
              />
            </div>
          )}

          <h1
            dir="auto"
            className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white"
          >
            {tr('register')}
          </h1>
        </div>

        {!canRegister ? (
          <div className="my-2 flex flex-col items-center gap-3 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/25 p-6 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400">
              <LockOutlinedIcon fontSize="small" />
            </span>
            <p
              dir="auto"
              className="text-base font-bold text-rose-700 dark:text-rose-300"
            >
              {tr('regClosed')}
            </p>
            <Link
              href="login"
              className="mt-1 text-sm font-semibold text-sky-600 dark:text-sky-400 hover:underline"
            >
              {tr('haveAcc')}
            </Link>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-4">
              <LocaledTextField
                {...register('email', {
                  required: true,
                  pattern: {
                    value: /^[A-Z0-9._-]+@gmail\.com$/i,
                    message: tr('invalidGmail'),
                  },
                })}
                variant="outlined"
                type="email"
                inputMode="email"
                autoComplete="email"
                label={tr('email')}
                error={!!errors.email}
                helperText={errors?.email?.message}
                fullWidth
                required
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <EmailOutlinedIcon
                          fontSize="small"
                          className="text-slate-400 dark:text-slate-500"
                        />
                      </InputAdornment>
                    ),
                  },
                }}
              />

              <LocaledTextField
                {...register('name', { required: true })}
                variant="outlined"
                autoComplete="name"
                label={tr('name')}
                error={!!errors.name}
                helperText={errors?.name?.message}
                fullWidth
                required
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <PersonOutlineOutlinedIcon
                          fontSize="small"
                          className="text-slate-400 dark:text-slate-500"
                        />
                      </InputAdornment>
                    ),
                  },
                }}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <LocaledTextField
                  {...register('collage_code', {
                    required: true,
                    pattern: {
                      value: /^[MCAE]\d+$/i,
                      message: 'invalid collage code',
                    },
                  })}
                  variant="outlined"
                  label={tr('collage')}
                  fullWidth
                  required
                  error={!!errors.collage_code}
                  helperText={errors?.collage_code?.message}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <AssignmentIndOutlinedIcon
                            fontSize="small"
                            className="text-slate-400 dark:text-slate-500"
                          />
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                <LocaledTextField
                  {...register('phone_number', { required: true })}
                  variant="outlined"
                  inputMode="tel"
                  type="tel"
                  label={tr('phone')}
                  fullWidth
                  error={!!errors.phone_number}
                  helperText={errors?.phone_number?.message}
                  required
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <PhoneOutlinedIcon
                            fontSize="small"
                            className="text-slate-400 dark:text-slate-500"
                          />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              </div>

              <Controller
                name="request_track_id"
                control={control}
                rules={{ required: true }}
                render={({ field }) => (
                  <FormControl
                    fullWidth
                    variant="outlined"
                    error={!!errors.request_track_id}
                    required
                  >
                    <InputLabel id="track-label">{tr('track')}</InputLabel>
                    <Select
                      {...field}
                      id="track"
                      labelId="track-label"
                      label={tr('track')}
                      startAdornment={
                        <InputAdornment position="start">
                          <LocationSearchingOutlinedIcon
                            fontSize="small"
                            className="text-slate-400 dark:text-slate-500"
                          />
                        </InputAdornment>
                      }
                    >
                      {tracks.map((track) => (
                        <MenuItem value={track.id} key={track.id}>
                          {track.name}
                        </MenuItem>
                      ))}
                    </Select>
                    {errors.request_track_id?.message && (
                      <FormHelperText>
                        {errors.request_track_id.message}
                      </FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </div>

            <Button
              type="submit"
              fullWidth
              variant="contained"
              size="large"
              disabled={isLoading}
              startIcon={
                isLoading ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <HowToRegOutlinedIcon fontSize="small" />
                )
              }
              sx={{
                mt: 0.5,
                py: 1.35,
                borderRadius: 2.5,
                fontWeight: 700,
                textTransform: 'none',
                boxShadow: 'none',
                '&:hover': { boxShadow: 'none' },
              }}
            >
              {isLoading ? tr('loading') : tr('register')}
            </Button>

            <div className="border-t border-slate-200/80 dark:border-white/10 pt-4 text-center">
              <Link
                href="login"
                className="text-sm font-semibold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 hover:underline transition-colors"
              >
                {tr('haveAcc')}
              </Link>
            </div>
          </>
        )}
      </form>
    </div>
  );
}