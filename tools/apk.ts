// Baut die signierte APK und legt sie als Yu-Gi-Oh-Scanner.apk in den Projektordner.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';

const root = join(import.meta.dirname, '..'), tmp = join(homedir(), '.gradle', 'tmp-yugioh');
if (!existsSync(join(root, 'signatur', 'karten-scanner.jks'))) console.log('Ohne den Ordner „signatur“ wird mit dem Debug-Schlüssel signiert. Diese APK lässt sich nicht über eine veröffentlichte Version installieren.');
mkdirSync(tmp, { recursive: true });
// Java kann im Temp-Ordner unter AppData teils keine lokale Verbindung öffnen, deshalb ein eigener
const env = { ...process.env, JAVA_TOOL_OPTIONS: `-Djdk.net.unixdomain.tmpdir=${tmp.replaceAll('\\', '/')}` };
const run = (cmd: string, cwd = root) => execFileSync(cmd, { cwd, env, stdio: 'inherit', shell: true });
run('npm run build');
run('npx cap sync android');
// Die Android-Werkzeuge scheitern an Pfaden über 260 Zeichen, deshalb baut Gradle über ein vorübergehendes kurzes Laufwerk
const up = join(root, '..'), drive = [...'YXWVUT'].map(l => l + ':').find(d => !existsSync(d + '\\'));
if (!drive) throw new Error('Kein freier Laufwerksbuchstabe zwischen T und Y.');
run(`subst ${drive} "${up}"`);
try { run('.\\gradlew.bat assembleRelease --console=plain -q --no-daemon', join(`${drive}\\`, basename(root), 'android')); } finally { run(`subst ${drive} /D`, up); }
copyFileSync(join(root, 'android/app/build/outputs/apk/release/app-release.apk'), join(root, 'Yu-Gi-Oh-Scanner.apk'));
console.log('Fertig: Yu-Gi-Oh-Scanner.apk');
