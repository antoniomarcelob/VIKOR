"use client";

import { CheckCircle2, Flag, ShieldCheck, XCircle } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";
import { formatDecimal, formatFormulaNumber } from "@/lib/format";
import type { CompromiseRule, VikorEvaluation, VikorProblem } from "@/types/vikor";

import { alternativeName, joinNames } from "./shared";
import { Badge } from "./ui/Badge";
import { Formula } from "./ui/Formula";
import { IncompleteNotice } from "./ui/Notice";

function ConditionCard({
  title,
  acronym,
  passed,
  children,
}: {
  title: string;
  acronym: string;
  passed: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border p-4",
        passed ? "border-emerald-200 bg-emerald-50/45" : "border-rose-200 bg-rose-50/45",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold",
              passed ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700",
            )}
          >
            {acronym}
          </span>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        </div>
        {passed ? (
          <Badge tone="green">
            <CheckCircle2 aria-hidden="true" className="h-3 w-3" />
            satisfeita
          </Badge>
        ) : (
          <Badge tone="rose">
            <XCircle aria-hidden="true" className="h-3 w-3" />
            não satisfeita
          </Badge>
        )}
      </div>
      <div className="mt-3 space-y-2 text-xs leading-5 text-slate-700">{children}</div>
    </div>
  );
}

const ruleRows: Array<{
  rule: CompromiseRule;
  formula: string;
  ariaLabel: string;
  label: string;
}> = [
  {
    rule: "C1_C2",
    formula: "C1\\;\\land\\;C2",
    ariaLabel:
      "C1 e C2 satisfeitas: o conjunto de compromisso contém somente a primeira alternativa, A um.",
    label: "conjunto = {A₁}",
  },
  {
    rule: "C1_NOT_C2",
    formula: "C1\\;\\land\\;\\lnot C2",
    ariaLabel:
      "C1 satisfeita e C2 não satisfeita: o conjunto de compromisso contém as duas primeiras alternativas, A um e A dois.",
    label: "conjunto = {A₁, A₂}",
  },
  {
    rule: "NOT_C1",
    formula: "\\lnot C1",
    ariaLabel:
      "C1 não satisfeita: o conjunto de compromisso contém as alternativas contíguas desde A um até A M cujo Q menos o Q da primeira alternativa é menor que DQ.",
    label: "A₁ até A_M, com Q(A_M) − Q(A₁) < DQ",
  },
];

