import type { components } from "@/app/generated/api_types";
import Typography from "@mui/material/Typography";
import SettingsClient from "./client_page";
import API from "@/app/utils/api.server";

export default async function SettingsPage() {
    const { response, data } = await API.GET("/api/organizer/settings/", { next: { revalidate: 300, tags: ["organizer-settings"] } });
    if (response.ok) {
        const settings = {
            is_register_enabled: data?.is_register_enabled ?? false,
            organizer_can_edit: (data?.organizer_can_edit ?? []) as components['schemas']['SiteSettingsMSGSerializer']['organizer_can_edit'],
            site_image: data?.site_image ?? "",
            hero_image: data?.hero_image ?? "",
        };
        return <SettingsClient recivedSettings={settings} />
    }
    return <Typography component='h3' variant="h3">error occured</Typography>
}
