import Link from "next/link";
import { createAppPath } from "@/lib/apps/app-slug";
import type { PublicAppRecord } from "@/lib/apps/types";
import { ArchiveFavoriteButton } from "./archive-favorite-button";

interface AppListItemProps {
  app: PublicAppRecord;
  isFavorite?: boolean;
  onRecordUse?: (appId: string) => void;
  onToggleFavorite?: (appId: string) => void;
  returnHref?: string;
  returnSearch?: string;
}

export function AppListItem({
  app,
  isFavorite = false,
  onRecordUse,
  onToggleFavorite,
  returnHref,
  returnSearch = ""
}: AppListItemProps) {
  const submeta = [app.subject, app.grade].filter(Boolean).join(" · ");
  const visibleTags = app.tags.slice(0, 3);
  const additionalTagCount = Math.max(0, app.tags.length - visibleTags.length);
  const resolvedReturnHref =
    returnHref ?? (returnSearch ? `/${returnSearch}` : !!returnSearch ? "/" : "");
  const detailHref = resolvedReturnHref
    ? `${createAppPath(app)}?return_to=${encodeURIComponent(resolvedReturnHref)}`
    : createAppPath(app);

  return (
    <article className="app-list-item">
      <div className="app-list-media">
        {app.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt={`${app.title} 썸네일`}
            className="app-list-thumbnail"
            decoding="async"
            loading="lazy"
            referrerPolicy="no-referrer"
            src={app.thumbnailUrl}
          />
        ) : (
          <span className="app-list-placeholder">{app.subject ?? "앱"}</span>
        )}
      </div>

      <div className="app-list-body">
        <div className="app-list-heading">
          <h2>{app.title}</h2>
          {submeta ? <p className="app-card-submeta">{submeta}</p> : null}
        </div>
        <p className="app-list-summary">{app.summary}</p>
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
      </div>

      <div className="app-list-actions">
        <Link
          aria-label={`${app.title} 자세히 보기`}
          className="archive-secondary-action"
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
          aria-label={`${app.title} 앱 새 창에서 열기`}
          className="archive-primary-action"
          href={app.url}
          rel="noreferrer"
          target="_blank"
        >
          앱 열기
        </a>
      </div>
    </article>
  );
}
