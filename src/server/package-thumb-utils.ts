export function packageThumbByName(profiles: { name: string; images: { url: string }[] }[]) {
  const thumbs = new Map<string, string>();
  for (const profile of profiles) {
    const url = profile.images[0]?.url;
    if (url) thumbs.set(profile.name.trim().toLowerCase(), url);
  }
  return thumbs;
}

export function lookupPackageThumb(thumbs: Map<string, string>, name: string | null | undefined) {
  const key = name?.trim().toLowerCase();
  if (!key) return null;
  return thumbs.get(key) ?? null;
}