// Expo CLI 54 pipes the template into tar 7. tar 8 takes an async iterable
// instead. Keep Expo's entry renaming, file filters and checksum intact.
// Remove on upgrading Expo once its CLI supports tar 8 directly.
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const expo = createRequire(require.resolve('expo/package.json'));
const cli = expo.resolve('@expo/cli/package.json');
const file = path.join(path.dirname(cli), 'build/src/utils/npm.js');
const source = fs.readFileSync(file, 'utf8');
const start = source.indexOf('    const transformStream = new (_stream()).PassThrough();');
const end = source.indexOf('        cwd,\n        filter,', start);
const last = source.indexOf('}, fileList));', end);
if (!source.includes('async function* hashedInput()')) {
  if (
    require(cli).version !== '54.0.28' ||
    start < 0 ||
    end < 0 ||
    last < 0 ||
    !source.slice(start, end).includes('await pipeline(stream, transformStream, (0, _tar().extract)({')
  ) {
    throw new Error('Review the Expo CLI template adapter before changing SDK versions.');
  }
  const input = `    async function* hashedInput() {
        for await (const chunk of stream) {
            hash.update(chunk);
            yield chunk;
        }
    }
    await (0, _tar().extract)({
        input: hashedInput(),
`;
  fs.writeFileSync(
    file,
    source.slice(0, start) +
      input +
      source.slice(end, last) +
      '}, fileList);' +
      source.slice(last + '}, fileList));'.length),
  );
}
