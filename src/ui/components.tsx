import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { carouselPos } from "./memory";
import { Link } from "react-router-dom";
import { openResolved, rtSearch, rtUrl, type Ids } from "../data/links";
import { Check, ChevronLeft, ChevronRight, Play, Plus, X } from "lucide-react";
import { largeImage, type TrailerRef } from "../data/api";
import { dismissToast, useStore } from "../data/store";
import type { Scores } from "../data/types";
import { relativeDay, shortDate } from "../data/dates";

/** Cor estável por canal, para a capa de reserva quando não há imagem. */
function channelColor(channel?: string | null): string {
  const c = (channel ?? "").toLowerCase();
  if (c.includes("netflix")) return "#b81d24";
  if (c.includes("hbo")) return "#5b2dcc";
  if (c.includes("apple")) return "#2f2f33";
  if (c.includes("disney")) return "#113ccf";
  if (c.includes("prime") || c.includes("amazon")) return "#00769a";
  if (c.includes("hulu")) return "#128f4e";
  if (c.includes("paramount") || c.includes("cbs")) return "#0b57d0";
  if (c.includes("peacock") || c.includes("nbc")) return "#8a5a00";
  return "#4353e8";
}

const initials = (t: string) =>
  t.split(/[\s:\-]+/).filter((w) => w && /[\p{L}\p{N}]/u.test(w[0])).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";

