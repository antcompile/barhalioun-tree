import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseWorkbook } from '../src/shared/parse/index';
import { toVisitorModel } from '../src/server/visitorModel';
import type { GridSnapshot } from '../src/shared/grid';
import type { Model } from '../src/shared/model';

const FIXED_NOW = new Date('2026-12-12T00:00:00Z');

function summary(label: string, model: Model) {
  const depth: number[] = [];
  for (const p of model.people) depth[p.generation] = (depth[p.generation] ?? 0) + 1;
  const codes: Record<string, number> = {};
  for (const i of model.issues ?? []) codes[i.code] = (codes[i.code] ?? 0) + 1;
  const resolved = model.unions.filter((u) => u.partnerId).length;
  console.log(
    JSON.stringify(
      {
        label,
        families: model.families.length,
        people: model.people.length,
        roots: model.families.reduce((n, f) => n + f.rootIds.length, 0),
        depth,
        unions: model.unions.length,
        unionsResolved: resolved,
        branches: model.branches.length,
        branchesWithArabic: model.branches.filter((b) => b.labelAr).length,
        branchesLinked: model.branches.filter((b) => b.linked).length,
        issues: codes,
      },
      null,
      1,
    ),
  );
}

function build(dir: string) {
  const src = `${dir}/snapshot.json`;
  if (!existsSync(src)) return;
  const snapshot: GridSnapshot = JSON.parse(readFileSync(src, 'utf8'));
  const { model } = parseWorkbook(snapshot, { now: FIXED_NOW });
  if (dir.endsWith('real') && !Number.isNaN(Date.parse(snapshot.fetchedAt))) model.generatedAt = new Date(snapshot.fetchedAt).toISOString();
  if (dir.endsWith('real')) writeFileSync(`${dir}/model.full.json`, JSON.stringify(model));
  writeFileSync(`${dir}/model.json`, JSON.stringify(toVisitorModel(model, 'all')));
  summary(dir, model);
}

build('test/fixtures/real');
build('test/fixtures/pseudo');
