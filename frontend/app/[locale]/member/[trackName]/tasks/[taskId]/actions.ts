'use server';

import type { RequestActionResult } from "@/app/utils/api_types_helper";
import type { operations } from "@/app/generated/api_types";
import API from "@/app/utils/api.server";

export type MemberTaskSend = operations['post_submit_task']['requestBody']['content']['multipart/form-data'];

export async function submitTaskAction(data: MemberTaskSend): Promise<RequestActionResult<null>> {
    const { response, error } = await API.POST('/api/member/tasks/', {
        body: {
            task_id: data.task_id,
            notes: data.notes,
            files: data.files ? Array.from(data.files) : [],
        },
        bodySerializer(body) {
            const fd = new FormData();
            fd.append('task_id', body.task_id.toString());

            if (body.notes)
                fd.append('notes', body.notes);

            if (body.files && body.files.length > 0) {
                body.files.forEach(f => fd.append('files', f));
            }
            return fd;
        }
    });

    if (response.ok) {
        return { success: true, data: null };
    }
    return { success: false, status: response.status, error };
}