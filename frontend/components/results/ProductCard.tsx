"use client";

import { ExternalLink, RefreshCw, Trash2, Star } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatRm } from "@/lib/utils";

export function ProductCard({
  product,
  onSwap,
  onRemove,
}: {
  product: Product;
  onSwap: () => void;
  onRemove: () => void;
}) {
  const title = product.name ?? product.product_name;

  return (
    <article className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold text-stone-900">{title}</h3>
            {product.category && (
              <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold capitalize text-teal-700">
                {product.category.replace("_", " ")}
              </span>
            )}
          </div>
          {product.why_recommended && <p className="mt-1 text-sm text-stone-600">{product.why_recommended}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-stone-500">
            {product.rating && (
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {product.rating} {product.review_count ? `(${product.review_count})` : ""}
              </span>
            )}
            <span>{product.source || "agent recommendation"}</span>
          </div>
        </div>
        <p className="price shrink-0 text-lg">{formatRm(product.price_myr)}</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <a
          href={product.url || "#"}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center gap-2 rounded-full bg-teal-600 px-3 text-sm font-semibold text-white transition-colors hover:bg-teal-700 aria-disabled:pointer-events-none aria-disabled:opacity-50"
          aria-disabled={!product.url}
        >
          <ExternalLink className="h-4 w-4" />
          View
        </a>
        <button onClick={onSwap} type="button" className="inline-flex h-9 items-center gap-2 rounded-full border border-stone-200 bg-white px-3 text-sm font-semibold text-stone-700 hover:bg-stone-50">
          <RefreshCw className="h-4 w-4" />
          Swap
        </button>
        <button onClick={onRemove} type="button" className="inline-flex h-9 items-center gap-2 rounded-full border border-stone-200 bg-white px-3 text-sm font-semibold text-stone-700 hover:bg-stone-50">
          <Trash2 className="h-4 w-4" />
          Remove
        </button>
      </div>
    </article>
  );
}
