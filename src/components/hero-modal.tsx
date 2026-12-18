import * as Dialog from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { HeroDetails } from "@/components/hero-details";
import { heroById } from "@/data/catalog";

/**
 * Окно героя. `heroId` = null — закрыто.
 * Закрывается по Esc, клику вне окна и крестику. Контрпик внутри окна открывает того героя в нём же.
 */
export function HeroModal({ heroId, onChange }: { heroId: string | null; onChange: (id: string | null) => void }) {
  const [current, setCurrent] = useState<string | null>(heroId);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (heroId) {
      setCurrent(heroId);
      box.current?.scrollTo({ top: 0 });
    }
  }, [heroId]);
  const hero = current ? heroById(current) : undefined;
  const open = heroId != null && hero != null;

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onChange(null)}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm" />
        <Dialog.Content
          ref={box}
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 max-h-[92vh] overflow-y-auto rounded-t-3xl border border-line bg-surface p-4 shadow-2xl sm:inset-x-auto sm:bottom-auto sm:top-1/2 sm:left-1/2 sm:w-[min(920px,94vw)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:p-6"
        >
          <Dialog.Title className="sr-only">{hero?.name ?? "Герой"}</Dialog.Title>
          <div className="mb-3 flex items-center justify-between gap-3">
            {hero ? (
              <Link
                to="/heroes/$heroId"
                params={{ heroId: hero.id }}
                onClick={() => onChange(null)}
                className="text-sm text-gold"
              >
                Открыть страницей →
              </Link>
            ) : (
              <span />
            )}
            <Dialog.Close
              aria-label="Закрыть"
              className="grid h-11 w-11 place-items-center rounded-full border border-line bg-surface-2 text-xl leading-none"
            >
              ×
            </Dialog.Close>
          </div>
          {hero ? <HeroDetails key={hero.id} hero={hero} inDialog onPickHero={(id) => { setCurrent(id); onChange(id); }} /> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
