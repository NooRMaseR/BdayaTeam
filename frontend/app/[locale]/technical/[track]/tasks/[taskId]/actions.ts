'use server';

import type { RequestActionResult } from "@/app/utils/api_types_helper";
import type { components, paths } from "@/app/generated/api_types";
import API from "@/app/utils/api.server";

type FormCreateTask = paths['/api/technical/tasks/']['post']['requestBody']['content']['multipart/form-data'];
export type TaskActionsProps = {
    task: components['schemas']['TaskMSGSerializer'];
    track_name: string;
}
export type TaskFormValues = Omit<FormCreateTask, 'links'> & {
    links: { url: string }[];
};


export async function deleteTaskAction(taskId: number): Promise<RequestActionResult<null>> {
    const { response, error } = await API.DELETE('/api/technical/tasks/{task_id}/', {
        params: { path: { task_id: taskId } }
    });

    if (response.ok) {
        return { success: true, data: null };
    }
    return { success: false, status: response.status, error };
}

export async function editTaskAction(form: TaskFormValues, taskId: number): Promise<RequestActionResult<null>> {
    const { response, error } = await API.PUT('/api/technical/tasks/{task_id}/', {
        params: { path: { task_id: taskId } },
        body: form as unknown as TaskActionsProps['task'],
        bodySerializer: () => {
            const fd = new FormData();
            fd.append('task_number', form.task_number.toString());
            fd.append('description', form.description);
            fd.append('expires_at', form.expires_at);
                
            if (form.links && form.links.length > 0) {
                form.links.forEach(link => fd.append('links', link.url));
            }

            if (form.images && form.images.length > 0) {
                form.images.forEach(file => fd.append('images', file));
            }

            return fd;
        }
    });
    if (response.ok) {
        return { success: true, data: null };
    }
    return { success: false, status: response.status, error };
}

