// Séries e filmes míticos, para quando apetece rever algo mais antigo.
import { classics, type Classic } from "../data/api";
import { useStore } from "../data/store";
import { Carousel, normTitle, tmdbSerieLink, useAsync, useFollowedTitles } from "../ui/components";

const poster = (p: string | null, size = "w342") => (p ? `https://image.tmdb.org/t/p/${size}${p}` : null);
const nota = (v: number) => `★ ${v.toFixed(1).replace(".", ",")}`;

export function ClassicsSection({ kind }: { kind: "tv" | "movie" }) {
  const token = useStore((s) => s.prefs.tmdbToken);
  const rated = useAsync(() => (token ? classics(token, kind, "rated") : Promise.resolve([] as Classic[])), [token, kind]);
  const loved = useAsync(() => (token ? classics(token, kind, "loved") : Promise.resolve([] as Classic[])), [token, kind]);
  const titles = useFollowedTitles();
  const savedMovies = useStore((s) => s.movies);
  if (!token) return null;

  const items = (list: Classic[] | undefined, prefix: string) => (list ?? []).map((c, i) => ({
    key: `${prefix}${c.id}`, title: c.title, image: poster(c.poster), large: poster(c.poster, "original"),
    line1: [c.year, nota(c.vote)].filter(Boolean).join(" · "), rank: i + 1, followed: kind === "tv" ? titles.has(normTitle(c.title)) : !!savedMovies[c.id],
    to: kind === "movie" ? `/filme/${c.id}` : tmdbSerieLink(c.id, c.title, c.originalTitle),
  }));
  const word = kind === "tv" ? "Séries míticas" : "Filmes míticos";

  return (
    <>
      <h2 className="h2" style={{ marginTop: 34 }}>Para rever · {kind === "tv" ? "séries" : "filmes"} de sempre</h2>
      <p className="small muted" style={{ marginTop: -6 }}>Com pelo menos 3 anos. Dados: TMDB.</p>
      <Carousel title={`${word} · mais bem cotad${kind === "tv" ? "as" : "os"}`} items={items(rated.data, kind === "tv" ? "cr" : "mr")} />
      <Carousel title={`${word} · mais amad${kind === "tv" ? "as" : "os"}`} items={items(loved.data, kind === "tv" ? "cl" : "ml")} />
    </>
  );
}
