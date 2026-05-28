"use client";

import { Bot, User } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ChatMessage } from "@/lib/types";
import { cn } from "@/lib/utils";

export function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex gap-3 animate-slide-up", isUser && "justify-end")}>
      {!isUser && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-600 text-white">
          <Bot className="h-5 w-5" />
        </div>
      )}
      <div
        className={cn(
          "min-w-0 max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm",
          isUser
            ? "rounded-br-md bg-teal-600 text-white"
            : "rounded-bl-md border border-stone-200 bg-white text-stone-800"
        )}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        ) : (
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              a: ({ children, href }) => (
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-teal-700 underline decoration-teal-300 underline-offset-2 hover:text-teal-800"
                >
                  {children}
                </a>
              ),
              blockquote: ({ children }) => (
                <blockquote className="my-3 border-l-4 border-teal-200 pl-3 text-stone-600">
                  {children}
                </blockquote>
              ),
              code: ({ children, className }) => {
                const isBlock = Boolean(className);
                return isBlock ? (
                  <code className={cn("text-xs", className)}>{children}</code>
                ) : (
                  <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-xs text-stone-800">
                    {children}
                  </code>
                );
              },
              h1: ({ children }) => <h1 className="mb-2 text-lg font-bold text-stone-900">{children}</h1>,
              h2: ({ children }) => <h2 className="mb-2 text-base font-bold text-stone-900">{children}</h2>,
              h3: ({ children }) => <h3 className="mb-2 text-sm font-bold text-stone-900">{children}</h3>,
              hr: () => <hr className="my-4 border-stone-200" />,
              li: ({ children }) => <li className="my-1 pl-1">{children}</li>,
              ol: ({ children }) => <ol className="my-3 list-decimal pl-5">{children}</ol>,
              p: ({ children }) => <p className="mb-3 break-words last:mb-0">{children}</p>,
              pre: ({ children }) => (
                <pre className="my-3 max-w-full overflow-x-auto rounded-lg bg-stone-900 p-3 text-stone-100">
                  {children}
                </pre>
              ),
              strong: ({ children }) => <strong className="font-semibold text-stone-900">{children}</strong>,
              table: ({ children }) => (
                <div className="my-3 max-w-full overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">{children}</table>
                </div>
              ),
              tbody: ({ children }) => <tbody className="divide-y divide-stone-100">{children}</tbody>,
              td: ({ children }) => <td className="border border-stone-200 px-2 py-1 align-top">{children}</td>,
              th: ({ children }) => <th className="border border-stone-200 bg-stone-50 px-2 py-1 font-semibold">{children}</th>,
              ul: ({ children }) => <ul className="my-3 list-disc pl-5">{children}</ul>,
            }}
          >
            {message.content}
          </ReactMarkdown>
        )}
      </div>
      {isUser && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-900 text-white">
          <User className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}
