import { Request, Response } from 'express';
import { corsOptions } from '../config/cors';
import { generalLimiter } from '../config/security';

export const testCorsSettings = () => {
  console.log('🧪 Testing CORS configuration...');
  console.log('Allowed origins:', corsOptions.origin);
  console.log('Credentials allowed:', corsOptions.credentials);
  console.log('Allowed methods:', corsOptions.methods);
};

export const testSecurityHeaders = (req: Request, res: Response) => {
  console.log('🛡️ Security headers test:');
  const headers = res.getHeaders();

  const securityHeaders = [
    'x-content-type-options',
    'x-frame-options',
    'x-xss-protection',
    'strict-transport-security',
  ];

  securityHeaders.forEach(header => {
    if (headers[header]) {
      console.log(`✅ ${header}: ${headers[header]}`);
    } else {
      console.log(`❌ Missing: ${header}`);
    }
  });
};

if (require.main === module) {
  testCorsSettings();
}