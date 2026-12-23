import API from '@/app/utils/api.server';
import BodyM from '@/app/components/bodyM';
import type { TrackMaterialItem } from './actions';
import MaterialsClient from '../../../../components/materials_client';

type PageProps = {
    params: Promise<{ track: string }>;
};

export default async function TechnicalMaterialPage({ params }: PageProps) {
    const { track } = await params;

    const { data, response } = await API.GET('/api/technical/material/{track_name}/', {
        params: {
            path: { track_name: track },
        },
    });

    const materials: TrackMaterialItem[] =
        response.ok && Array.isArray(data) ? data : [];

    return (
        <BodyM>
            <MaterialsClient
                trackName={track}
                displayName={track}
                materials={materials}
                canManage={true}
            />
        </BodyM>
    );
}