'use server';

import API from "@/app/utils/api.server";
import { RequestActionResult } from "@/app/utils/api_types_helper";


export async function resetAllAction(): Promise<RequestActionResult<null>> {
    const { response, error } = await API.DELETE('/api/reset-all/');
    if (response.ok) {
        return { success: true, data: null };
    }
    return { success: false, status: response.status, error };
}
