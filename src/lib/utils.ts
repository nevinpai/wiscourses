import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugToCourseIdentifier(slug: string): {
  subjectCode: string;
  number: string;
} {
  const parts = slug.split("-");
  if (parts.length < 2) {
    return { subjectCode: slug, number: "" };
  }
  // Handle slugs like "comp-sci-200" or "cs-577"
  // Last part is the number, rest is subject code
  const number = parts[parts.length - 1];
  const subjectCode = parts.slice(0, -1).join(" ").toUpperCase();
  return { subjectCode, number };
}

export function courseToSlug(subjectCode: string, number: string): string {
  return `${subjectCode.toLowerCase().replace(/\s+/g, "-")}-${number}`;
}

export function formatRating(rating: number | null | undefined): string {
  if (rating == null) return "N/A";
  return rating.toFixed(1);
}

export function getRatingColor(rating: number | null | undefined): string {
  if (rating == null) return "text-gray-400";
  if (rating >= 4) return "text-green-600";
  if (rating >= 3) return "text-yellow-500";
  return "text-red-500";
}

export function getRatingBg(rating: number | null | undefined): string {
  if (rating == null) return "bg-gray-100 text-gray-500";
  if (rating >= 4) return "bg-green-50 text-green-700 border-green-200";
  if (rating >= 3) return "bg-yellow-50 text-yellow-700 border-yellow-200";
  return "bg-red-50 text-red-700 border-red-200";
}
