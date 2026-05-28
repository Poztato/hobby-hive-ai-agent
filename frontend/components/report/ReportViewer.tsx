"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Download, FileText, RotateCcw, X } from "lucide-react";

export function ReportViewer({
  html,
  fallbackText,
  open,
  onOpenChange,
  onStartOver,
}: {
  html?: string;
  fallbackText: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStartOver: () => void;
}) {
  const download = () => {
    const blob = new Blob([html || fallbackText], { type: html ? "text/html" : "text/plain" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = html ? "hobby-hive-report.html" : "hobby-hive-report.txt";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-stone-950/40" />
        <Dialog.Content className="fixed inset-x-3 top-4 z-50 mx-auto flex max-h-[92vh] max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl sm:top-8">
          <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-5 py-4">
            <Dialog.Title className="flex items-center gap-2 text-lg font-bold tracking-tight text-stone-900">
              <FileText className="h-5 w-5 text-teal-600" />
              Your starter kit report
            </Dialog.Title>
            <Dialog.Close className="rounded-full p-2 text-stone-500 hover:bg-stone-100">
              <X className="h-5 w-5" />
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-auto bg-stone-50 p-4">
            {html ? (
              <iframe title="Starter kit report" srcDoc={html} className="h-[68vh] w-full rounded-lg border border-stone-200 bg-white" />
            ) : (
              <pre className="min-h-[60vh] whitespace-pre-wrap rounded-lg border border-stone-200 bg-white p-5 text-sm leading-6 text-stone-800">
                {fallbackText}
              </pre>
            )}
          </div>
          <div className="flex flex-wrap justify-end gap-2 border-t border-stone-200 px-5 py-4">
            <button type="button" onClick={download} className="inline-flex h-10 items-center gap-2 rounded-full bg-teal-600 px-4 text-sm font-semibold text-white hover:bg-teal-700">
              <Download className="h-4 w-4" />
              Download
            </button>
            <button type="button" onClick={onStartOver} className="inline-flex h-10 items-center gap-2 rounded-full border border-stone-200 bg-white px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50">
              <RotateCcw className="h-4 w-4" />
              Start over
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
