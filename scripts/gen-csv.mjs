import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    rows: { type: 'string', default: '10000' },
    invalid: { type: 'string', default: '100' },
    out: { type: 'string', default: 'tasks.csv' },
  },
});
const rows = Number(values.rows);
const invalid = Number(values.invalid);
const every = invalid > 0 ? Math.floor(rows / invalid) : 0;
const priorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT', ''];
const broken = [',no title,HIGH', `${'x'.repeat(151)},too long,LOW`, 'Bad priority,,SOON'];

const lines = ['title,description,priority'];
for (let row = 1; row <= rows; row += 1) {
  if (every > 0 && row % every === 0 && row / every <= invalid) {
    lines.push(broken[(row / every) % broken.length]);
  } else {
    lines.push(`Imported task ${row},"Row ${row}, from the sample file",${priorities[row % 5]}`);
  }
}
writeFileSync(values.out, `${lines.join('\n')}\n`);
