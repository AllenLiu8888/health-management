"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.testSecurityHeaders = exports.testCorsSettings = void 0;
const cors_1 = require("../config/cors");
const testCorsSettings = () => {
    console.log('🧪 Testing CORS configuration...');
    console.log('Allowed origins:', cors_1.corsOptions.origin);
    console.log('Credentials allowed:', cors_1.corsOptions.credentials);
    console.log('Allowed methods:', cors_1.corsOptions.methods);
};
exports.testCorsSettings = testCorsSettings;
const testSecurityHeaders = (req, res) => {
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
        }
        else {
            console.log(`❌ Missing: ${header}`);
        }
    });
};
exports.testSecurityHeaders = testSecurityHeaders;
if (require.main === module) {
    (0, exports.testCorsSettings)();
}
