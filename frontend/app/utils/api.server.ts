import createClient, { type Middleware } from "openapi-fetch";
import type { paths } from "@/app/generated/api_types";
import { getAuthCookies } from "./gql_applolo";
import { refreshToken } from "./api.client";
import { cookies } from "next/headers";


const API = createClient<paths>({
    baseUrl: process.env.NEXT_API_URL,
    credentials: "include",
});

const middleware: Middleware = {
    onResponse: refreshToken,
    onRequest: async (options) => {
        const cookieStore = await cookies();
        const { csrf, locale } = await getAuthCookies();
        const cookieString = cookieStore.getAll().map(c => `${c.name}=${c.value}`).join(';');

        if (cookieString) {
            options.request.headers.set("Cookie", cookieString);
        }

        if (csrf) {
            options.request.headers.set("X-CSRFToken", csrf);
        }

        if (locale) {
            options.request.headers.set("Accept-Language", locale);
        }
        const targetUrl = new URL(options.request.url);
        const internalOrigin = targetUrl.origin;
        
        options.request.headers.set("Origin", internalOrigin);
        options.request.headers.set("Referer", `${internalOrigin}/`);

        return options.request;
    },
}

// eslint-disable-next-line react-hooks/rules-of-hooks
API.use(middleware);


export async function fetchTracks() {
    return await API.GET('/api/tracks/', { next: { revalidate: 300, tags: ['tracks'] } });
}

export default API;