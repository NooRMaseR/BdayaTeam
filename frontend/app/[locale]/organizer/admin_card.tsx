'use client';

import NavigationCard from "@/app/components/navigation_card";
import { useAuthStore } from "@/app/utils/store";
import { useTranslations } from "next-intl";

export function AdminCard() {
    const tr = useTranslations('organizerPage');
    const isAdmin = useAuthStore(state => state.user?.is_admin);

    return isAdmin ?
        <NavigationCard
        url={`${process.env.NEXT_PUBLIC_API_URL}/api/super/s/secure/admin/`}
        title={tr('admin')}
        desc={tr('adminDesc')}
    /> : null
}