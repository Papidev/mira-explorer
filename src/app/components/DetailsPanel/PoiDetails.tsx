"use client";

import { useState } from "react";
import Image from "next/image";
import { PhotoIcon } from "@heroicons/react/24/outline";
import type { Poi } from "@/types/Poi";
import { PoiImageGallery } from "@/app/components/PoiImageGallery";
import { StoryContent } from "@/app/components/StoryContent";
import { ImageAttribution } from "@/app/components/ImageAttribution";
import type { usePoiStoryContent } from "@/app/components/usePoiStoryContent";
import type { PoiLinks } from "@/app/components/StoryText/useStoryText";
import { Heading } from "./Heading";

type StoryState = ReturnType<typeof usePoiStoryContent>;

/** A place's cover image, title and Story. */
export const PoiDetails = ({
  poi,
  story: { content, detail, mainImageUrl: localMainImageUrl, isLoading },
  galleryKey,
  width,
  excludedByFilters,
  onOpenPerson,
  poiLinks,
  onOpenPoi,
}: {
  poi: Poi;
  story: StoryState;
  /** Set while the place is selected; a new key reopens the gallery at its first photo. */
  galleryKey?: string;
  width: number;
  excludedByFilters: boolean;
  onOpenPerson: (personId: string) => void;
  poiLinks: PoiLinks;
  onOpenPoi?: (poiId: string) => void;
}) => {
  const [failedMainImageUrl, setFailedMainImageUrl] = useState<string | null>(null);
  const [loadedWideImageUrl, setLoadedWideImageUrl] = useState<string | null>(null);
  const mainImage = detail?.gallery.find(({ id }) => id === detail.mainImageId);
  const mainImageUrl = detail ? mainImage?.thumbnailUrl : content ? localMainImageUrl : undefined;
  const isWideImage =
    mainImage?.width && mainImage.height ? mainImage.width >= mainImage.height : null;

  return (
    <>
      {mainImageUrl && mainImageUrl !== failedMainImageUrl ? (
        <figure>
          {/* The caps keep the name in view on short screens, such as a phone held sideways, and in
              the bottom sheet preview: half the screen minus the header, handle, caption and name. */}
          <div className="bg-surface-muted relative aspect-video w-full shrink-0 overflow-hidden group-data-[snap=full]/sheet:max-h-[min(56.25vw,40dvh)] group-data-[snap=peek]/sheet:max-h-[max(4rem,calc(50dvh-12.5rem))] motion-safe:transition-[max-height] [@media(height<32rem)]:max-h-[40dvh]">
            <Image
              src={mainImageUrl}
              alt={`Main image of ${detail?.name ?? poi.name}`}
              fill
              sizes={`(min-width: 768px) ${width}px, 100vw`}
              className={
                (isWideImage ?? mainImageUrl === loadedWideImageUrl)
                  ? "object-cover"
                  : "object-contain"
              }
              onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) => {
                if (isWideImage === null && naturalWidth >= naturalHeight) {
                  setLoadedWideImageUrl(mainImageUrl);
                }
              }}
              onError={() => setFailedMainImageUrl(mainImageUrl)}
            />
            {galleryKey && detail && (
              <PoiImageGallery
                key={galleryKey}
                images={detail.gallery}
                mainImageId={detail.mainImageId}
                name={detail.name}
              />
            )}
          </div>
          {mainImage && (
            <figcaption className="text-ink-subtle px-5 py-2 text-xs/5">
              <ImageAttribution text={mainImage.attribution} /> ·{" "}
              <a
                href={mainImage.commonsPageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2"
              >
                {mainImage.license} ↗
              </a>
            </figcaption>
          )}
        </figure>
      ) : detail ? (
        <div className="bg-surface-muted text-ink-subtle flex aspect-video items-center justify-center gap-2 text-sm group-data-[snap=full]/sheet:max-h-[min(56.25vw,40dvh)] group-data-[snap=peek]/sheet:max-h-[max(4rem,calc(50dvh-12.5rem))] motion-safe:transition-[max-height] [@media(height<32rem)]:max-h-[40dvh]">
          <PhotoIcon className="size-6" aria-hidden="true" />
          Image unavailable
        </div>
      ) : null}
      <Heading>{detail?.name ?? poi.name}</Heading>
      <div className="text-ink px-5 pt-2 pb-4 text-sm/6">
        {excludedByFilters && (
          <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
            This place is excluded by your active filters.
          </p>
        )}
        {!detail && poi.shortDescription ? <p>{poi.shortDescription}</p> : null}
        {isLoading ? null : content ? (
          <StoryContent
            content={content}
            period={detail ? undefined : poi.period}
            onOpenPerson={onOpenPerson}
            poiLinks={poiLinks}
            onOpenPoi={onOpenPoi}
          />
        ) : (
          <p className="text-ink-muted mt-4">This place is unavailable.</p>
        )}
      </div>
    </>
  );
};
