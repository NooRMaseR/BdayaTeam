import Card, { type CardProps } from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";

import { type ReactNode, ViewTransition } from "react";
import { Link } from "@/i18n/navigation";
import Image from "next/image";

type NavigationCardProps = CardProps & {
  url?: string;
  imageUrl?: string | null;
  title: string;
  desc: string | ReactNode;
  badgeContent?: number;
  transitionName?: string;
  icon?: ReactNode;
  /** Set true when placing cards inside a CSS Grid */
  fullWidth?: boolean;
};

const getLinkClass = (fullWidth: boolean) =>
  `block h-full ${
    fullWidth ? "w-full" : "w-full sm:w-72"
  } rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-100 dark:focus-visible:ring-offset-[#0b0d12]`;

const RenderLinkOrDiv = ({
  url,
  fullWidth,
  children,
}: {
  url?: string;
  fullWidth: boolean;
  children: ReactNode;
}) => {
  const wrapperClass = getLinkClass(fullWidth);

  if (!url) {
    return <div className={wrapperClass}>{children}</div>;
  }

  if (url.startsWith("http")) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className={wrapperClass}>
        {children}
      </a>
    );
  }

  return (
    <Link href={url} className={wrapperClass}>
      {children}
    </Link>
  );
};

export default function NavigationCard({
  title,
  desc,
  imageUrl,
  url,
  badgeContent = 0,
  transitionName,
  icon,
  fullWidth = false,
  className = "",
  sx,
  ...props
}: NavigationCardProps) {
  const isInteractive = Boolean(url || props.onClick);
  const hasBadge = badgeContent > 0;

  const titleNode = (
    <Typography
      component="h2"
      variant={imageUrl ? "h6" : "subtitle1"}
      dir="auto"
      color="text.primary"
      className="w-fit font-bold! tracking-tight leading-snug"
    >
      {title}
    </Typography>
  );

  const renderedTitle = transitionName ? (
    <ViewTransition name={`${transitionName}-title`} share="morph" default="none">
      {titleNode}
    </ViewTransition>
  ) : (
    titleNode
  );

  const renderedDesc =
    typeof desc === "string" ? (
      <Typography
        component="p"
        variant="body2"
        dir="auto"
        color="text.secondary"
        className="leading-relaxed line-clamp-2"
      >
        {desc}
      </Typography>
    ) : (
      desc
    );

  const arrow = isInteractive && (
    <ArrowForwardRoundedIcon
      aria-hidden
      sx={{ fontSize: 18 }}
      className="shrink-0 text-slate-400 dark:text-slate-500 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-sky-600 dark:group-hover:text-sky-400 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
    />
  );

  const card = (
    <Card
      elevation={0}
      id={title}
      className={`group relative flex h-full w-full flex-col overflow-hidden rounded-2xl! border border-slate-200/90 dark:border-white/10 bg-white! dark:bg-[#12151c]! shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none transition-all duration-200 ease-out ${
        isInteractive
          ? "cursor-pointer hover:-translate-y-0.5 hover:border-sky-400/70 dark:hover:border-sky-400/40 dark:hover:bg-[#171b24]! hover:shadow-[0_10px_24px_-8px_rgba(15,23,42,0.12)] dark:hover:shadow-[0_10px_28px_-10px_rgba(0,0,0,0.65)]"
          : ""
      } ${className}`}
      sx={[
        { backgroundImage: "none" },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
      {...props}
    >
      {/* Floating notification badge */}
      {hasBadge && (
        <span
          aria-label={`${badgeContent} notifications`}
          className="pointer-events-none absolute top-3 inset-e-3 z-20 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-rose-500 px-1.5 text-xs font-bold text-white tabular-nums shadow-sm ring-2 ring-white dark:ring-[#12151c]"
        >
          {badgeContent > 99 ? "99+" : badgeContent}
        </span>
      )}

      {/* Image Card Variant (Tracks page) */}
      {imageUrl ? (
        <>
          <div className="relative h-40 w-full shrink-0 overflow-hidden border-b border-slate-200/80 dark:border-white/10 bg-slate-100 dark:bg-[#0e1118]">
            <Image
              src={imageUrl}
              alt={`${title} Track`}
              fill
              sizes="(max-width: 640px) 100vw, 320px"
              unoptimized={process.env.NEXT_PUBLIC_UNOPTIMIZED == "true"}
              className="object-cover transition-transform duration-300 group-hover:scale-105 dark:brightness-95 dark:group-hover:brightness-100"
            />
          </div>

          <CardContent className="flex flex-1 flex-col items-start justify-start gap-1.5 p-5! text-start">
            <div className="flex w-full items-center justify-between gap-3">
              {renderedTitle}
              {arrow}
            </div>
            {renderedDesc}
          </CardContent>
        </>
      ) : (
        /* Text-Only Variant (Dashboard tiles) */
        <CardContent className="flex flex-1 flex-col items-start justify-start p-5! text-start">
          {icon ? (
            <>
              <div className="mb-4 flex w-full items-start justify-between gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400">
                  {icon}
                </div>
                {!hasBadge && arrow}
              </div>
              <div className="mb-1">{renderedTitle}</div>
            </>
          ) : (
            <div className="mb-1.5 flex w-full items-center justify-between gap-3">
              {renderedTitle}
              {!hasBadge && arrow}
            </div>
          )}

          {renderedDesc}
        </CardContent>
      )}
    </Card>
  );

  return (
    <RenderLinkOrDiv url={url} fullWidth={fullWidth}>
      {transitionName ? (
        <ViewTransition name={transitionName} share="morph" default="none">
          {card}
        </ViewTransition>
      ) : (
        card
      )}
    </RenderLinkOrDiv>
  );
}