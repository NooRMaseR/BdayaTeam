'use server';

import API from "@/app/utils/api.server";
import type { RequestActionResult } from "@/app/utils/api_types_helper";

export async function unsubscribeAction(endpoint: string): Promise<RequestActionResult<null>> {
    const { response, error } = await API.POST("/api/notifications/unsubscribe/", {
        body: { endpoint: endpoint }
    });

    if (response.ok) {
        return { success: true, data: null };
    }
    return { success: false, status: response.status, error };
}

export async function logoutAction(): Promise<RequestActionResult<null>> {
    const { response, error } = await API.GET("/api/logout/")

    if (response.ok) {
        return { success: true, data: null };
    }
    return { success: false, status: response.status, error };
}
