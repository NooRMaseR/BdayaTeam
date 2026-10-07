'use server';

import { RequestActionResult } from "@/app/utils/api_types_helper";
import type { components } from "@/app/generated/api_types";
import { revalidateTracks } from "@/app/utils/api_utils";
import { revalidateTag } from "next/cache";
import API from "@/app/utils/api.server";

export type Settings = components['schemas']['SiteSettingsMSGSerializer'];

export type FormState = {
    settings: Settings;
    images: {
        site: { file: File | null; url: string | null };
        hero: { file: File | null; url: string | null };
    };
    isLoading: boolean;
};

export async function saveSettingsAction(state: FormState, isAdmin: boolean): Promise<RequestActionResult<null>> {
    const { response, error } = await API.PUT("/api/organizer/settings/", {
        body: {
            is_register_enabled: state.settings.is_register_enabled,
            organizer_can_edit: state.settings.organizer_can_edit,
            site_image: state.images.site.file as unknown as string,
            hero_image: state.images.hero.file as unknown as string
        },
        bodySerializer(body) {
            const fd = new FormData();
            if (isAdmin) fd.append("is_register_enabled", String(body?.is_register_enabled));
            if (body?.organizer_can_edit) body.organizer_can_edit.forEach(f => fd.append("organizer_can_edit", f));
            if (body?.site_image) fd.append("site_image", body.site_image);
            if (body?.hero_image) fd.append("hero_image", body.hero_image);

            return fd;
        },
        credentials: "include"
    });

    if (response.ok) {
        await Promise.all(
            [
                revalidateTracks(),
                revalidateTag("organizer-settings", {expire: 300})
            ]
        );
        return { success: true, data: null };
    }
    
    return { success: false, status: response.status, error };
}