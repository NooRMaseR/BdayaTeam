'use server';

import API from "@/app/utils/api.server";
import { revalidateTagName } from "@/app/utils/api_utils";
import type { components } from "@/app/generated/api_types";
import type { RequestActionResult } from "@/app/utils/api_types_helper";

export type AttendanceDay = components['schemas']['AttendanceDayMSGSerializer'];

export async function updateDayAction(trackName: string, oldDay: string, newDay: string): Promise<RequestActionResult<null>> {
    const { response, error } = await API.PUT(`/api/organizer/attendance/{track_name}/days/`, {
        params: { path: { track_name: trackName } },
        body: { oldDay, newDay }
    });
    if (response.ok) {
        await revalidateTagName(`${trackName}_days`);
        return { success: true, data: null };
    }
    return { success: false, status: response.status, error };
}

export async function saveDayAction(trackName: string, date: string): Promise<RequestActionResult<AttendanceDay>> {
    const { response, error, data } = await API.POST(`/api/organizer/attendance/{track_name}/days/`, {
        params: {
            path: { track_name: trackName }
        },
        body: { day: date }
    });
    if (response.ok) {
        await revalidateTagName(`${trackName}_days`);
        return { success: true, data: data! };
    }
    return { success: false, status: response.status, error };
}

export async function deleteDayAction(trackName: string, date: string): Promise<RequestActionResult<null>> {
    const { response, error } = await API.DELETE(
        `/api/organizer/attendance/{track_name}/days/`,
        {
            params: {
                path: { track_name: trackName },
                query: { day: date }
            }
        });
    
    if (response.ok) {
        await revalidateTagName(`${trackName}_days`);
        return { success: true, data: null };
    }
    return { success: false, status: response.status, error };
}