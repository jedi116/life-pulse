const fs = require("node:fs");
const path = require("node:path");

const pluginSettingsPath = path.join(
  __dirname,
  "..",
  "node_modules",
  "@react-native",
  "gradle-plugin",
  "settings.gradle.kts"
);

const target = 'plugins { id("org.gradle.toolchains.foojay-resolver-convention").version("0.5.0") }';
const replacement = 'plugins { id("org.gradle.toolchains.foojay-resolver-convention").version("1.0.0") }';

if (!fs.existsSync(pluginSettingsPath)) {
  process.exit(0);
}

const current = fs.readFileSync(pluginSettingsPath, "utf8");
if (current.includes(replacement)) {
  process.exit(0);
}

if (!current.includes(target)) {
  console.warn(`[life-pulse] Expected React Native Gradle plugin marker not found in ${pluginSettingsPath}`);
  process.exit(0);
}

fs.writeFileSync(pluginSettingsPath, current.replace(target, replacement));
console.log("[life-pulse] Patched React Native Gradle plugin foojay resolver to 1.0.0");
