'use server';

import API from "@/app/utils/api.server";
import type { paths } from "@/app/generated/api_types";
import type { RequestActionResult } from "@/app/utils/api_types_helper";

export type FormCreateTask = paths['/api/technical/tasks/']['post']['requestBody']['content']['multipart/form-data'];
export type TaskFormValues = Omit<FormCreateTask, 'links'> & {
    links: { url: string }[];
};

export async function createTaskAction(form: TaskFormValues): Promise<RequestActionResult<null>> {
    const { response, error, data } = await API.POST("/api/technical/tasks/", {
        body: form as unknown as FormCreateTask,
        bodySerializer: () => {
            const fd = new FormData();
            fd.append('task_number', form.task_number.toString());
            fd.append('description', form.description);
            fd.append('expires_at', form.expires_at);
            fd.append('can_recive_tasks_after_expiration', (form.can_recive_tasks_after_expiration ?? false).toString());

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
        console.info(data);
        return { success: true, data: null };
    }
    return { success: false, status: response.status, error };

}

