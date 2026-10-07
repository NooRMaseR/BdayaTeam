import type { SeeCanRegisterQuery } from '../../generated/graphql';
import { CAN_REGISTER } from '../../utils/graphql_helpers';
import { serverGraphQL } from '../../utils/gql_applolo';
import { fetchTracks } from '../../utils/api.server';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import RegisterForm from './form';

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> { 
  const tr = await getTranslations('registerPage');

  return {
    title: tr('metaTitle'),
    description: tr('metaDesc'),
    openGraph: {
      title: tr('metaTitle'),
      description: tr('metaDesc'),
      images: ["/favicon.ico"],
    },
  }
}

export default async function RegisterPage() {
  const [resTracks, canRegister] = await Promise.all(
    [
      fetchTracks(),
      serverGraphQL<SeeCanRegisterQuery>(CAN_REGISTER)
    ]
  );
  
  return <RegisterForm tracks={resTracks.data ?? []} canRegister={canRegister.data.canRegister} />
}

