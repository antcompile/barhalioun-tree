import { useMemo } from 'preact/hooks';
import { t } from '../i18n';
import { familyTitle } from '../state/people';
import { computeStats } from '../state/stats';
import type { State } from '../state/store';

function BarTable({ caption, rows, label }: { caption: string; rows: { key: string; label: string; count: number }[]; label: string }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section class="stat-block">
      <h3>{caption}</h3>
      <table class="bar-table">
        <thead>
          <tr>
            <th scope="col">{label}</th>
            <th scope="col" class="num">
              {t.countLabel}
            </th>
            <th scope="col" aria-hidden="true" />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <th scope="row">
                <bdi dir="auto">{r.label}</bdi>
              </th>
              <td class="num">{r.count}</td>
              <td class="bar-cell" aria-hidden="true">
                <span class="bar-fill" style={{ inlineSize: `${(100 * r.count) / max}%` }} title={`${r.label}: ${r.count}`} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function StatsView({ state }: { state: State }) {
  const index = state.index!;
  const s = useMemo(() => computeStats(index.model), [index]);
  const pct = s.total ? Math.round((100 * s.knownBirthYear) / s.total) : 0;
  const famName = (id: string) => familyTitle(index, id, state.lang);
  const families = index.model.families;
  const pairCount = new Map(s.marriages.map((m) => [`${m.a}|${m.b}`, m.count]));
  const order = new Map(families.map((f, i) => [f.id, i]));
  const cellCount = (a: string, b: string) => {
    const [x, y] = (order.get(a) ?? 0) <= (order.get(b) ?? 0) ? [a, b] : [b, a];
    return pairCount.get(`${x}|${y}`) ?? 0;
  };
  return (
    <div class="stats">
      <p class="lead">{t.knownBirthYear(s.knownBirthYear, s.total, pct)}</p>
      <BarTable caption={t.perFamily} label={t.filterFamily} rows={s.perFamily.map((r) => ({ key: r.familyId, label: famName(r.familyId), count: r.count }))} />
      <BarTable caption={t.perGeneration} label={t.filterGeneration} rows={s.perGeneration.map((r) => ({ key: String(r.generation), label: t.generation(r.generation + 1), count: r.count }))} />
      <BarTable
        caption={t.perSex}
        label={t.filterSex}
        rows={[
          { key: 'M', label: t.man, count: s.perSex.M },
          { key: 'F', label: t.woman, count: s.perSex.F },
          { key: 'U', label: t.sexUnknown, count: s.perSex.U },
          { key: 'priest', label: t.priest, count: s.perSex.priest },
          { key: 'nun', label: t.nun, count: s.perSex.nun },
        ]}
      />
      <BarTable caption={t.birthsPerDecade} label={t.byDecade} rows={s.birthsPerDecade.map((r) => ({ key: String(r.decade), label: t.decade(r.decade), count: r.count }))} />
      <BarTable caption={t.commonNames} label={t.nameLabel} rows={s.commonNames.map((r) => ({ key: r.name, label: r.name, count: r.count }))} />
      <section class="stat-block">
        <h3>{t.marriagesBetween}</h3>
        <p class="note">{t.marriagesNote}</p>
        <div class="table-scroll">
          <table class="matrix">
            <thead>
              <tr>
                <td />
                {families.map((f) => (
                  <th scope="col">
                    <bdi dir="auto">{famName(f.id)}</bdi>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {families.map((row, i) => (
                <tr>
                  <th scope="row">
                    <bdi dir="auto">{famName(row.id)}</bdi>
                  </th>
                  {families.map((col, j) => {
                    const n = j <= i ? cellCount(row.id, col.id) : null;
                    return (
                      <td class={n ? 'num has' : 'num'} title={n !== null ? `${famName(row.id)}, ${famName(col.id)}: ${n}` : undefined}>
                        {n === null ? '' : n || ''}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
