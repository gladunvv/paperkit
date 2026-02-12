import { generateDocument } from './packages/core/src/index';
import { BaseDocument } from './packages/core/src/types';
import fs from 'fs';

async function main() {
  const doc: BaseDocument = {
    docType: 'application',
    title: 'Заявление',
    to: {
      position: 'Генеральному директору ООО «Мурка»',
      name: 'Максимову Павлу Николаевичу',
    },
    from: {
      position: 'от продавца‑консультанта',
      name: 'Морозова Василия Ивановича',
    },
    body: 'Прошу предоставить мне оплачиваемый отпуск....',
    date: '2026-03-12',
    signers: [{ name: 'Морозова В. И.' }],
  };

  const buffer = await generateDocument(doc, { format: 'html' });
  fs.writeFileSync('output.html', buffer as any);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});