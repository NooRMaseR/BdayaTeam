'use server';

import type { RequestActionResult } from "@/app/utils/api_types_helper";
import type { components } from "@/app/generated/api_types";
import API from "@/app/utils/api.server";

export type TaskMemberSend = Omit<components['schemas']['RecivedTaskMSGSerializer'], "files"> & { files?: string[] };

export async function editTaskAction(data: TaskMemberSend, taskId: number): Promise<RequestActionResult<null>> {
    const { response, error } = await API.PUT('/api/member/edit-task/{sent_task_id}/', {
        params: { path: { sent_task_id: taskId } },
        body: {
            notes: data.notes ?? '',
            files: data.files ? Array.from(data.files) : []
        },
        bodySerializer(body) {
            if (body) {
                const fd = new FormData();
                if (body.notes) fd.append('notes', body.notes);

                if (body.files && body.files.length > 0) {
                    (body.files as unknown as string[]).forEach(f => fd.append('files', f));
                }

                return fd;
            }
        }
    });

    if (response.ok) {
        return { success: true, data: null };
    }
    return { success: false, status: response.status, error };
}
