import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { HeroDetails } from "@/components/hero-details";
import { heroById } from "@/data/catalog";

export const Route = createFileRoute("/heroes/$heroId")({ component: HeroPage });

function HeroPage() {
  const { heroId } = Route.useParams();
  const hero = heroById(heroId);
  const router = useRouter();
  if (!hero) {
    return (
      <div>
        <h1 className="text-4xl">Герой не найден</h1>
        <Link to="/heroes" className="text-gold">К ростеру</Link>
      </div>
    );
  }
  return (
    <article className="overflow-hidden rounded-2xl border border-gold/50 bg-surface shadow-[0_0_0_1px_rgba(224,177,90,0.15)]">
      <header className="flex items-center gap-2 border-b border-line bg-surface-2 px-3 py-2">
        <button type="button" onClick={() => router.history.back()} className="rounded-full px-3 py-1 text-sm text-gold">
          Закрыть
        </button>
        <p className="min-w-0 flex-1 truncate text-center font-display text-xl">{hero.name}</p>
        <span className="w-16 text-right text-xs text-gold">{hero.tier}</span>
      </header>
      <div className="p-4">
        <HeroDetails key={hero.id} hero={hero} showTier={false} />
      </div>
    </article>
  );
}
