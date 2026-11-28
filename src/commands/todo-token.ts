import 'dotenv/config';
import { sign } from 'jsonwebtoken';
import { jwtSecret } from '../common/jwt-secret';
const userId = Number(process.argv[2]);
if (!Number.isInteger(userId) || userId < 1) {
  console.error('Usage : npm run token:todo -- <userId existant dans la base>');
  process.exitCode = 1;
} else {
  console.log(sign({ userId }, jwtSecret(), { algorithm: 'HS256', expiresIn: '1h' }));
}
