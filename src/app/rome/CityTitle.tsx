"use client";

import type { ReactNode } from "react";
import { useDetailsOpen } from "@/app/components/CityExplorer/useSelectedPoi";

type Props = { citySlug: string; detailsOpen: boolean; className: string; children: ReactNode };

/** The city is the page's h1 until a place or Person opens; their name then takes over. */
export const CityTitle = ({ citySlug, detailsOpen, className, children }: Props) => {
  const Title = useDetailsOpen(citySlug, detailsOpen) ? "p" : "h1";
  return <Title className={className}>{children}</Title>;
};
