"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const POPULAR_SUBJECTS = [
  { code: "COMP SCI", name: "Computer Sciences" },
  { code: "MATH", name: "Mathematics" },
  { code: "STAT", name: "Statistics" },
  { code: "ECON", name: "Economics" },
  { code: "PSYCH", name: "Psychology" },
  { code: "CHEM", name: "Chemistry" },
  { code: "BIOL", name: "Biology" },
  { code: "ENGL", name: "English" },
  { code: "HIST", name: "History" },
  { code: "PHYS", name: "Physics" },
];

const CREDIT_OPTIONS = ["1", "2", "3", "4", "5", "6+"];

const BREADTH_OPTIONS = [
  "Humanities",
  "Literature",
  "Natural Science",
  "Social Studies",
  "Quantitative Reasoning A",
  "Quantitative Reasoning B",
  "Communication A",
  "Communication B",
  "Ethnic Studies",
];

interface CourseFiltersProps {
  totalCount?: number;
}

export function CourseFilters({ totalCount }: CourseFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const getParam = (key: string) => searchParams.get(key) ?? "";
  const subject = getParam("subject");
  const credits = getParam("credits");
  const breadth = getParam("breadth");

  const updateParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      params.delete("page");
      router.push(`?${params.toString()}`);
    },
    [router, searchParams]
  );

  const clearAll = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("subject");
    params.delete("credits");
    params.delete("breadth");
    params.delete("page");
    router.push(`?${params.toString()}`);
  };

  const hasFilters = subject || credits || breadth;

  return (
    <div className="space-y-5">
      {/* Results count */}
      {totalCount != null && (
        <div className="text-sm text-gray-500">
          <span className="font-semibold text-gray-900">{totalCount}</span>{" "}
          course{totalCount !== 1 ? "s" : ""} found
        </div>
      )}

      {/* Active filters */}
      {hasFilters && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Active Filters
            </span>
            <button
              onClick={clearAll}
              className="text-xs text-[#C5050C] hover:underline"
            >
              Clear all
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {subject && (
              <Badge variant="uwlight" className="gap-1 cursor-pointer" onClick={() => updateParam("subject", "")}>
                {subject}
                <X className="h-3 w-3" />
              </Badge>
            )}
            {credits && (
              <Badge variant="uwlight" className="gap-1 cursor-pointer" onClick={() => updateParam("credits", "")}>
                {credits} credits
                <X className="h-3 w-3" />
              </Badge>
            )}
            {breadth && (
              <Badge variant="uwlight" className="gap-1 cursor-pointer" onClick={() => updateParam("breadth", "")}>
                {breadth}
                <X className="h-3 w-3" />
              </Badge>
            )}
          </div>
        </div>
      )}

      {/* Subject filter */}
      <div>
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Subject
        </h3>
        <div className="space-y-1">
          {POPULAR_SUBJECTS.map((s) => (
            <button
              key={s.code}
              onClick={() =>
                updateParam("subject", subject === s.code ? "" : s.code)
              }
              className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors text-left ${
                subject === s.code
                  ? "bg-red-50 text-[#C5050C] font-medium"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              <span>{s.name}</span>
              <span className="text-xs font-mono text-gray-400">{s.code}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Credits filter */}
      <div>
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Credits
        </h3>
        <div className="flex flex-wrap gap-2">
          {CREDIT_OPTIONS.map((c) => (
            <button
              key={c}
              onClick={() => updateParam("credits", credits === c ? "" : c)}
              className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                credits === c
                  ? "border-[#C5050C] bg-red-50 text-[#C5050C]"
                  : "border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Breadth filter */}
      <div>
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Breadth Requirement
        </h3>
        <div className="space-y-1">
          {BREADTH_OPTIONS.map((b) => (
            <button
              key={b}
              onClick={() =>
                updateParam("breadth", breadth === b ? "" : b)
              }
              className={`w-full rounded-lg px-3 py-2 text-sm transition-colors text-left ${
                breadth === b
                  ? "bg-red-50 text-[#C5050C] font-medium"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
