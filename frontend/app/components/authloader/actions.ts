'use server';

import type { RequestActionResult } from "@/app/utils/api_types_helper";
import type { components } from "@/app/generated/api_types";
import API from "@/app/utils/api.server";


export async function testAuthAction(): Promise<RequestActionResult<components['schemas']['TestAuthResponseMSG']>> {
    const { response, error, data } = await API.GET("/api/test-auth/");
    if (response.ok) {
        return { success: true, data: data! };
    }
    return { success: false, status: response.status, error };
}
