'use server';

import API from "../api.server";
import type { RequestActionResult } from "../api_types_helper";

export async function subscribeAction(endpoint: string, auth: string, p256dh: string): Promise<RequestActionResult<null>> {
    const { response, error } = await API.POST("/api/notifications/subscribe/", {
        body: {
            endpoint,
            auth,
            p256dh
        }
    });

    if (response.ok) {
        return { success: true, data: null };
    }
    return { success: false, status: response.status, error };
}
