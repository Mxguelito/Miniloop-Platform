export type InstallPlatform = "ios" | "android" | "desktop";

export function installPlatform(userAgent: string, platform: string, touchPoints: number): InstallPlatform {
  if (/iPhone|iPad|iPod/i.test(userAgent) || (platform === "MacIntel" && touchPoints > 1)) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  return "desktop";
}

export function installedDisplayMode(standalone: boolean, iosStandalone?: boolean): boolean {
  return standalone || iosStandalone === true;
}

export interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
