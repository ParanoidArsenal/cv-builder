import { PrismaClient } from '@prisma/client';
import { enCv, ruCv } from './seed-data';

const db = new PrismaClient();

async function main() {
  await db.cv.create({ data: { title: 'CV — EN', language: 'en', data: JSON.stringify(enCv) } });
  await db.cv.create({ data: { title: 'CV — RU', language: 'ru', data: JSON.stringify(ruCv) } });
}

main()
  .then(() => console.log('seeded 2 CVs'))
  .finally(() => db.$disconnect());
