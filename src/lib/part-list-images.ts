function readOne(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/** URL `pics=0` hides row thumbnails; default shows images (catalog, inventory, finder). */
export function readShowPartImages(searchParams: Record<string, string | string[] | undefined>) {
  return readOne(searchParams.pics) !== "0";
}