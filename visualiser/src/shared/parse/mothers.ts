export interface MotherInput {
  parentId: string;
  childIds: string[];
  unionIds: string[];
}

export interface MotherAttribution {
  childId: string;
  unionId: string;
  inferred: boolean;
}

export function attributeMothers(parent: MotherInput): { attributions: MotherAttribution[]; inferred: boolean } {
  if (!parent.childIds.length || !parent.unionIds.length) return { attributions: [], inferred: false };
  const inferred = parent.unionIds.length > 1;
  const unionId = parent.unionIds[0];
  return { attributions: parent.childIds.map((childId) => ({ childId, unionId, inferred })), inferred };
}
