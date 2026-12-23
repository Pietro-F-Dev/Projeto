"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { boardRows, boardStatus, type BoardStatus } from "./year-board-data";

const LAST_DAY = 364;
/** 28 de julho: três semanas antes da data limite do aluguel. */
const REST_DAY = 208;
const PLAY_MS = 7000;

const months = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const dayName = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" });
const formatDay = (day: number) => dayName.format(new Date(Date.UTC(2027, 0, 1 + day)));
const percent = (day: number) => (day / (LAST_DAY + 1)) * 100;

const chips: Record<BoardStatus["kind"], string> = {
  ok: "bg-white/10 text-white",
  soon: "bg-highlight text-pine",
  late: "bg-[oklch(0.66_0.18_30)] text-pine",
  done: "bg-leaf text-pine",
};

export function YearBoard() {
  // Sem JavaScript ou sem movimento, a imagem já nasce no ponto final.
  const [day, setDay] = useState(REST_DAY);
  const frame = useRef(0);

  function play() {
    cancelAnimationFrame(frame.current);
    let startedAt: number | undefined;
    const step = (now: number) => {
      startedAt ??= now;
      const progress = Math.min(1, (now - startedAt) / PLAY_MS);
      // Desacelera ao chegar.
      setDay(Math.round(REST_DAY * (1 - (1 - progress) ** 1.6)));
      if (progress < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }

  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) play();
    return () => cancelAnimationFrame(frame.current);
  }, []);

  const statuses = boardRows.map((row) => boardStatus(row, day));
  const soon = statuses.filter((status) => status.kind === "soon").length;
  const late = statuses.filter((status) => status.kind === "late").length;
  const summary =
    late > 0
      ? `${late === 1 ? "1 prazo perdido" : `${late} prazos perdidos`}`
      : soon > 0
        ? `${soon === 1 ? "1 contrato" : `${soon} contratos`} para decidir agora`
        : "Nada para decidir agora";

  return (
    <figure className="rounded-xl bg-white/[0.06] p-4 text-white ring-1 ring-white/10 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <p className="text-sm text-white/70">Hoje é</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">{formatDay(day)}</p>
        </div>
        <p
          className={cn(
            "rounded-full px-4 py-2 font-medium transition-colors duration-300",
            late > 0 ? chips.late : soon > 0 ? chips.soon : chips.ok,
          )}
        >
          {summary}
        </p>
      </div>

      <div className="relative mt-7">
        <div aria-hidden="true" className="grid grid-cols-12 text-xs text-white/60 sm:mr-36 sm:ml-36">
          {months.map((month, i) => (
            <span key={month} className={cn("border-l border-white/15 pb-2 pl-1.5", i % 3 !== 0 && "max-sm:text-transparent")}>
              {month}
            </span>
          ))}
        </div>
        <ul className="grid gap-4 sm:gap-3.5">
          {boardRows.map((row, i) => {
            const status = statuses[i];
            const renewed = row.decided?.renews && status.kind === "done";
            const left = percent(row.start);
            return (
              <li key={row.name} className="grid grid-cols-[1fr_auto] items-center gap-y-1.5 sm:grid-cols-[9rem_1fr_9rem]">
                <span className="font-medium">{row.name}</span>
                <span className={cn("w-fit rounded-full px-3 py-1 text-sm font-medium transition-colors duration-300 sm:order-last sm:ml-4", chips[status.kind])}>
                  {status.label}
                </span>
                <span aria-hidden="true" className="relative h-7 overflow-hidden rounded-md bg-white/[0.07] max-sm:col-span-2">
                  <span className="absolute inset-y-0 rounded-l-md bg-leaf/35" style={{ left: `${left}%`, width: `${percent(row.limit) - left}%` }} />
                  <span
                    className="absolute inset-y-0 rounded-l-md bg-leaf"
                    style={{ left: `${left}%`, width: `${Math.max(0, percent(Math.min(day, row.limit)) - left)}%` }}
                  />
                  <span
                    className={cn("board-hatch absolute inset-y-0 rounded-r-md transition-opacity duration-300", status.kind === "done" && "opacity-30")}
                    style={{ left: `${percent(row.limit)}%`, width: `${percent(row.end - row.limit)}%` }}
                  />
                  <span
                    className="absolute inset-y-0 left-(--from) bg-leaf/60 transition-[width] duration-700 ease-out motion-reduce:transition-none"
                    style={{ "--from": `${percent(row.end)}%`, width: renewed ? `${100 - percent(row.end)}%` : 0 } as React.CSSProperties}
                  />
                </span>
              </li>
            );
          })}
        </ul>
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 left-0 sm:right-36 sm:left-36">
          <span className="absolute top-5 -bottom-2 w-0.5 bg-highlight" style={{ left: `${percent(day)}%` }}>
            <span className="absolute -top-1 -left-[5px] size-3 rounded-full bg-highlight" />
          </span>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:mr-36 sm:ml-36">
        <label className="grid gap-1 text-sm text-white/75">
          Arraste para andar no ano
          <input
            type="range"
            min={0}
            max={LAST_DAY}
            value={day}
            aria-valuetext={`${formatDay(day)}. ${summary}`}
            onPointerDown={() => cancelAnimationFrame(frame.current)}
            onChange={(event) => {
              cancelAnimationFrame(frame.current);
              setDay(Number(event.currentTarget.value));
            }}
            className="h-11 w-full cursor-grab accent-highlight active:cursor-grabbing"
          />
        </label>
      </div>
      <figcaption className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/75">
        <span className="flex items-center gap-2"><span aria-hidden="true" className="size-3 rounded-sm bg-leaf" /> Dá para decidir</span>
        <span className="flex items-center gap-2"><span aria-hidden="true" className="board-hatch size-3 rounded-sm" /> Tarde demais para avisar</span>
        <button type="button" onClick={play} className="ml-auto rounded-md px-3 py-2.5 font-medium text-white underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-highlight">
          Rever a animação
        </button>
      </figcaption>
    </figure>
  );
}
