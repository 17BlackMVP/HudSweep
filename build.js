'use strict';
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8');

function build() {
  let html = read('index.html');
  for (const filename of ['audit.js','compare.js','ui.js']) {
    const tag = '<script src="' + filename + '"></script>';
    const source = read(filename);
    if (!html.includes(tag) || source.toLowerCase().includes('</script')) {
      throw Error('Cannot inline ' + filename);
    }
    html = html.replace(tag, () => '<script>\n' + source + '\n</script>');
  }
  return html + '\n<!--\n' + read('LICENSE') + '-->\n';
}

if (require.main === module) fs.writeFileSync('HudSweep.html',build());
module.exports = build;
