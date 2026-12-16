import Link from "next/link";
import { createAppPath } from "@/lib/apps/app-slug";
import type { PublicAppRecord } from "@/lib/apps/types";
import { ArchiveFavoriteButton } from "./archive-favorite-button";
import styles from "./app-card.module.css";

interface AppCardProps {
  app: PublicAppRecord;
  isFavorite?: boolean;
  onRecordUse?: (appId: string) => void;
  onToggleFavorite?: (appId: string) => void;
  returnHref?: string;
  returnSearch?: string;
}

export function AppCard({
  app,
  isFavorite = false,
  onRecordUse,
  onToggleFavorite,
  returnHref,
  returnSearch = ""
}: AppCardProps) {
  const submeta = [app.subject, app.grade].filter(Boolean).join(" · ");
  const visibleTags = app.tags.slice(0, 4);
  const additionalTagCount = Math.max(0, app.tags.length - visibleTags.length);
  const resolvedReturnHref =
    returnHref ?? (returnSearch ? `/${returnSearch}` : !!returnSearch ? "/" : "");
  const detailHref = resolvedReturnHref
    ? `${createAppPath(app)}?return_to=${encodeURIComponent(resolvedReturnHref)}`
    : createAppPath(app);

  return (
    <article className="app-card">
      <div className="app-card-media">
        <div className="app-card-media-inner">
          {app.thumbnailUrl && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt={`${app.title} 썸네일`}
                className="app-card-thumbnail"
                decoding="async"
                loading="lazy"
                referrerPolicy="no-referrer"
                src={app.thumbnailUrl}
              />
              <div className="app-card-media-scrim" />
            </>
          )}

          <span className="app-card-media-label">
            {app.subject ?? "교사용 앱"}
          </span>
        </div>
      </div>

      <div className="app-card-body">
        <div className="app-card-header">
          <h2>{app.title}</h2>
          <p>{app.summary}</p>
        </div>

        <div className="app-card-tags" aria-label={`${app.title} 태그`}>
          {visibleTags.map((tag) => (
            <span className="tag-chip tag-chip-static" key={tag}>
              #{tag}
            </span>
          ))}
          {additionalTagCount > 0 ? (
            <span className="tag-chip tag-chip-static app-card-tag-overflow">
              +{additionalTagCount}
            </span>
          ) : null}
        </div>

        {submeta ? <p className="app-card-submeta">{submeta}</p> : null}

        <div className={styles.actionRow}>
          <Link
            aria-label={`${app.title} 자세히 보기`}
            className={styles.detailLink}
            href={detailHref}
          >
            자세히 보기
          </Link>
          {onToggleFavorite ? (
            <ArchiveFavoriteButton
              appTitle={app.title}
              isFavorite={isFavorite}
              onToggle={() => onToggleFavorite(app.id)}
            />
          ) : null}
          <a
            {...(onRecordUse ? { onClick: () => onRecordUse(app.id) } : {})}
            className="app-card-link"
            href={app.url}
            rel="noreferrer"
            target="_blank"
          >
            <span aria-hidden="true">앱 열기</span>
            <span className="sr-only">{app.title} 앱 새 창에서 열기</span>
          </a>
        </div>
      </div>
    </article>
  );
}
