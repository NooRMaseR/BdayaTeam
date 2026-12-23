'use client';

import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import LoginRoundedIcon from '@mui/icons-material/LoginRounded';
import CircularProgress from '@mui/material/CircularProgress';
import Button from '@mui/material/Button';

import { loginAction, type GetLogIn, type SendLogIn } from './actions';
import { useAuthStore, useSettingsStore } from '../../utils/store';
import LocaledTextField from '@/app/components/localed_textField';
import PasswordField from '../../components/password';
import { formatTime } from '../../utils/api.client';
import { Link, useRouter } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import { toast } from 'sonner';
import Image from 'next/image';

export default function LogInForm() {
  const {
    handleSubmit,
    register,
    formState: { errors },
  } = useForm<SendLogIn>();
  const siteImage = useSettingsStore((state) => state.site_image);
  const setCredentials = useAuthStore((state) => state.setCredentials);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const tr = useTranslations('loginPage');
  const router = useRouter();

  const onSubmit = async (data: SendLogIn) => {
    setIsLoading(true);
    const loginSubmit = async () => {
      const result = await loginAction(data);

      if (result.success) {
        return result.data;
      }

      if (result.status === 429) {
        const time = formatTime(result.retryAfter || 0);
        toast.warning(
          tr('blocked', { duration: time.duration, unit: tr(time.unit) }),
          { duration: 5000 }
        );
      }
      return Promise.reject(result.error);
    };

    toast.promise<GetLogIn>(loginSubmit(), {
      loading: tr('loading'),
      success(data) {
        setCredentials({ isLoading: false, isAuthed: true, user: data });
        switch (data.role) {
          case 'organizer':
            router.replace(`/${data.role}`);
            break;

          default:
            router.replace(`/${data.role}/${data.track?.slug}`);
            break;
        }
        return tr('welcome', { username: data.username });
      },
      error: tr('invalid'),
      finally() {
        setIsLoading(false);
      },
    });
  };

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
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-xl bg-[#505058] px-4 py-2 dark:bg-transparent dark:p-0"
            >
              <Image
                src={siteImage}
                alt="Team Bdaya"
                width={140}
                height={44}
                loading="eager"
                unoptimized={process.env.NEXT_PUBLIC_UNOPTIMIZED === 'true'}
                className="h-auto w-32 sm:w-36 object-contain"
              />
            </Link>
          )}

          <h1
            dir="auto"
            className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white"
          >
            {tr('login')}
          </h1>
        </div>

        {/* Fields */}
        <div className="flex flex-col gap-4">
          <div className="flex w-full items-center gap-3">
            <EmailOutlinedIcon
              fontSize="small"
              className="shrink-0 text-slate-400 dark:text-slate-500"
            />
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
              helperText={errors.email?.message}
              fullWidth
              required
            />
          </div>

          <div className="flex w-full items-center gap-3">
            <LockOutlinedIcon
              fontSize="small"
              className="shrink-0 text-slate-400 dark:text-slate-500"
            />
            <PasswordField
              {...register('password', {
                required: true,
                minLength: {
                  value: 8,
                  message: tr('invalidLength'),
                },
              })}
              variant="outlined"
              error={!!errors.password}
              helperText={errors.password?.message}
              fullWidth
            />
          </div>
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
              <LoginRoundedIcon fontSize="small" />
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
          {isLoading ? tr('loading') : tr('login')}
        </Button>

        <div className="border-t border-slate-200/80 dark:border-white/10 pt-4 text-center">
          <Link
            href="register"
            className="text-sm font-semibold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 hover:underline transition-colors"
          >
            {tr('noAcc')}
          </Link>
        </div>
      </form>
    </div>
  );
}