/** Poster com capa de reserva. Com zoomable, clicar abre a imagem em grande. */
export function Poster({ src, large, title, channel, width, zoomable = true, rank, followed }: {
  src?: string | null; large?: string | null; title: string; channel?: string | null; width: number | string; zoomable?: boolean; rank?: number; followed?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const show = src && !failed;
  return (
    <>
      <div
        className={`poster${zoomable && show ? " zoomable" : ""}${followed ? " is-followed" : ""}`}
        style={{ width }}
        onClick={zoomable && show ? (e) => { e.preventDefault(); e.stopPropagation(); setOpen(true); } : undefined}
        role={zoomable && show ? "button" : undefined}
        aria-label={zoomable && show ? `Ver imagem de ${title} em grande` : undefined}
      >
        {(!show || !loaded) && <div className="mono" style={{ background: channelColor(channel) }}>{initials(title)}</div>}
        {show && <img src={src!} alt="" loading="lazy" style={{ opacity: loaded ? 1 : 0 }} onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />}
        {followed && <span className="following-strip">✓ A SEGUIR</span>}
        {(rank != null || followed) && <span className={`rank${followed ? " followed" : ""}`}>{followed && <Check size={13} strokeWidth={3} aria-label="A seguir" />}{rank}</span>}
      </div>
      {open && <ImageViewer src={large ?? largeImage(src) ?? src!} fallback={src!} title={title} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Imagem em ecrã inteiro. Clique para ampliar; Esc ou clique fora para fechar. */
export function ImageViewer({ src, fallback, title, onClose }: { src: string; fallback: string; title: string; onClose: () => void }) {
  const [url, setUrl] = useState(fallback);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    // Mostra logo a pequena e troca pela grande quando carregar
    const img = new Image();
    img.onload = () => setUrl(src);
    img.src = src;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [src, onClose]);
  return (
    <div className="viewer" onClick={onClose} onWheel={(e) => setZoom((z) => Math.min(4, Math.max(1, z - e.deltaY / 400)))}>
      <button className="close" aria-label="Fechar" onClick={onClose}><X size={22} /></button>
      <img
        src={url} alt={title}
        style={{ transform: `scale(${zoom})`, cursor: zoom > 1 ? "zoom-out" : "zoom-in" }}
        onClick={(e) => { e.stopPropagation(); setZoom((z) => (z > 1 ? 1 : 2)); }}
      />
      <div className="cap">{title}</div>
    </div>
  );
}

export type TagKind = "mine" | "new" | "ret" | "film";
export const Tag = ({ kind, children }: { kind: TagKind; children: ReactNode }) => <span className={`tag ${kind}`}>{children}</span>;

/** Botão de seguir: ＋, depois indicador, depois pílula verde "A seguir". */
export function FollowButton({ followed, loading, onClick }: { followed: boolean; loading?: boolean; onClick: () => void }) {
  if (followed) return <span className="following"><Check size={15} strokeWidth={3} />A seguir</span>;
  if (loading) return <span className="follow" style={{ background: "none" }}><span className="spinner" /></span>;
  return (
    <button className="follow" title="Seguir" aria-label="Seguir" onClick={(e) => { e.preventDefault(); e.stopPropagation(); onClick(); }}>
      <Plus size={20} strokeWidth={2.6} />
    </button>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="segmented" role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={o.value === value} className={o.value === value ? "on" : ""} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Chips<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="chips">
      {options.map((o) => (
        <button key={o.value} className={`chip${o.value === value ? " on" : ""}`} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function DayHeader({ date, today }: { date: string; today: string }) {
  const near = [today].includes(date) || relativeDay(date, today).length < 8;
  return (
    <div className={`day${date === today ? " today" : ""}`} data-anchor={`d-${date}`}>
      <span className="label">{relativeDay(date, today)}</span>
      {near && <span className="muted small">{shortDate(date)}</span>}
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return <div className="empty"><h3>{title}</h3><p>{body}</p>{action}</div>;
}

export const Spinner = () => <div className="center"><span className="spinner" /></div>;

const SCORE_META: Record<string, { label: string; title: string }> = {
  imdb: { label: "IMDb", title: "IMDb" },
  tomatoes: { label: "", title: "Rotten Tomatoes (críticos)" },
  popcorn: { label: "", title: "Rotten Tomatoes (público)" },
  metacritic: { label: "Metacritic", title: "Metacritic" },
  tmdb: { label: "TMDB", title: "TMDB" },
  letterboxd: { label: "Letterboxd", title: "Letterboxd" },
  trakt: { label: "Trakt", title: "Trakt" },
  myanimelist: { label: "MAL", title: "MyAnimeList" },
};

function ScoreItemChip({ it, imdbId, rtQuery, ids }: { it: import("../data/types").ScoreItem; imdbId?: string | null; rtQuery?: string; ids?: Ids }) {
  const meta = SCORE_META[it.source] ?? { label: it.source, title: it.source };
  const votes = it.votes ? ` · ${it.votes.toLocaleString("pt-PT")} votos` : "";
  let cls = "score tm", icon = "";
  if (it.source === "imdb") cls = "score imdb";
  else if (it.source === "tomatoes") { cls = `score rt ${it.pct >= 60 ? "fresh" : "rotten"}`; icon = "🍅"; }
  else if (it.source === "popcorn") { cls = `score pop ${it.pct >= 60 ? "fresh" : "rotten"}`; icon = "🍿"; }
  else if (it.source === "metacritic") cls = `score mc ${it.pct >= 61 ? "good" : it.pct >= 40 ? "mixed" : "bad"}`;
  const href = it.source === "imdb" && imdbId ? `https://www.imdb.com/title/${imdbId}/`
    : (it.source === "tomatoes" || it.source === "popcorn") && rtQuery ? rtSearch(rtQuery) : undefined;
  const isRt = it.source === "tomatoes" || it.source === "popcorn";
  const inner = <>{icon && <span aria-hidden="true">{icon}</span>}{meta.label && <small>{meta.label.toUpperCase()}</small>}{it.text}</>;
  const rtIds: Ids = { ...ids, imdb: ids?.imdb ?? imdbId };
  return href
    ? <a className={cls} href={href} target="_blank" rel="noopener" title={meta.title + votes}
        onClick={isRt && rtQuery ? (e) => { e.stopPropagation(); openResolved(e, () => rtUrl(rtIds, rtQuery)); } : (e) => e.stopPropagation()}>{inner}</a>
    : <span className={cls} title={meta.title + votes}>{inner}</span>;
}

/** Pontuações que não mostramos. */
const HIDDEN_SCORES = new Set(["trakt", "tmdb", "letterboxd"]);

export function ScoreChips({ scores, title, ids }: { scores: Scores | null | undefined; title?: string; ids?: Ids }) {
  if (!scores) return null;
  if (scores.all?.length) {
    return (
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {scores.all.filter((it) => !HIDDEN_SCORES.has(it.source)).map((it) => <ScoreItemChip key={it.source} it={it} imdbId={scores.imdbId} rtQuery={title} ids={ids} />)}
      </div>
    );
  }
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {scores.imdb && (
        <a className="score imdb" href={scores.imdbId ? `https://www.imdb.com/title/${scores.imdbId}/` : undefined} target="_blank" rel="noopener">
          <small>IMDB</small>{scores.imdb}/10
        </a>
      )}
      {scores.rottenTomatoes && <span className="score rt fresh"><span aria-hidden="true">🍅</span>{scores.rottenTomatoes}</span>}
      {!scores.imdb && scores.tvmaze != null && <span className="score tm"><small>TVMAZE</small>{scores.tvmaze.toFixed(1).replace(".", ",")}/10</span>}
    </div>
  );
}

export function AniScore({ score }: { score: number }) {
  const bg = score >= 75 ? "#1f8a5b" : score >= 60 ? "#b7791f" : "#6b7280";
  return <span className="score ani" style={{ background: bg }}>{score}%</span>;
}

/** Link para a página de uma série que só tem id do TMDB (a página /tmdb/tv/:id encontra-a no guia de episódios). */
export const tmdbSerieLink = (tmdbId: number, title: string, originalTitle?: string | null) =>
  `/tmdb/tv/${tmdbId}?t=${encodeURIComponent(title)}&o=${encodeURIComponent(originalTitle || title)}`;

export interface CarouselItem {
  key: string; title: string; image?: string | null; large?: string | null;
  line1?: string | null; line2?: string | null; rank?: number; followed?: boolean; loading?: boolean; onClick?: () => void; href?: string;
  /** página do próprio site: fica um link a sério (botão direito → abrir noutro separador) */
  to?: string;
}

export function Carousel({ title, items }: { title: string; items: CarouselItem[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);
  // Repor a posição horizontal ao voltar à página
  useEffect(() => {
    const el = ref.current, x = carouselPos.get(title);
    if (el && x && items.length) { el.scrollLeft = x; update(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length > 0]);
  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update, items.length]);
  const page = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };
  if (!items.length) return null;
  return (
    <section className={`carousel-wrap${edges.end ? " at-end" : ""}`} data-anchor={`c-${title}`}>
      <h2 className="h2">{title}</h2>
      {!edges.start && <button className="car-arrow left" aria-label="Anterior" onClick={() => page(-1)}><ChevronLeft size={24} /></button>}
      {!edges.end && <button className="car-arrow right" aria-label="Seguinte" onClick={() => page(1)}><ChevronRight size={24} /></button>}
      <div className="carousel" ref={ref} onScroll={() => { update(); if (ref.current) carouselPos.set(title, ref.current.scrollLeft); }}>
        {items.map((it) => {
          const inner = (
            <>
              <div style={{ position: "relative" }}>
                <Poster src={it.image} large={it.large} title={it.title} width="100%" zoomable={false} rank={it.rank} followed={it.followed} />
                {it.loading && <div className="center" style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.35)", borderRadius: 12 }}><span className="spinner" /></div>}
              </div>
              <span className="clamp2" style={{ fontWeight: 800 }}>{it.title}</span>
              {it.line1 && <span className="small primary-text clamp1">{it.line1}</span>}
              {it.line2 && <span className="small muted clamp1">{it.line2}</span>}
            </>
          );
          return it.href
            ? <a key={it.key} className="item" href={it.href} target="_blank" rel="noopener">{inner}</a>
            : it.to
              ? <Link key={it.key} className="item" to={it.to}>{inner}</Link>
              : <button key={it.key} className="item" onClick={it.onClick} disabled={it.loading}>{inner}</button>;
        })}
      </div>
    </section>
  );
}

export function Toasts() {
  const toast = useStore((s) => s.toast);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(dismissToast, toast.action ? 7000 : 3500);
    return () => clearTimeout(t);
  }, [toast]);
  if (!toast) return null;
  return (
    <div className="toast" role="status" key={toast.id}>
      <span>{toast.text}</span>
      {toast.actionLabel && <button onClick={() => { toast.action?.(); dismissToast(); }}>{toast.actionLabel}</button>}
    </div>
  );
}

/** Carrega dados assíncronos com estado de carregamento e erro. */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data?: T; error?: unknown; loading: boolean }>({ loading: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: undefined }));
    load().then((data) => alive && setState({ data, loading: false }), (error) => alive && setState({ error, loading: false }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return { ...state, reload: () => setN((x) => x + 1) };
}


const embedUrl = (t: TrailerRef) =>
  // sem legendas: hl=en evita que o YouTube as ligue sozinho (língua do browser ≠ língua do vídeo)
  t.site === "youtube" ? `https://www.youtube.com/embed/${t.id}?autoplay=1&rel=0&playsinline=1&hl=en&cc_load_policy=0&cc_lang_pref=en&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`
  : t.site === "vimeo" ? `https://player.vimeo.com/video/${t.id}?autoplay=1`
  : `https://www.dailymotion.com/embed/video/${t.id}?autoplay=1`;
const watchUrl = (t: TrailerRef) =>
  t.site === "youtube" ? `https://www.youtube.com/watch?v=${t.id}` : t.site === "vimeo" ? `https://vimeo.com/${t.id}` : `https://www.dailymotion.com/video/${t.id}`;
const SITE_NAME = { youtube: "YouTube", vimeo: "Vimeo", dailymotion: "Dailymotion" } as const;
/** Desliga as legendas do leitor do YouTube (vai repetindo uns segundos, até o leitor estar pronto). */
function semLegendas(f: HTMLIFrameElement) {
  const send = (o: object) => { try { f.contentWindow?.postMessage(JSON.stringify(o), "*"); } catch { /* nada */ } };
  let n = 0;
  const id = window.setInterval(() => {
    send({ event: "listening", id: 1 });
    send({ event: "command", func: "unloadModule", args: ["captions"] });
    send({ event: "command", func: "unloadModule", args: ["cc"] });
    if (++n > 20) window.clearInterval(id);
  }, 500);
}

/** Botão que abre o trailer numa janela da própria página. Sem trailer encontrado, abre a pesquisa no YouTube. */
export function TrailerButton({ resolve, query }: { resolve: () => Promise<TrailerRef | null>; query: string }) {
  const [busy, setBusy] = useState(false);
  const [t, setT] = useState<TrailerRef | null>(null);
  const open = async () => {
    setBusy(true);
    const r = await resolve().catch(() => null);
    setBusy(false);
    if (r) setT(r);
    else window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query + " official trailer")}`, "_blank", "noopener");
  };
  useEffect(() => {
    if (!t) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setT(null); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [t]);
  return (
    <>
      <button className="btn ghost" disabled={busy} onClick={open}><Play size={14} fill="currentColor" />{busy ? "A procurar…" : "Trailer"}</button>
      {t && (
        <div className="trailer-back" onClick={() => setT(null)} role="dialog" aria-label="Trailer">
          <div className="trailer-box" onClick={(e) => e.stopPropagation()}>
            <div className="trailer-frame">
              <iframe src={embedUrl(t)} title="Trailer" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
                onLoad={t.site === "youtube" ? (e) => semLegendas(e.currentTarget) : undefined} />
            </div>
            <div className="trailer-actions">
              <a className="btn tonal" href={watchUrl(t)} target="_blank" rel="noopener">Abrir no {SITE_NAME[t.site]}</a>
              <button className="btn ghost" onClick={() => setT(null)}>Fechar</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Título sem acentos, maiúsculas nem pontuação, para reconhecer a mesma série em fontes diferentes. */
export const normTitle = (s: string) => s.normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Títulos (normalizados) das séries e animes que segues. */
export function useFollowedTitles(): Set<string> {
  const shows = useStore((s) => s.shows);
  return useMemo(() => new Set(Object.values(shows).map((x) => normTitle(x.name))), [shows]);
}
