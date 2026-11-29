import { splitStem } from "@/lib/split-stem";

// Shows a shared setup in its own panel above the question. Text without a setup looks exactly as before.
export default function QuestionText({ text, size = "base" }: { text: string; size?: "base" | "sm" }) {
  const { stem, body } = splitStem(text);
  const cls = size === "sm" ? "text-sm font-medium" : "text-base";
  if (!stem) return <p className={"whitespace-pre-wrap text-neutral-900 " + cls}>{text}</p>;
  return (
    <div>
      <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-sm text-neutral-800">
        <p className="mb-1 text-2xs font-semibold uppercase tracking-wide text-neutral-600">Read the information</p>
        <p className="whitespace-pre-wrap">{stem}</p>
      </div>
      <p className={"mt-3 whitespace-pre-wrap text-neutral-900 " + cls}>{body}</p>
    </div>
  );
}
