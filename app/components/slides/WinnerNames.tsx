import { Fragment } from "react";
import { nameParts } from "../../lib/typo";

/** Le ou les prénoms élus, en grand ; un prénom composé ne se coupe jamais en deux, quitte à être écrit plus petit */
export default function WinnerNames({ names }: { names: string[] }) {
  const parts = nameParts(names);
  const longest = Math.max(...parts.map((p) => p.length));
  const size = parts.length > 2 || longest > 18 ? "text-grand" : parts.length > 1 || longest > 8 ? "text-question" : "text-geant";
  return (
    <span className={`block ${size}`}>
      {parts.map((part, i) => (
        <Fragment key={part}>
          {i > 0 && (i === parts.length - 1 ? " et " : ", ")}
          <span className="whitespace-nowrap">{part}</span>
        </Fragment>
      ))}
    </span>
  );
}
