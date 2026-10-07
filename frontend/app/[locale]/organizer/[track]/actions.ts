'use server';

import type { RequestActionResult } from "@/app/utils/api_types_helper";
import { revalidateTracks } from "@/app/utils/api_utils";
import API from "@/app/utils/api.server";

export async function deleteTrackAction(trackName: string): Promise<RequestActionResult<null>> {
    const { response, error } = await API.DELETE("/api/tracks/{track_name}/", {
        params: { path: { track_name: trackName } }
    });

    if (response.status === 204) {
        await revalidateTracks()
        return { success: true, data: null };
    }

    return {success: false, status: response.status, error}
}
