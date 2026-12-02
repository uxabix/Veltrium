import type { FinderConstraint, FinderQuery } from "@/server/finder";

export type FinderRequest = {
  query: FinderQuery;
  explicitColumns: boolean;
  chosenColumnIds: number[];
  chosenFields: Set<string>;
};

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function many(value: string | string[] | undefined) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

/** Parse URL/search params into a finder query — no catalog imports (avoids circular modules). */
export function parseFinderRequest(searchParams: Record<string, string | string[] | undefined>): FinderRequest {
  const categoryIds = many(searchParams.type).map(Number).filter((id) => Number.isInteger(id) && id > 0);
  const constraintIds = new Set<number>();
  for (const key of Object.keys(searchParams)) {
    const match = /^(?:min|max|text|enum|bool)_(-?\d+)$/.exec(key);
    if (match) constraintIds.add(Number(match[1]));
  }
  const constraints: FinderConstraint[] = [...constraintIds].map((id) => ({
    definitionId: id,
    min: one(searchParams[`min_${id}`]),
    max: one(searchParams[`max_${id}`]),
    text: one(searchParams[`text_${id}`]),
    enumValue: one(searchParams[`enum_${id}`]),
    boolValue: one(searchParams[`bool_${id}`]) === "yes" || one(searchParams[`bool_${id}`]) === "no"
      ? (one(searchParams[`bool_${id}`]) as "yes" | "no")
      : "",
  }));
  const stockValue = one(searchParams.stock);
  return {
    query: {
      q: one(searchParams.q),
      categoryIds,
      manufacturer: one(searchParams.manufacturer),
      packageText: one(searchParams.package),
      packageNames: many(searchParams.pkg),
      chemistryNames: many(searchParams.chem),
      stock: stockValue === "in" || stockValue === "out" ? stockValue : "any",
      stockMin: one(searchParams.qtyMin),
      stockMax: one(searchParams.qtyMax),
      includeArchived: one(searchParams.archived) === "1",
      includeBatteryModels: many(searchParams.battery).includes("models"),
      includeBatteryCells: many(searchParams.battery).includes("cells"),
      constraints,
      sort: one(searchParams.sort) || "name_asc",
    },
    explicitColumns: one(searchParams.cols) === "1",
    chosenColumnIds: many(searchParams.col).map(Number).filter((id) => Number.isInteger(id) && id > 0),
    chosenFields: new Set(many(searchParams.show)),
  };
}