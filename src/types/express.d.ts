// types/express.d.ts
// Mở rộng type toàn cục cho Express Request

import 'express';

declare global {
    namespace Express {
        interface Request {
            user?: {
                _id: string;
                name: string;
                email: string;
                role: string;
            };
        }
    }
}
