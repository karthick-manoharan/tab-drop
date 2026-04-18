export function getHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

export function isDomainEnabled(
  hostname: string,
  enabledDomains: string[]
): boolean {
  return enabledDomains.some(
    (d) => hostname === d || hostname.endsWith("." + d)
  );
}

export function normalizeDomain(input: string): string {
  let domain = input.trim().toLowerCase();
  // Strip protocol
  domain = domain.replace(/^https?:\/\//, "");
  // Strip www.
  domain = domain.replace(/^www\./, "");
  // Strip path
  domain = domain.split("/")[0];
  return domain;
}
