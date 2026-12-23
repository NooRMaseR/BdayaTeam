import API from '@/app/utils/api.server';
import BodyM from '@/app/components/bodyM';
import MaterialsClient from '@/app/components/materials_client';
import type { TrackMaterialItem } from '@/app/[locale]/technical/[track]/material/actions';

type PageProps = {
    params: Promise<{ trackName: string }>;
};

export default async function MemberMaterialPage({ params }: PageProps) {
    const { trackName } = await params;

    const { data, response } = await API.GET('/api/technical/material/{track_name}/', {
        params: {
            path: { track_name: trackName },
        },
        cache: 'no-store',
    });

    const materials: TrackMaterialItem[] =
        response.ok && Array.isArray(data) ? data : [];

    return (
        <BodyM>
            <MaterialsClient
                trackName={trackName}
                displayName={trackName}
                materials={materials}
                canManage={false}
            />
        </BodyM>
    );
}