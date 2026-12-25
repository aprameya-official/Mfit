// Download public client settings from the selected MFIT project. Never copy provider secrets.
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const project = JSON.parse(fs.readFileSync('.firebaserc', 'utf8')).projects.default;
const read = (platform, id) =>
  JSON.parse(
    execFileSync(
      'npx',
      ['-y', 'firebase-tools@latest', 'apps:sdkconfig', platform, id, '--project', project, '--json'],
      { encoding: 'utf8' },
    ),
  ).result;
const web = read('web', '1:1048236009992:web:f4bbe4e7812af31246ffbd').sdkConfig;
const ios = read('ios', '1:1048236009992:ios:08567ef3450af4b446ffbd').fileContents;
const android = JSON.parse(
  read('android', '1:1048236009992:android:dd249b2afa6c033d46ffbd').fileContents,
);
if (!web.apiKey || web.projectId !== project || android.project_info.project_id !== project)
  throw Error('Unexpected Firebase project');
const plist = (key) => ios.match(new RegExp('<key>' + key + '</key>\\s*<string>([^<]+)'))?.[1] || '';
const vars = {
  FIREBASE_PROJECT_ID: web.projectId,
  FIREBASE_APP_ID: web.appId,
  FIREBASE_API_KEY: web.apiKey,
  FIREBASE_AUTH_DOMAIN: web.authDomain,
  FIREBASE_STORAGE_BUCKET: web.storageBucket,
  FIREBASE_MESSAGING_SENDER_ID: web.messagingSenderId,
  FIREBASE_DATABASE_URL: '',
  FIREBASE_MEASUREMENT_ID: '',
  GOOGLE_IOS_ID: plist('CLIENT_ID'),
  GOOGLE_IOS_SCHEME: plist('REVERSED_CLIENT_ID'),
  GOOGLE_WEB_ID: android.client[0].oauth_client?.find((c) => c.client_type === 3)?.client_id || '',
  MFIT_FOOD_AI: 'true',
};
fs.writeFileSync('GoogleService-Info.plist', ios, { mode: 0o600 });
fs.writeFileSync('google-services.json', JSON.stringify(android, null, 2), { mode: 0o600 });
const path = '.env.local';
let content = fs.existsSync(path) ? fs.readFileSync(path, 'utf8') : '';
for (const [name, value] of Object.entries(vars)) {
  const key = 'EXPO_PUBLIC_' + name;
  const row = key + '=' + JSON.stringify(value);
  const pattern = new RegExp('^' + key + '=.*$', 'm');
  content = pattern.test(content)
    ? content.replace(pattern, row)
    : content.trimEnd() + '\n' + row + '\n';
}
fs.writeFileSync(path, content.trim() + '\n', { mode: 0o600 });
console.log('MFIT client connected to ' + project);
