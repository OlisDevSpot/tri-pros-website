interface MediaFile {
  mimeType: string
}

/** The proposal's own photo for the hero: the first image the rep attached, if any. */
export function proposalHeroPhoto<T extends MediaFile>(media: T[] | null | undefined): T | undefined {
  return (media ?? []).find(file => file.mimeType.startsWith('image/'))
}
