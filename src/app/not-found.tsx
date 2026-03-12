import Link from "next/link";
import { GraduationCap, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[calc(100vh-56px)] bg-gray-50 flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-red-50 mb-6 mx-auto">
          <SearchX className="h-10 w-10 text-[#C5050C]" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Page not found
        </h1>
        <p className="text-gray-500 mb-8">
          The page you&apos;re looking for doesn&apos;t exist. Try searching for
          a course instead.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C5050C] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#9b0000]"
          >
            <GraduationCap className="h-4 w-4" />
            Go to homepage
          </Link>
          <Link
            href="/search"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
          >
            Search courses
          </Link>
        </div>
      </div>
    </div>
  );
}
