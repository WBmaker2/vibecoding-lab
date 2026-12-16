import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listStaticPublicApps } from "@/lib/apps/static-public-apps";
import { AppListItem } from "@/features/archive/app-list-item";
import {
  ARCHIVE_COLLECTIONS,
  getArchiveCollection,
  getCollectionApps,
  getCollectionFilterQuery
} from "@/features/archive/archive-collections-data";
import { SITE_NAME } from "@/lib/seo/site-url";

interface CollectionPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return ARCHIVE_COLLECTIONS.map((collection) => ({ slug: collection.id }));
}

export async function generateMetadata({
  params
}: CollectionPageProps): Promise<Metadata> {
  const { slug } = await params;
  const collection = getArchiveCollection(slug);

  if (!collection || collection.id !== slug) {
    return {
      title: "모음을 찾을 수 없습니다",
      robots: { index: false, follow: false }
    };
  }

  return {
    title: `${collection.label} | ${SITE_NAME}`,
    description: collection.description,
    alternates: {
      canonical: `/collections/${collection.id}`
    },
    openGraph: {
      title: `${collection.label} | ${SITE_NAME}`,
      description: collection.description,
      url: `/collections/${collection.id}`,
      type: "website",
      locale: "ko_KR",
      siteName: SITE_NAME
    }
  };
}

export default async function CollectionPage({ params }: CollectionPageProps) {
  const { slug } = await params;
  const collection = getArchiveCollection(slug);

  if (!collection || collection.id !== slug) {
    notFound();
  }

  const apps = getCollectionApps(listStaticPublicApps(), collection);

  return (
    <main className="page-shell collection-hub-page">
      <header className="collection-hub-header">
        <div>
          <p className="eyebrow">Curated Collection</p>
          <h1>{collection.label}</h1>
          <p className="collection-hub-description">{collection.description}</p>
          <p className="collection-hub-meta">{apps.length}개의 앱</p>
          <div className="collection-hub-actions">
            <Link
              className="archive-primary-action"
              href={getCollectionFilterQuery(collection)}
            >
              홈에서 조건 더 좁히기
            </Link>
            <Link className="archive-secondary-action" href="/collections">
              다른 모음 보기
            </Link>
          </div>
        </div>
        <Link className="archive-secondary-action" href="/">
          앱 아카이브로 돌아가기
        </Link>
      </header>

      {apps.length > 0 ? (
        <div aria-label={`${collection.label} 앱 목록`} className="app-list" role="list">
          {apps.map((app) => (
            <div key={app.id} role="listitem">
              <AppListItem app={app} returnHref={`/collections/${collection.id}`} />
            </div>
          ))}
        </div>
      ) : (
        <p className="collection-hub-empty">
          아직 이 모음에 공개된 앱이 없습니다.
        </p>
      )}
    </main>
  );
}
