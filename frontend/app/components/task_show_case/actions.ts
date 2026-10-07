'use server';

import type { RequestActionResult } from "@/app/utils/api_types_helper";
import type { components } from "@/app/generated/api_types";
import API from "@/app/utils/api.server";

export type SignTask = components['schemas']['TaskSignRequestMSG'];

export async function signTaskAction(data: SignTask, taskId: number): Promise<RequestActionResult<null>> {
    const { response, error } = await API.POST("/api/technical/tasks/{task_id}/recived/", {
        params: { path: { task_id: taskId } },
        body: data
    });

    if (response.ok) {
        return { success: true, data: null };
    }
    return { success: false, status: response.status, error };
}