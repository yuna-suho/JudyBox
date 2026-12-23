const HOST_LIMIT = 253;

export function formatHostPort(host: string, port: number) {
  if (host.includes(":") && !host.startsWith("[")) {
    return `[${host}]:${port}`;
  }
  return `${host}:${port}`;
}

export function parseHostPort(value: string) {
  const text = value.trim();
  const match =
    text.match(/^\[([^\]]+)\]:(\d{1,5})$/) ||
    text.match(/^([^:\s]+):(\d{1,5})$/);
  if (!match) {
    return null;
  }
  const host = match[1].toLowerCase();
  const port = Number(match[2]);
  if (
    !host ||
    host.length > HOST_LIMIT ||
    /\s/.test(host) ||
    host.includes("://") ||
    host.includes("/")
  ) {
    return null;
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return null;
  }
  return { host, port };
}
