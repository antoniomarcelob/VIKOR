import { ArrowDown, Sparkles } from "lucide-react";

import { VikorApp } from "@/components/vikor/VikorApp";

export default function HomePage() {
  return (
    <>
      <section id="inicio" className="relative overflow-hidden border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
              <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
              Uma decisão de cada vez
            </div>

            <h1 className="mt-4 max-w-3xl text-balance text-3xl font-extrabold leading-[1.08] tracking-tight text-navy-950 sm:text-4xl lg:text-5xl">
              Compare opções e encontre um compromisso.
            </h1>

            <p className="mt-4 max-w-xl text-pretty text-base leading-7 text-slate-600">
              O VIKOR ajuda a comparar alternativas quando há vários critérios. Seus dados ficam
              salvos neste navegador.
            </p>

            <div className="mt-6 grid max-w-4xl gap-2 sm:grid-cols-3" aria-label="Etapas">
              {["Informe os dados", "Veja o resultado", "Entenda por quê"].map((step, index) => (
                <div
                  key={step}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-[11px] text-teal-800">
                    {index + 1}
                  </span>
                  {step}
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#cenario"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-navy-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
              >
                Começar
                <ArrowDown aria-hidden="true" className="h-4 w-4" />
              </a>
            </div>
          </div>

        </div>
      </section>

      <div id="etapas" className="scroll-mt-20">
        <div id="cenario" className="scroll-mt-20">
          <VikorApp />
        </div>
      </div>
    </>
  );
}
