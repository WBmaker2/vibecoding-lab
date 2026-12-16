import { ARCHIVE_COLLECTIONS } from "@/features/archive/archive-collections-data";
import { generateMetadata, generateStaticParams } from "./page";

describe("static collection hub route", () => {
  it("pre-generates every curated collection", () => {
    expect(generateStaticParams()).toEqual(
      ARCHIVE_COLLECTIONS.map((collection) => ({ slug: collection.id }))
    );
  });

  it("returns collection-specific canonical metadata", async () => {
    const collection = ARCHIVE_COLLECTIONS[0];
    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: collection.id })
    });

    expect(metadata.title).toContain(collection.label);
    expect(metadata.description).toBe(collection.description);
    expect(metadata.alternates).toEqual({
      canonical: `/collections/${collection.id}`
    });
  });

  it("marks unknown collections as not indexable", async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: "unknown" })
    });

    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
