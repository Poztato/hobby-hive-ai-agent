"use client";

export function TypingIndicator() {
  return (
    <div className="flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2 text-sm text-stone-500 shadow-sm">
      <span className="h-2 w-2 animate-bounce rounded-full bg-teal-600 [animation-delay:-0.2s]" />
      <span className="h-2 w-2 animate-bounce rounded-full bg-teal-600 [animation-delay:-0.1s]" />
      <span className="h-2 w-2 animate-bounce rounded-full bg-teal-600" />
      <span className="ml-1">Agent is thinking</span>
    </div>
  );
}
