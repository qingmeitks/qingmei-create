export interface UpdateCheckResult {
  hasUpdate: boolean;
  latestVersion?: string;
  currentVersion: string;
}

export async function checkUpdate(
  pkgName: string,
  currentVersion: string,
  timeoutMs = 1500
): Promise<UpdateCheckResult> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const response = await fetch(`https://registry.npmjs.org/${pkgName}/latest`, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      return { hasUpdate: false, currentVersion };
    }

    const data = (await response.json()) as { version?: string };
    const latestVersion = data.version;

    if (latestVersion && isNewerVersion(latestVersion, currentVersion)) {
      return {
        hasUpdate: true,
        latestVersion,
        currentVersion,
      };
    }

    return { hasUpdate: false, currentVersion };
  } catch {
    // Network offline, timeout, or registry unreachable - silently ignore
    return { hasUpdate: false, currentVersion };
  }
}

function isNewerVersion(latest: string, current: string): boolean {
  const parse = (v: string) => v.replace(/^v/, '').split('.').map(Number);
  const [lMaj = 0, lMin = 0, lPatch = 0] = parse(latest);
  const [cMaj = 0, cMin = 0, cPatch = 0] = parse(current);

  if (lMaj > cMaj) return true;
  if (lMaj === cMaj && lMin > cMin) return true;
  if (lMaj === cMaj && lMin === cMin && lPatch > cPatch) return true;
  return false;
}
