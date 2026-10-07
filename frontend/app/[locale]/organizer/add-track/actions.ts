'use server';

import type { RequestActionResult } from "@/app/utils/api_types_helper";
import { revalidateTracks } from "@/app/utils/api_utils";
import type { paths } from "@/app/generated/api_types";
import API from "@/app/utils/api.server";

export type TrackCreate = paths['/api/tracks/']['post']['requestBody']['content']['application/x-www-form-urlencoded'];

export async function addTrackAction(requestData: TrackCreate, trackFormImage: string): Promise<RequestActionResult<null>> {
    const { response, error } = await API.POST("/api/tracks/", {
        body: {
            name: requestData.name,
            prefix: requestData.prefix,
            en_description: requestData.en_description,
            ar_description: requestData.ar_description,
            image: trackFormImage
        },
        bodySerializer(body) {
            const formData = new FormData();
            if (body.image) formData.set("image", body.image);
            formData.set("name", body.name);
            formData.set("en_description", body.en_description);
            formData.set("ar_description", body.ar_description);
            formData.set("prefix", body.prefix);
            return formData;
        }
    });

    if (response.ok) {
        await revalidateTracks();
        return { success: true, data: null }
    }
    return { success: false, status: response.status, error }
}
