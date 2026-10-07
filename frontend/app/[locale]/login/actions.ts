'use server';

import { cookies } from 'next/headers';
import { parseSetCookie } from 'cookie';
import API from '@/app/utils/api.server';
import type { components } from '../../generated/api_types';
import type { RequestActionResult } from '@/app/utils/api_types_helper';

export type SendLogIn = components['schemas']['LoginRequestMSG'];
export type GetLogIn = components['schemas']['LoginResponseMSG'];

export async function loginAction(credentials: SendLogIn): Promise<RequestActionResult<GetLogIn>> {
    try {
        const { response, error, data } = await API.POST("/api/login/", {
            body: credentials,
        });

        if (response.status === 429) {
            const retryAfter = parseInt(response.headers.get('Retry-After') ?? '0', 10);
            return { success: false, status: 429, error: 'Rate limit exceeded', retryAfter };
        }

        if (response.status === 400 && error) {
            const errorMessage =
                typeof error.detail === 'string'
                    ? error.detail
                    : Array.isArray(error.detail)
                        ? error.detail.map((err) => err.msg).join(', ')
                        : 'Invalid credentials or request';
            return { success: false, status: response.status, error: errorMessage };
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