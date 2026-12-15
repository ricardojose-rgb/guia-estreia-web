import { useEffect, useState } from "react";
import { Navigate, useParams, useSearchParams } from "react-router-dom";
import { tvmazeIdFor } from "../data/api";
import { useStore } from "../data/store";
import type { Anticipated } from "../data/types";
import { Empty, Spinner } from "../ui/components";

/** Abre a página de uma série a partir do id do TMDB: procura-a no guia de episódios (TVmaze) e salta para lá.
 *  Assim as capas de Descobrir/Míticos são links a sério (botão direito → abrir noutro separador). */
export default function TmdbSerie() {
  const { id } = useParams();
  const [q] = useSearchParams();
  const token = useStore((s) => s.prefs.tmdbToken);
  const [res, setRes] = useState<number | null | undefined>(undefined);
  const title = q.get("t") || "";
  useEffect(() => {
    let alive = true;
    tvmazeIdFor(token, { tmdbId: Number(id), title, originalTitle: q.get("o") || title } as Anticipated)
      .then((r) => alive && setRes(r), () => alive && setRes(null));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, token]);
  if (res === undefined) return <Spinner />;
  if (res) return <Navigate to={`/serie/${res}`} replace />;
  return <Empty title="Ainda sem página" body={`"${title}" ainda não tem página no guia de episódios. Tenta mais perto da estreia.`} />;
}
