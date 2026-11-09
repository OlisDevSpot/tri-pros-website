const ANDROID_MODEL = /Android\s[\d.]+;\s(.+?)\sBuild\//

export function describeTvUserAgent(userAgent: string | null): string {
  if (!userAgent) {
    return 'Unknown device'
  }
  return ANDROID_MODEL.exec(userAgent)?.[1] ?? userAgent
}
