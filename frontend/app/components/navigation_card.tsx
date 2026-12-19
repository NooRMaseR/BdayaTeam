import Card, { type CardProps } from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import CardMedia from "@mui/material/CardMedia";
import Badge from "@mui/material/Badge";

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
};

const RenderLinkOrDiv = ({ url, children }: { url?: string; children: ReactNode }) => {
  if (!url) {
    return <div className="h-full block">{children}</div>;
  }

  if (url.startsWith("http")) {
    return (
      <Link href={url} target="_blank" rel="noopener noreferrer" className="h-full block">
        {children}
      </Link>
    );
  }
  return (
    <Link href={url} className="h-full block">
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
  ...props
}: NavigationCardProps) {
  const card = (
    <Card
      id={title}
      className="hover:shadow-xl! shadow-[0px_3px_8px_1px_#adadad]! dark:shadow-[0px_3px_8px_1px_#000000]! border-t-4 border-transparent hover:border-blue-500 dark:hover:border-blue-400 hover:-translate-y-2 cursor-pointer flex flex-col"
      sx={{
        transition: "translate ease-out 250ms, border-color ease-out 250ms, box-shadow ease-out 250ms",
        width: "20rem",
        height: "19rem",
        borderRadius: "1rem",
      }}
      {...props}
    >
      <Badge
        className="flex flex-col"
        badgeContent={badgeContent}
        color="error"
        anchorOrigin={{ vertical: "top", horizontal: "left" }}
        sx={{ mt: "1rem", ml: "1rem" }}
      >
        {imageUrl && (
          <CardMedia sx={{ position: "relative", width: "100%", height: "11rem" }}>
            <Image
              src={imageUrl}
              alt={`${title} Track`}
              fill
              style={{ objectFit: "cover" }}
              unoptimized={process.env.NEXT_PUBLIC_UNOPTIMIZED == "true"}
              className="dark:opacity-90 dark:brightness-90 transition-all duration-300"
            />
          </CardMedia>
        )}

        <CardContent
          className={`flex flex-col items-center text-center p-6 grow justify-center ${
            !imageUrl ? "h-full" : ""
          }`}
        >
          {transitionName ? (
            <ViewTransition name={`${transitionName}-title`} share="morph" default="none">
              <Typography component="h5" variant="h5" className="w-fit" sx={{ fontWeight: "bold", mb: 1 }}>
                {title}
              </Typography>
            </ViewTransition>
          ) : (
            <Typography component="h5" variant="h5" sx={{ fontWeight: "bold", mb: 1 }}>
              {title}
            </Typography>
          )}

          {typeof desc === "string" ? (
            <Typography
              component="p"
              variant="subtitle2"
              color="text.secondary"
              className="leading-relaxed line-clamp-2"
            >
              {desc}
            </Typography>
          ) : (
            desc
          )}
        </CardContent>
      </Badge>
    </Card>
  );

  return (
    <RenderLinkOrDiv url={url}>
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