// Demo helper: resets the demo kid's home (see DemoHomeRepository). The app also does this on each page load.
//   npm run db:demo-home -w @dd/api
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { fillDemoHome } from '../src/modules/demo-login/demo-home.repository';

const db = new PrismaClient();
const DEMO_ID = 'aaaaaaaa-0000-4000-8000-000000000001'; // the demo-login kid

fillDemoHome(db, DEMO_ID).then(console.log).finally(() => db.$disconnect());
