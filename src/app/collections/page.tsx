import type { Metadata } from "next";
import Link from "next/link";
import { listStaticPublicApps } from "@/lib/apps/static-public-apps";
import {
  ARCHIVE_COLLECTIONS,
  getCollectionCounts
} from "@/features/archive/archive-collections-data";
import { SITE_NAME } from "@/lib/seo/site-url";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: `수업 모음 | ${SITE_NAME}`,
  description:
    "학년·교과·수업 방식별로 정리한 교실 웹앱 모음입니다. 초등 과학, 수학, 교사 업무 도구, 활동형 수업을 한눈에 살펴보세요.",
  alternates: {
    canonical: "/collections"
  }
};

export default function CollectionsIndexPage() {
  const apps = listStaticPublicApps();
  const counts = getCollectionCounts(apps);

  return (
    <main className="page-shell collection-hub-page">
      <header className="collection-hub-header">
        <div>
          <p className="eyebrow">Curated Collections</p>
          <h1>수업 모음</h1>
          <p className="collection-hub-description">
            학년·교과·수업 방식별로 앱을 묶어 두었습니다. 모음을 고르면 해당
            앱만 모아서 보고, 홈에서 조건을 더 좁힐 수 있습니다.
          </p>
        </div>
        <Link className="archive-secondary-action" href="/">
          앱 아카이브로 돌아가기
        </Link>
      </header>

      <div className="collection-hub-grid">
        {ARCHIVE_COLLECTIONS.map((collection) => (
          <article className="collection-hub-card" key={collection.id}>
            <p className="collection-hub-count">{counts[collection.id]}개 앱</p>
            <h2>
              <Link href={`/collections/${collection.id}`}>
                {collection.label}
              </Link>
            </h2>
            <p>{collection.description}</p>
          </article>
        ))}
      </div>
    </main>
  );
}
