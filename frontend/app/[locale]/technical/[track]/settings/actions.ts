'use server';

import API from "@/app/utils/api.server";
import type { RequestActionResult } from "@/app/utils/api_types_helper";


export async function saveExtenstionsAction(extensions: string[]): Promise<RequestActionResult<null>> {
    const { response, error } = await API.PUT('/api/technical/extension/', {
        body: { extensions },
    });
    if (response.ok) {
        return { success: true, data: null };
    }
    return { success: false, status: response.status, error };
}
