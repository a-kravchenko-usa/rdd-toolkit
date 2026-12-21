import type { LauncherRecord } from "../../shared/launcher.js";
import { renderShim } from "../../launch/shim.js";

// Story v2.2/005, plan PD-7 and PD-8 (FR-026): the text of the two native launchers. Pure: every user text is data, escaped for the format that holds it. The writer publishes exactly
// these bytes and the state reading compares them, so that a launcher that was changed is recognised. The marker names the launcher and the digest of its icon.

export const marker = (record: Pick<LauncherRecord, "format" | "id">, iconDigest: string): string => `${String(record.format)}:${record.id}:${iconDigest}`;

const xml = (value: string): string => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");

export function infoPlist(record: LauncherRecord, iconDigest: string): string {
  const string = (key: string, value: string): string => `\t<key>${key}</key>\n\t<string>${xml(value)}</string>\n`;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>\n',
    '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n',
    '<plist version="1.0">\n<dict>\n',
    string("CFBundleName", record.name),
    string("CFBundleDisplayName", record.name),
    string("CFBundleExecutable", "launch"),
    string("CFBundleIconFile", "icon"),
    string("CFBundlePackageType", "APPL"),
    string("CFBundleIdentifier", `dev.rdd-toolkit.launcher.${record.id}`),
    "\t<key>LSUIElement</key>\n\t<true/>\n",
    string("RDDLauncher", marker(record, iconDigest)),
    "</dict>\n</plist>\n",
  ].join("");
}

export const shimOf = (record: LauncherRecord, key: string): string => renderShim({ node: record.node, entry: record.toolkit, key });

/** A value of a desktop entry: the string escape of the specification. */
const value = (text: string): string => text.replaceAll("\\", "\\\\");

/** One quoted argument of `Exec`: the argument quoting, `%` doubled, then the string escape. */
export const execArgument = (text: string): string => value(`"${text.replace(/(["`$\\])/g, "\\$1")}"`.replaceAll("%", "%%"));

export function desktopEntry(record: LauncherRecord, key: string, iconFile: string, iconDigest: string): string {
  return [
    "[Desktop Entry]",
    "Type=Application",
    "Version=1.0",
    `Name=${value(record.name)}`,
    "Comment=Opens this project's RDD Studio",
    `Exec=${execArgument(record.node)} ${execArgument(record.toolkit)} launch ${key}`,
    `Icon=${value(iconFile)}`,
    "Terminal=false",
    "StartupNotify=false",
    "Categories=Development;",
    `X-RDD-Launcher=${marker(record, iconDigest)}`,
    "",
  ].join("\n");
}
