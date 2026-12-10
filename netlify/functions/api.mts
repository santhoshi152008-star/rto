import type { Config } from '@netlify/functions';
import { handleApiRequest } from '../../src/server/apiHandler.ts';

export default (req: Request) => handleApiRequest(req);

export const config: Config = {
  path: '/api/*',
};
