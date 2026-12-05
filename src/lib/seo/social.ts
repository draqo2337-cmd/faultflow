import type { Metadata } from "next";
import { absoluteUrl } from "@/lib/seo";

type SocialMetadataOptions = {
  path: string;
  title: string;
  description: string;
  imagePath?: string;
  type?: "website" | "article";
};

/** Build aligned, route-specific social cards with explicit absolute image URLs. */
export function socialMetadata({
  path,
  title,
  description,
  imagePath = "/opengraph-image",
  type = "website",
}: SocialMetadataOptions): Pick<Metadata, "openGraph" | "twitter"> {
  const imageUrl = absoluteUrl(imagePath);
  return {
    openGraph: {
      title,
      description,
      url: path,
      type,
      images: [{ url: imageUrl, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}
