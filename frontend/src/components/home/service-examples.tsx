"use client";

import { useEffect, useRef, useState } from "react";
import { RepairScene, type SceneName } from "./repair-scenes";

type Service = {
  id: SceneName;
  name: string;
  device: string;
  diagnosis: string;
  items: [string, number][];
};

const services: Service[] = [
  {
    id: "tela",
    name: "Troca de tela",
    device: "Galaxy S22",
    diagnosis: "Vidro trincado e toque falhando no canto. A tela sai inteira e entra uma nova, já testada.",
    items: [["Tela nova", 690], ["Mão de obra", 150]],
  },
  {
    id: "bateria",
    name: "Troca de bateria",
    device: "iPhone 11",
    diagnosis: "Bateria com 71% da capacidade original. Depois da troca, uma carga completa de teste.",
    items: [["Bateria nova", 220], ["Mão de obra", 90]],
  },
  {
    id: "conector",
    name: "Conector de carga",
    device: "Galaxy A14",
    diagnosis: "Conector oxidado por umidade. A peça é trocada e testada com o cabo do cliente.",
    items: [["Conector novo", 60], ["Mão de obra", 120]],
  },
  {
    id: "limpeza",
    name: "Limpeza de notebook",
    device: "IdeaPad 3",
    diagnosis: "Desliga por calor. Sai a poeira das ventoinhas e entra pasta térmica nova.",
    items: [["Pasta térmica", 40], ["Mão de obra", 140]],
  },
];

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function ServiceExamples() {
  const [selected, setSelected] = useState(0);
  const [visible, setVisible] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const service = services[selected];

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setVisible(true);
        observer.disconnect();
      },
      { threshold: 0.4 },
    );
    if (panel.current) observer.observe(panel.current);
    return () => observer.disconnect();
  }, []);

  function onKeyDown(event: React.KeyboardEvent) {
    const last = services.length - 1;
    const next = {
      ArrowRight: selected === last ? 0 : selected + 1,
      ArrowLeft: selected === 0 ? last : selected - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setSelected(next);
    tabs.current[next]?.focus();
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      <div role="tablist" aria-label="Serviços" className="flex flex-wrap gap-2" onKeyDown={onKeyDown}>
        {services.map(({ id, name }, index) => (
          <button
            key={id}
            ref={(element) => {
              tabs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`servico-${id}`}
            aria-selected={index === selected}
            aria-controls="servico"
            tabIndex={index === selected ? 0 : -1}
            onClick={() => setSelected(index)}
            className="h-11 rounded-md border bg-card px-4 font-medium outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring aria-selected:border-primary aria-selected:bg-primary aria-selected:text-primary-foreground"
          >
            {name}
          </button>
        ))}
      </div>
      <div
        ref={panel}
        role="tabpanel"
        id="servico"
        aria-labelledby={`servico-${service.id}`}
        tabIndex={0}
        className="mat grid grid-cols-1 items-center gap-6 overflow-hidden rounded-lg p-5 outline-none focus-visible:ring-3 focus-visible:ring-ring sm:p-8 md:grid-cols-[1.25fr_1fr] md:gap-10"
      >
        <div key={service.id} className="scene mx-auto w-full max-w-[520px]" data-waiting={visible ? undefined : ""}>
          <RepairScene name={service.id} />
        </div>
        <div className="slip w-full rounded-md px-6 pb-6">
          <h3 className="mt-2 text-2xl font-bold">{service.name}</h3>
          <p className="text-muted-foreground">{service.device}</p>
          <p className="mt-3 md:min-h-18">{service.diagnosis}</p>
          <dl className="mt-4 grid gap-2 border-t border-dashed pt-4 tabular-nums">
            {service.items.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt>{label}</dt>
                <dd>{money.format(value)}</dd>
              </div>
            ))}
            <div className="flex items-baseline justify-between gap-4 border-t pt-3 font-heading text-xl font-bold">
              <dt>Total</dt>
              <dd>{money.format(service.items.reduce((sum, [, value]) => sum + value, 0))}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
