"use client";

import NotificationsActiveOutlinedIcon from "@mui/icons-material/NotificationsActiveOutlined";
import NotificationsOffOutlinedIcon from "@mui/icons-material/NotificationsOffOutlined";
import SyncProblemOutlinedIcon from "@mui/icons-material/SyncProblemOutlined";
import CircularProgress from "@mui/material/CircularProgress";
import Button from "@mui/material/Button";
import { useTranslations } from "next-intl";
import { useEffect, useReducer } from "react";
import { toast } from "sonner";

import { subscribeToPush } from "@/app/utils/notifications/notifications";

type NotificationState = {
  isSupported: boolean;
  isSubscribed: boolean;
  isLoading: boolean;
  permission: NotificationPermission;
};

const initialState: NotificationState = {
  isSupported: false,
  isSubscribed: false,
  isLoading: false,
  permission: "default",
};

type Action =
  | { type: "SYNC"; payload: Partial<NotificationState> }
  | { type: "SET_LOADING"; payload: boolean };

function reducer(state: NotificationState, action: Action): NotificationState {
  switch (action.type) {
    case "SYNC":
      return { ...state, ...action.payload };
    case "SET_LOADING":
      return { ...state, isLoading: action.payload };
    default:
      return state;
  }
}

export default function AskNotificationButton() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const tr = useTranslations("notifications");

  useEffect(() => {
    async function checkSubscriptionState() {
      if (
        typeof window === "undefined" ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        return;
      }

      const permission = Notification.permission;

      if (permission === "granted") {
        try {
          const registration = await navigator.serviceWorker.ready;
          const existingSubscription =
            await registration.pushManager.getSubscription();

          if (existingSubscription) {
            dispatch({
              type: "SYNC",
              payload: { isSupported: true, isSubscribed: true, permission },
            });
          } else {
            console.warn(
              "Permission granted, but no subscription found. User needs to resync."
            );
            dispatch({
              type: "SYNC",
              payload: { isSupported: true, isSubscribed: false, permission },
            });
          }
        } catch (err) {
          console.error("Error checking subscription state", err);
          dispatch({
            type: "SYNC",
            payload: { isSupported: true, isSubscribed: false, permission },
          });
        }
      } else {
        dispatch({
          type: "SYNC",
          payload: { isSupported: true, isSubscribed: false, permission },
        });
      }
    }

    checkSubscriptionState();
  }, []);

  const handleSubscribe = async () => {
    dispatch({ type: "SET_LOADING", payload: true });
    try {
      await subscribeToPush();
      dispatch({
        type: "SYNC",
        payload: {
          isSubscribed: true,
          permission: Notification.permission,
        },
      });
      toast.success(tr("enabledSuccess"));
    } catch (error) {
      console.error("Failed to subscribe:", error);
      dispatch({
        type: "SYNC",
        payload: { permission: Notification.permission },
      });
      toast.error(tr("enableError"));
    } finally {
      dispatch({ type: "SET_LOADING", payload: false });
    }
  };

  if (!state.isSupported || state.isSubscribed) {
    return null;
  }

  const isRepair = state.permission === "granted";
  const isDenied = state.permission === "denied";

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-4 sm:px-5 sm:py-4 ${
        isRepair
          ? "border-amber-300/70 dark:border-amber-500/25 bg-amber-50/90 dark:bg-amber-500/10"
          : isDenied
          ? "border-rose-200 dark:border-rose-500/25 bg-rose-50/80 dark:bg-rose-500/10"
          : "border-sky-200/80 dark:border-sky-500/25 bg-sky-50/80 dark:bg-sky-500/10"
      }`}
    >
      <div className="flex items-start sm:items-center gap-3.5 min-w-0">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            isRepair
              ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              : isDenied
              ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
              : "bg-sky-500/15 text-sky-700 dark:text-sky-300"
          }`}
        >
          {isRepair ? (
            <SyncProblemOutlinedIcon fontSize="small" />
          ) : isDenied ? (
            <NotificationsOffOutlinedIcon fontSize="small" />
          ) : (
            <NotificationsActiveOutlinedIcon fontSize="small" />
          )}
        </div>

        <div className="min-w-0">
          <div
            className={`text-sm font-bold ${
              isRepair
                ? "text-amber-900 dark:text-amber-200"
                : isDenied
                ? "text-rose-900 dark:text-rose-200"
                : "text-slate-900 dark:text-white"
            }`}
          >
            {isRepair
              ? tr("repairTitle")
              : isDenied
              ? tr("blockedTitle")
              : tr("enableTitle")}
          </div>
          <p className="mt-0.5 text-xs sm:text-[13px] text-slate-600 dark:text-slate-300/90">
            {isRepair
              ? tr("repairDesc")
              : isDenied
              ? tr("blockedDesc")
              : tr("enableDesc")}
          </p>
        </div>
      </div>

      {!isDenied && (
        <Button
          onClick={handleSubscribe}
          disabled={state.isLoading}
          variant="contained"
          size="small"
          startIcon={
            state.isLoading ? (
              <CircularProgress size={15} color="inherit" />
            ) : undefined
          }
          sx={{
            flexShrink: 0,
            borderRadius: "0.75rem",
            px: 2.25,
            py: 1,
            fontWeight: 700,
            textTransform: "none",
            boxShadow: "none",
            "&:hover": { boxShadow: "none" },
            ...(isRepair && {
              bgcolor: "#d97706",
              color: "#ffffff",
              "&:hover": { bgcolor: "#b45309", boxShadow: "none" },
            }),
          }}
        >
          {state.isLoading
            ? tr("checking")
            : isRepair
            ? tr("repairButton")
            : tr("enableButton")}
        </Button>
      )}
    </div>
  );
}