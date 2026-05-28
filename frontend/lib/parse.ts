import type { BudgetSummary, ChatMessage, Place, Product } from "./types";

function numberFrom(text: string) {
  const match = text.replace(/,/g, "").match(/RM\s*([0-9]+(?:\.[0-9]+)?)/i);
  return match ? Number(match[1]) : null;
}

export function extractReportHtml(content: string) {
  const htmlBlock = content.match(/```html\s*([\s\S]*?)```/i);
  if (htmlBlock) return htmlBlock[1];
  const htmlDoc = content.match(/<!doctype html[\s\S]*<\/html>|<html[\s\S]*<\/html>/i);
  return htmlDoc?.[0];
}

export function extractProducts(content: string): Product[] {
  const lines = content.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const products: Product[] = [];

  for (const line of lines) {
    if (!/RM\s*[0-9]/i.test(line)) continue;
    const price = numberFrom(line);
    const url = line.match(/https?:\/\/\S+/)?.[0]?.replace(/[).,]+$/, "") ?? "";
    const cleaned = line
      .replace(/^[-*]\s*/, "")
      .replace(/\*\*/g, "")
      .replace(/https?:\/\/\S+/, "")
      .replace(/\s+-\s+RM\s*[0-9.,]+.*/i, "")
      .replace(/\s+RM\s*[0-9.,]+.*/i, "")
      .trim();

    if (cleaned.length > 2) {
      products.push({
        product_name: cleaned.slice(0, 100),
        name: cleaned.slice(0, 100),
        price_myr: price,
        source: url ? new URL(url).hostname : "agent recommendation",
        url,
        category: products.length < 4 ? "essential" : "recommended",
      });
    }
  }

  return products.slice(0, 12);
}

export function extractBudget(content: string, budget: number, products: Product[]): BudgetSummary {
  const totalMatch =
    content.match(/(?:total|grand total|cost)[^R]{0,24}RM\s*([0-9,]+(?:\.[0-9]+)?)/i) ??
    content.match(/RM\s*([0-9,]+(?:\.[0-9]+)?)/i);
  const productTotal = products.reduce((sum, item) => sum + (item.price_myr ?? 0), 0);
  const total = totalMatch ? Number(totalMatch[1].replace(/,/g, "")) : productTotal;
  const remaining = budget - total;

  return {
    total_cost_myr: total,
    shipping_buffer_myr: Math.round(budget * 0.05 * 100) / 100,
    grand_total_myr: total,
    budget_myr: budget,
    remaining_myr: remaining,
    utilization_pct: budget > 0 ? Math.min(100, Math.round((total / budget) * 1000) / 10) : 0,
    items_selected: products.length,
    items_excluded: 0,
  };
}

export function richenMessage(message: ChatMessage, budget: number): ChatMessage {
  const products = extractProducts(message.content);
  const report_html = extractReportHtml(message.content);
  const places: Place[] = [];

  return {
    ...message,
    products: products.length ? products : undefined,
    budget: products.length ? extractBudget(message.content, budget, products) : undefined,
    places: places.length ? places : undefined,
    report_html,
  };
}
