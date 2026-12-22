'use client';

import IconButton from '@mui/material/IconButton';
import Backdrop from '@mui/material/Backdrop';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ZoomInRoundedIcon from '@mui/icons-material/ZoomInRounded';
import CollectionsOutlinedIcon from '@mui/icons-material/CollectionsOutlined';
import { useEffect, useState } from 'react';
import Image from 'next/image';

type TaskImageGalleryProps = {
    images?: string[];
    title: string;
};

export default function TaskImageGallery({ images, title }: TaskImageGalleryProps) {
    const [selectedImg, setSelectedImg] = useState<string | null>(null);

    useEffect(() => {
        if (!selectedImg) return;

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setSelectedImg(null);
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [selectedImg]);

    if (!images || images.length === 0) return null;

    return (
        <div className="p-6 sm:p-8 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 mb-3">
                <CollectionsOutlinedIcon sx={{ fontSize: 16 }} />
                <span>{title}</span>
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-200/80 dark:bg-white/10 px-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    {images.length}
                </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {images.map((img, idx) => (
                    <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedImg(img)}
                        className="group relative aspect-square w-full overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 cursor-pointer transition-all hover:border-sky-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                    >
                        <Image
                            src={img}
                            fill
                            sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 25vw"
                            alt={`task-img-${idx}`}
                            unoptimized={process.env.NEXT_PUBLIC_UNOPTIMIZED == 'true'}
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/35">
                            <span className="flex h-9 w-9 scale-90 items-center justify-center rounded-full bg-black/60 text-white opacity-0 backdrop-blur-xs transition-all group-hover:scale-100 group-hover:opacity-100">
                                <ZoomInRoundedIcon fontSize="small" />
                            </span>
                        </div>
                    </button>
                ))}
            </div>

            <Backdrop
                open={!!selectedImg}
                onClick={() => setSelectedImg(null)}
                sx={{
                    zIndex: (theme) => theme.zIndex.drawer + 1,
                    bgcolor: 'rgba(5, 7, 12, 0.88)',
                    backdropFilter: 'blur(6px)',
                }}
            >
                {selectedImg && (
                    <div className="relative flex h-full w-full items-center justify-center p-6 sm:p-12">
                        <IconButton
                            aria-label="Close"
                            onClick={() => setSelectedImg(null)}
                            sx={{
                                position: 'absolute',
                                top: 20,
                                insetInlineEnd: 20,
                                color: 'white',
                                bgcolor: 'rgba(255,255,255,0.1)',
                                '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' },
                            }}
                        >
                            <CloseRoundedIcon />
                        </IconButton>

                        <div className="relative h-full w-full max-w-5xl max-h-[85vh]">
                            <Image
                                src={selectedImg}
                                alt="Expanded view"
                                fill
                                sizes="90vw"
                                unoptimized={process.env.NEXT_PUBLIC_UNOPTIMIZED == 'true'}
                                className="object-contain drop-shadow-2xl"
                            />
                        </div>
                    </div>
                )}
            </Backdrop>
        </div>
    );
}