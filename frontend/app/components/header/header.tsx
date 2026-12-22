"use client";

import DialogContentText from '@mui/material/DialogContentText';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Dialog from '@mui/material/Dialog';

import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Toolbar from '@mui/material/Toolbar';
import AppBar from '@mui/material/AppBar';
import Drawer from '@mui/material/Drawer';
import Button from '@mui/material/Button';
import Box from '@mui/material/Box';

import { useAuthStore, useSettingsStore } from '@/app/utils/store';
import { logoutAction, unsubscribeAction } from './actions';
import { Link, useRouter } from '@/i18n/navigation';
import LanguageSwitcher from '../language_switcher';
import { getHomeUrl } from '../../utils/api.client';
import { useTranslations } from 'next-intl';
import ThemeSwitcher from '../themeSwitcher';
import { useState } from 'react';
import Image from 'next/image';

type LogoutDialogProps = {
  open: boolean;
  onSuccess: () => Promise<void>;
  onClose: () => void;
};

function LogoutDialog({ open, onSuccess, onClose }: LogoutDialogProps) {
  const tr = useTranslations('header');
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);

  const onLogoutClick = async () => {
    setIsLoggingOut(true);
    try {
      await onSuccess();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const onCancelClick = () => {
    if (isLoggingOut) return;
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onCancelClick}
      maxWidth="xs"
      fullWidth
      slotProps={{
        backdrop: {
          sx: {
            bgcolor: 'rgba(5, 7, 12, 0.72)',
            backdropFilter: 'blur(4px)',
          },
        },
        paper: {
          elevation: 0,
          className:
            'rounded-2xl! border border-slate-200 dark:border-white/10 bg-white! dark:bg-[#12151c]! shadow-2xl!',
        },
      }}
    >
      <DialogTitle className="flex items-center gap-3 pb-2 pt-6 px-6">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
          <LogoutRoundedIcon fontSize="small" />
        </span>
        <span className="font-bold text-slate-900 dark:text-white">
          {tr('logout')} {tr('?')}
        </span>
      </DialogTitle>

      <DialogContent className="px-6 pb-2">
        <DialogContentText className="text-slate-600! dark:text-slate-400!">
          {tr('logoutConf')}
        </DialogContentText>
      </DialogContent>

      <DialogActions className="px-6 py-5 gap-2.5">
        <Button
          variant="outlined"
          onClick={onCancelClick}
          disabled={isLoggingOut}
          className="rounded-xl! border-slate-300! dark:border-white/15! text-slate-700! dark:text-slate-200! normal-case! font-semibold! px-4!"
        >
          {tr('cancel')}
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={onLogoutClick}
          loading={isLoggingOut}
          sx={{
            borderRadius: '0.75rem',
            textTransform: 'none',
            fontWeight: 700,
            px: 2.5,
            boxShadow: 'none',
            '&:hover': { boxShadow: 'none' },
          }}
        >
          {tr('logout')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

async function performSecureLogout() {
  try {
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      const registration = await navigator.serviceWorker.getRegistration();

      if (!registration) {
        console.warn('No active service worker found. Skipping push cleanup.');
        return;
      }

      const subscription = await registration.pushManager.getSubscription();

      if (subscription) {
        await unsubscribeAction(subscription.endpoint);
        await subscription.unsubscribe();
      }
    }
  } catch (error) {
    console.error('Failed to clean up push notifications on logout:', error);
  }
}

export default function Header() {
  const isAuthed = useAuthStore((state) => state.isAuthed);
  const user = useAuthStore((state) => state.user);
  const site_image = useSettingsStore((state) => state.site_image);
  const logout = useAuthStore((state) => state.logout);

  const [dlgOpen, setDlgOpen] = useState<boolean>(false);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);

  const tr = useTranslations('header');
  const url = getHomeUrl(user);
  const router = useRouter();

  const openDrawer = () => setDrawerOpen(true);
  const closeDrawer = () => setDrawerOpen(false);

  const openLogoutConf = () => {
    closeDrawer();
    setDlgOpen(true);
  };
  const closeLogoutConf = () => setDlgOpen(false);

  const logoutF = async () => {
    await performSecureLogout();
    const res = await logoutAction();
    if (res.success) {
      logout();
      closeLogoutConf();
      router.replace('/login');
    } else {
      closeLogoutConf();
    }
  };

  return (
    <>
      <LogoutDialog open={dlgOpen} onSuccess={logoutF} onClose={closeLogoutConf} />

      <AppBar
        position="fixed"
        elevation={0}
        className="color-trans bg-(--team-color)/95! dark:bg-[#0b0d12]/80! backdrop-blur-md border-b border-white/15 dark:border-white/10"
        sx={{ backgroundImage: 'none' }}
      >
        <Toolbar
          component="nav"
          className="max-w-7xl mx-auto w-full min-h-16! px-4 sm:px-6 flex items-center justify-between gap-4"
        >
          {/* Brand Logo */}
          <Link
            href="/"
            className="shrink-0 flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 dark:focus-visible:ring-sky-400/60"
          >
            {site_image ? (
              <Box className="relative h-11 w-28 sm:h-12 sm:w-32">
                <Image
                  src={site_image}
                  alt="Team Bdaya"
                  loading="eager"
                  fill
                  sizes="128px"
                  unoptimized={process.env.NEXT_PUBLIC_UNOPTIMIZED == 'true'}
                  className="object-contain object-left rtl:object-right"
                />
              </Box>
            ) : (
              <Typography
                component="span"
                variant="h6"
                className="text-white tracking-tight font-[800px]"
              >
                {tr('teamBdaya')}
              </Typography>
            )}
          </Link>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Utility Controls */}
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <LanguageSwitcher />
              <ThemeSwitcher />
            </div>

            {isAuthed && (
              <>
                {/* Desktop Actions */}
                <div className="hidden sm:flex items-center gap-2 ps-3 ms-1 border-s border-white/20 dark:border-white/10">
                  <Link
                    id="Home-Button"
                    href={url}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/25 dark:border-sky-400/30 bg-white/15 dark:bg-sky-400/15 px-3.5 text-sm font-semibold text-white dark:text-sky-200 whitespace-nowrap transition-colors hover:bg-white/25 dark:hover:bg-sky-400/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 dark:focus-visible:ring-sky-400/60"
                  >
                    <HomeRoundedIcon sx={{ fontSize: 18 }} />
                    <span>{tr('home')}</span>
                  </Link>

                  <button
                    type="button"
                    onClick={openLogoutConf}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/20 dark:border-white/12 bg-transparent px-3.5 text-sm font-semibold text-white/90 dark:text-slate-300 whitespace-nowrap cursor-pointer transition-colors hover:bg-rose-500/20 hover:border-rose-300/40 hover:text-white dark:hover:bg-rose-500/15 dark:hover:border-rose-400/35 dark:hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60"
                  >
                    <LogoutRoundedIcon sx={{ fontSize: 18 }} />
                    <span>{tr('logout')}</span>
                  </button>
                </div>

                {/* Mobile Menu Button */}
                <div className="flex sm:hidden ps-1 border-s border-white/20 dark:border-white/10">
                  <IconButton
                    onClick={openDrawer}
                    aria-label="Open menu"
                    className="text-white! hover:bg-white/10!"
                    size="small"
                  >
                    <MenuRoundedIcon />
                  </IconButton>
                </div>

                {/* Mobile Drawer */}
                <Drawer
                  open={drawerOpen}
                  keepMounted
                  onClose={closeDrawer}
                  anchor="right"
                  slotProps={{
                    backdrop: {
                      sx: {
                        bgcolor: 'rgba(5, 7, 12, 0.6)',
                        backdropFilter: 'blur(4px)',
                      },
                    },
                    paper: {
                      elevation: 0,
                      className:
                        'w-72! bg-white! dark:bg-[#0e1118]! border-s border-slate-200 dark:border-white/10',
                    },
                  }}
                >
                  <div className="flex flex-col h-full p-4">
                    <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200/80 dark:border-white/10">
                      <Typography
                        variant="subtitle1"
                        className="text-slate-900 dark:text-white px-1 font-[800px]"
                      >
                        {tr('teamBdaya')}
                      </Typography>
                      <IconButton
                        onClick={closeDrawer}
                        aria-label="Close menu"
                        size="small"
                        className="text-slate-500! dark:text-slate-400! hover:bg-slate-100! dark:hover:bg-white/10!"
                      >
                        <CloseRoundedIcon fontSize="small" />
                      </IconButton>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Link
                        id="Home-Button"
                        href={url}
                        onClick={closeDrawer}
                        className="flex h-11 items-center gap-3 rounded-xl bg-sky-500/10 border border-sky-500/20 px-4 text-sm font-semibold text-sky-700 dark:text-sky-300 transition-colors hover:bg-sky-500/20"
                      >
                        <HomeRoundedIcon fontSize="small" />
                        <span>{tr('home')}</span>
                      </Link>

                      <button
                        type="button"
                        onClick={openLogoutConf}
                        className="flex h-11 w-full items-center gap-3 rounded-xl border border-slate-200 dark:border-white/10 px-4 text-sm font-semibold text-rose-600 dark:text-rose-400 cursor-pointer transition-colors hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:border-rose-200 dark:hover:border-rose-400/30"
                      >
                        <LogoutRoundedIcon fontSize="small" />
                        <span>{tr('logout')}</span>
                      </button>
                    </div>
                  </div>
                </Drawer>
              </>
            )}
          </div>
        </Toolbar>
      </AppBar>
    </>
  );
}
