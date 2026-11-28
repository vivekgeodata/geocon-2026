import React from "react";

const UNIVERSITY_SPLIT_PATTERN =
  /(Cochin University of Science (?:&|and) Technology)/i;
const UNIVERSITY_MATCH_PATTERN =
  /^Cochin University of Science (?:&|and) Technology$/i;

/**
 * Renders text while keeping "Cochin University of Science & Technology" (or "and")
 * together on a single line without mid-name line breaks.
 */
export function NoBreakUniversity({ text }: { text: string }) {
  const parts = text.split(UNIVERSITY_SPLIT_PATTERN);
  return (
    <>
      {parts.map((part, idx) =>
        UNIVERSITY_MATCH_PATTERN.test(part) ? (
          <span key={idx} className="whitespace-nowrap">
            {part}
          </span>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
}