export function StepSixAudit({
  problem,
  evaluation,
}: {
  problem: VikorProblem;
  evaluation: VikorEvaluation;
}) {
  const result = evaluation.result;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
            Limiar de vantagem
          </p>
          <Formula
            block
            className="mt-1.5"
            ariaLabel="DQ é igual a um dividido por J menos um."
            math={"DQ = \\dfrac{1}{J-1}"}
          />
          <p className="mt-2 text-xs leading-5 text-slate-500">
            J é o número de alternativas. Com{" "}
            <strong className="text-slate-700">{problem.alternatives.length} alternativas</strong>,
            DQ ={" "}
            <strong className="text-slate-700">
              {result ? formatDecimal(result.dq, 6) : "—"}
            </strong>
            . Para duas alternativas, DQ = 1.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs leading-5 text-slate-600">
          <p className="font-semibold text-slate-800">O que a auditoria decide</p>
          <p className="mt-1">
            A ordenação por Q continua válida; C1 e C2 determinam se existe um vencedor único ou
            se o resultado deve ser comunicado como um conjunto de compromisso. O desempate visual
            por S/R não participa destas condições.
          </p>
        </div>
      </div>

      {!result ? (
        <IncompleteNotice status={evaluation.status} issues={evaluation.validation.issues} />
      ) : (
        <>
          <div className="grid gap-3 lg:grid-cols-2">
            <ConditionCard
              acronym="C1"
              title="Vantagem aceitável"
              passed={result.conditions.c1}
            >
              <p>
                A diferença de Q entre a primeira e a segunda posição precisa ser maior ou igual a
                DQ. Empate matemático em Q reprova C1.
              </p>
              <div className="rounded-lg border border-white bg-white/70 px-3 py-2">
                <Formula
                  block
                  ariaLabel={`Q da segunda alternativa menos Q da primeira alternativa é igual a ${formatDecimal(
                    result.conditions.c1Gap,
                    9,
                  )}, ${result.conditions.c1 ? "maior ou igual" : "menor que"} DQ, que é ${formatDecimal(
                    result.dq,
                    9,
                  )}.`}
                  math={`Q_{A_{${
                    problem.alternatives.findIndex(
                      (alternative) =>
                        alternative.id === result.ranked[1]?.alternativeId,
                    ) + 1
                  }}} - Q_{A_{${
                    problem.alternatives.findIndex(
                      (alternative) =>
                        alternative.id === result.ranked[0]?.alternativeId,
                    ) + 1
                  }}} = ${formatFormulaNumber(result.conditions.c1Gap)} \\;${
                    result.conditions.c1 ? "\\ge" : "<"
                  }\\; DQ = ${formatFormulaNumber(result.dq)}`}
                />
              </div>
              <p>
                Gap observado:{" "}
                <strong className="tabular-nums text-slate-900">
                  {formatDecimal(result.conditions.c1Gap, 9)}
                </strong>{" "}
                · limiar:{" "}
                <strong className="tabular-nums text-slate-900">
                  {formatDecimal(result.dq, 6)}
                </strong>
                .
              </p>
              {result.conditions.topTie ? (
                <p className="rounded-lg bg-rose-100/70 px-3 py-2 font-medium text-rose-900">
                  As duas primeiras posições de Q estão empatadas (diferença ≈ 0). Por definição,
                  C1 é <strong>false</strong> mesmo que o desempate visual escolha uma delas
                  primeiro.
                </p>
              ) : null}
              {!result.conditions.topTie && !result.conditions.c1 ? (
                <p className="rounded-lg bg-rose-100/70 px-3 py-2 font-medium text-rose-900">
                  O gap é menor que DQ; não há vantagem aceitável suficiente entre as duas
                  primeiras posições.
                </p>
              ) : null}
              {result.conditions.c1 ? (
                <p className="rounded-lg bg-emerald-100/70 px-3 py-2 font-medium text-emerald-900">
                  A liderança de Q tem uma vantagem de pelo menos DQ sobre a segunda posição.
                </p>
              ) : null}
            </ConditionCard>

            <ConditionCard
              acronym="C2"
              title="Estabilidade na decisão"
              passed={result.conditions.c2}
            >
              <p>
                Pelo menos uma alternativa do grupo de Q mínimo deve ser co-primeira em S ou em R.
                Empates são contados com tolerância, não por posição visual.
              </p>
              <div className="rounded-lg border border-white bg-white/70 px-3 py-2">
                <Formula
                  block
                  ariaLabel="O grupo de Q mínimo intersectado com a união dos co-primeiros em S e em R deve ser não vazio."
                  math={
                    "\\left( \\operatorname{top}_Q \\right) \\cap \\left( \\operatorname{top}_S \\cup \\operatorname{top}_R \\right) \\ne \\varnothing"
                  }
                />
              </div>
              <dl className="grid gap-1.5">
                <div className="flex gap-2">
                  <dt className="w-24 shrink-0 font-semibold text-slate-500">Top Q</dt>
                  <dd>{joinNames(result.conditions.qTopIds.map((id) => alternativeName(problem, id)))}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-24 shrink-0 font-semibold text-slate-500">Top S</dt>
                  <dd>{joinNames(result.conditions.sFirstIds.map((id) => alternativeName(problem, id)))}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-24 shrink-0 font-semibold text-slate-500">Top R</dt>
                  <dd>{joinNames(result.conditions.rFirstIds.map((id) => alternativeName(problem, id)))}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-24 shrink-0 font-semibold text-slate-500">Interseção</dt>
                  <dd className="font-semibold text-slate-900">
                    {result.conditions.c2QualifyingIds.length > 0
                      ? joinNames(
                          result.conditions.c2QualifyingIds.map((id) =>
                            alternativeName(problem, id),
                          ),
                        )
                      : "vazia"}
                  </dd>
                </div>
              </dl>
              <p className="rounded-lg bg-white/70 px-3 py-2">
                {result.conditions.c2
                  ? "Existe estabilidade: uma alternativa do topo de Q também é co-primeira em S ou R."
                  : "Nenhuma alternativa do grupo de Q mínimo é co-primeira em S nem em R; C2 é false."}
              </p>
            </ConditionCard>
          </div>

          <div className="rounded-xl border border-navy-200 bg-navy-950 p-4 text-white sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-300">
                  Conjunto de compromisso
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {result.compromise.ids.map((id) => (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-sm font-bold text-teal-100"
                    >
                      <Flag aria-hidden="true" className="h-3.5 w-3.5" />
                      {alternativeName(problem, id)}
                    </span>
                  ))}
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold leading-5 text-teal-100">
                regra {result.compromise.rule.replaceAll("_", " ")}
              </span>
            </div>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-white/75">
              {result.compromise.ids.length === 1
                ? "A recomendação é uma alternativa única: o compromisso selecionado satisfaz a regra vigente."
                : "A recomendação é um conjunto, não uma alternativa isolada: o VIKOR indica que o compromisso deve ser tratado entre as alternativas listadas."}
            </p>
          </div>

          <div className="grid gap-3 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2">
                <ScaleIcon />
                <h3 className="text-sm font-bold text-slate-900">Regras do conjunto</h3>
              </div>
              <div className="mt-3 space-y-2">
                {ruleRows.map((row) => {
                  const active = result.compromise.rule === row.rule;
                  return (
                    <div
                      key={row.rule}
                      className={cn(
                        "rounded-lg border px-3 py-2",
                        active
                          ? "border-teal-300 bg-teal-50"
                          : "border-slate-200 bg-slate-50/60 opacity-70",
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Formula math={row.formula} ariaLabel={row.ariaLabel} />
                        {active ? <Badge tone="teal">aplicada</Badge> : null}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600">{row.label}</p>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-[11px] leading-5 text-slate-500">
                Em “não C1”, a inclusão é contígua na ordem de Q e usa a desigualdade estrita
                Q(A_M) − Q(A₁) &lt; DQ.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck aria-hidden="true" className="h-4 w-4 text-emerald-700" />
                <h3 className="text-sm font-bold text-slate-900">Justificativa dinâmica</h3>
              </div>
              <Justification problem={problem} evaluation={evaluation} />
            </div>
          </div>

          <div className="table-scroll overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <caption className="sr-only">
                Auditoria do conjunto de compromisso por alternativa
              </caption>
              <thead className="bg-slate-50 text-[10px] uppercase tracking-[0.1em] text-slate-500">
                <tr>
                  <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                    Ordem visual
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                    Alternativa
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                    Q
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                    Q − Q(A₁)
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                    No conjunto?
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.ranked.map((score) => {
                  const distance = score.q - (result.ranked[0]?.q ?? 0);
                  const included = result.compromise.ids.includes(score.alternativeId);
                  return (
                    <tr key={score.alternativeId} className={included ? "bg-teal-50/45" : "bg-white"}>
                      <td className="px-3 py-2.5 tabular-nums text-slate-500">{score.qRank}º</td>
                      <td className="px-3 py-2.5 font-semibold text-slate-800">
                        {alternativeName(problem, score.alternativeId)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                        {formatDecimal(score.q, 9)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-600">
                        {formatDecimal(distance, 9)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {included ? (
                          <Badge tone="teal">incluída</Badge>
                        ) : (
                          <span className="text-xs text-slate-400">fora</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function ScaleIcon() {
  return (
    <span className="flex h-4 w-4 items-center justify-center text-teal-700" aria-hidden="true">
      <Flag className="h-4 w-4" />
    </span>
  );
}

function Justification({
  problem,
  evaluation,
}: {
  problem: VikorProblem;
  evaluation: VikorEvaluation;
}) {
  const result = evaluation.result;
  if (!result) return null;

  const first = result.ranked[0];
  const second = result.ranked[1];
  if (!first || !second) return null;

  const topName = alternativeName(problem, first.alternativeId);
  const secondName = alternativeName(problem, second.alternativeId);
  const topQNames = joinNames(
    result.conditions.qTopIds.map((id) => alternativeName(problem, id)),
  );
  const compromiseNames = joinNames(
    result.compromise.ids.map((id) => alternativeName(problem, id)),
  );

  const sentences: string[] = [];

  if (result.conditions.c1 && result.conditions.c2) {
    sentences.push(
      `${topName} ocupa o menor Q e também é co-primeira em ${
        first.sCoFirst && first.rCoFirst
          ? "S e em R"
          : first.sCoFirst
            ? "S"
            : "R"
      }; a vantagem de Q supera DQ e a decisão é estável.`,
    );
  } else if (result.conditions.c1 && !result.conditions.c2) {
    sentences.push(
      `${topName} tem vantagem de Q, mas não é co-primeira nem em S nem em R. Por isso o conjunto inclui ${secondName} como segunda posição.`,
    );
  } else {
    if (result.conditions.topTie) {
      sentences.push(
        `O Q mínimo está empatado entre ${topQNames}; a diferença até a segunda posição é aproximadamente zero, então C1 não pode ser satisfeita.`,
      );
    } else {
      sentences.push(
        `A diferença de Q entre ${topName} e ${secondName} é ${formatDecimal(
          result.conditions.c1Gap,
          9,
        )}, abaixo de DQ = ${formatDecimal(result.dq, 6)}.`,
      );
    }
    sentences.push(
      "Como C1 falhou, aplica-se a terceira regra: são incluídas as alternativas contíguas cujo Q ainda está a menos de DQ do Q mínimo. C2 não é usada para excluir esse conjunto.",
    );
  }

  sentences.push(
    `O conjunto de compromisso final é ${compromiseNames}. A ordenação por Q permanece ${result.ranked
      .map((score) => alternativeName(problem, score.alternativeId))
      .join(" → ")}; S e R só desempatam a apresentação.`,
  );

  return (
    <ul className="mt-3 space-y-2 text-xs leading-6 text-slate-600">
      {sentences.map((sentence, index) => (
        <li key={index} className="flex gap-2">
          <span
            aria-hidden="true"
            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500"
          />
          <span>{sentence}</span>
        </li>
      ))}
    </ul>
  );
}
