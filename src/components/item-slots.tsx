import { useState } from "react";
import { itemById } from "@/data/catalog";

/**
 * Иконка предмета. Сначала ищет настоящий арт public/items/<id>.png (положите файлы с именем id предмета),
 * если его нет — берёт нарисованный значок public/items/<id>.svg.
 */
export function ItemIcon({ id, size, className = "" }: { id: string; size: number; className?: string }) {
  const [src, setSrc] = useState(`/items/${id}.png`);
  return (
    <img
      key={id}
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={() => setSrc((cur) => (cur.endsWith(".png") ? `/items/${id}.svg` : cur))}
      className={className}
    />
  );
}

/** Сборка предметов: круглые иконки, «Слот N», русское и английское название. */
export function ItemSlots({
  ids,
  situational,
  compact = false,
}: {
  ids: string[];
  situational?: string;
  compact?: boolean;
}) {
  const slots = ids.filter(Boolean).map((id, i) => ({ id, label: `Слот ${i + 1}` }));
  if (situational) slots.push({ id: situational, label: "Ситуативно" });
  return (
    <ul className={`grid gap-x-2 gap-y-4 ${compact ? "grid-cols-3 sm:grid-cols-7" : "grid-cols-2 sm:grid-cols-4 lg:grid-cols-7"}`}>
      {slots.map(({ id, label }, i) => {
        const item = itemById(id);
        if (!item) return null;
        return (
          <li key={`${id}-${i}`} className="min-w-0">
            <ItemIcon
              id={id}
              size={compact ? 56 : 64}
              className={`mb-1.5 object-contain ${compact ? "h-14 w-14" : "h-16 w-16"} ${label === "Ситуативно" ? "opacity-80 saturate-75" : ""}`}
            />
            <p className={`font-semibold ${compact ? "text-xs" : "text-sm"} ${label === "Ситуативно" ? "text-gold" : ""}`}>{label}</p>
            <p className={`leading-snug text-muted ${compact ? "text-xs" : "text-sm"}`}>
              {item.name}
              {compact ? null : <span className="block">({item.en})</span>}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
