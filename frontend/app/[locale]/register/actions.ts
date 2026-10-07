'use server';

import { cookies } from "next/headers";
import { parseSetCookie } from "cookie";
import API from "@/app/utils/api.server";
import type { components } from "@/app/generated/api_types";
import type { RequestActionResult } from "@/app/utils/api_types_helper";

export type SendRegister = components['schemas']['RegisterRequestMSG'];
type RegisterData = components['schemas']['RegisterResponseMSG']

export async function registerAction(editedData: SendRegister): Promise<RequestActionResult<RegisterData>> {
    try {
        const { data, error, response } = await API.POST(
            "/api/register/",
            {
                body: editedData
            },
        );

        if (response.status === 429) {
            const retryAfter = parseInt(response.headers.get('Retry-After') ?? '0', 10);
            return { success: false, status: 429, error: 'Rate limit exceeded', retryAfter };
        }

        if (response.status !== 201) {
            return { success: false, status: response.status, error }
        }

        const setCookie = response.headers.getSetCookie()
        const cookieSet = await cookies()
        for (const raw of setCookie) {
            const parsed = parseSetCookie(raw);
            if (parsed.name && parsed.value) {
                cookieSet.set(parsed.name, parsed.value, {
                    path: parsed.path ?? '/',
                    httpOnly: parsed.httpOnly ?? true,
                    secure: process.env.NODE_ENV === 'production',
                    sameSite: parsed.sameSite,
                    maxAge: parsed.maxAge,
                    expires: parsed.expires,
                });
            }
        }

        return { success: true, data: data! };
    } catch (err) {
        return { success: false, status: 500, error: 'Network error connecting to auth server' };
    }
}