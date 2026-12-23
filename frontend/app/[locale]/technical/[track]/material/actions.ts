'use server';

import { revalidatePath } from 'next/cache';
import API from '@/app/utils/api.server';
import type { components, paths } from '@/app/generated/api_types';
import type { RequestActionResult } from '@/app/utils/api_types_helper';

export type TrackMaterialItem = components['schemas']['TrackMaterialMSGSerializer'];
export type FormCreateMaterial =
    paths['/api/technical/material/{track_name}/']['post']['requestBody']['content']['multipart/form-data'];
export type FormEditMaterial =
    NonNullable<paths['/api/technical/material/{track_name}/{material_id}/']['patch']['requestBody']>['content']['multipart/form-data'];

export async function addMaterialAction(
    trackName: string,
    form: FormCreateMaterial
): Promise<RequestActionResult<null>> {
    const { response, error } = await API.POST('/api/technical/material/{track_name}/', {
        params: {
            path: { track_name: trackName },
        },
        body: form,
        bodySerializer: (body) => {
            const fd = new FormData();
            if (body?.file) {
                fd.append('file', body.file);
            }
            if (body?.file_name) {
                fd.append('file_name', body.file_name);
            }
            return fd;
        },
    });

    if (response.ok) {
        revalidatePath(`/technical/${trackName}/material`);
        revalidatePath(`/member/${trackName}/material`);
        return { success: true, data: null };
    }

    return { success: false, status: response.status, error };
}

export async function editMaterialAction(
    trackName: string,
    materialId: number,
    form: FormEditMaterial
): Promise<RequestActionResult<null>> {
    const { response, error } = await API.PATCH('/api/technical/material/{track_name}/{material_id}/', {
        params: {
            path: {
                track_name: trackName,
                material_id: materialId,
            },
        },
        body: form,
        bodySerializer: (body) => {
            const fd = new FormData();
            if (body?.file) {
                fd.append('file', body.file);
            }
            if (body?.file_name !== undefined && body.file_name !== null) {
                fd.append('file_name', body.file_name);
            }
            return fd;
        },
    });

    if (response.ok) {
        revalidatePath(`/technical/${trackName}/material`);
        revalidatePath(`/member/${trackName}/material`);
        return { success: true, data: null };
    }

    return { success: false, status: response.status, error };
}

export async function deleteMaterialAction(
    trackName: string,
    materialId: number
): Promise<RequestActionResult<null>> {
    const { response, error } = await API.DELETE('/api/technical/material/{track_name}/{material_id}/', {
        params: {
            path: {
                track_name: trackName,
                material_id: materialId,
            },
        },
    });

    if (response.ok) {
        revalidatePath(`/technical/${trackName}/material`);
        revalidatePath(`/member/${trackName}/material`);
        return { success: true, data: null };
    }

    return { success: false, status: response.status, error };
}