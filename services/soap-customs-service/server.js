/**
 * Katman 3: Servis Katmanı (Service Layer)
 * WSDL sözleşmesine dayalı çalışan gerçek SOAP Gümrük & Vergi Sunucusu (Port 4001)
 */

const fs = require('fs');
const http = require('http');
const path = require('path');
const soap = require('soap');
const { calculateCustoms } = require('./logic/customsCalculator');

const PORT = Number(process.env.SOAP_PORT || 4001);
const WSDL_PATH = path.resolve(__dirname, '../../contracts/customs.wsdl');
const wsdlXml = fs.readFileSync(WSDL_PATH, 'utf8');

const customsServiceImpl = {
  CustomsService: {
    CustomsPort: {
      CalculateCustoms(args) {
        const startedAt = Date.now();
        const result = calculateCustoms({
          countryCode: args.countryCode,
          category: args.category,
          declaredValueUsd: args.declaredValueUsd,
          weightKg: args.weightKg
        });
        const elapsedMs = Date.now() - startedAt;
        console.log(
          `[SOAP Customs] CalculateCustoms country=${result.countryCode} category=${result.category} ` +
          `value=$${args.declaredValueUsd} -> totalTax=$${result.totalTaxUsd} (${result.clearanceStatus}) [${elapsedMs}ms]`
        );
        return result;
      }
    }
  }
};

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        status: 'UP',
        service: 'soap-customs-service',
        wsdl: `http://localhost:${PORT}/wsdl?wsdl`,
        timestamp: new Date().toISOString()
      })
    );
    return;
  }

  // /wsdl dışındaki bilinmeyen yollara 404 dön (soap.listen /wsdl yolunu devralır)
  if (!req.url.startsWith('/wsdl')) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('LogiSOA SOAP Customs Service. WSDL: /wsdl?wsdl');
  }
});

server.listen(PORT, () => {
  soap.listen(server, '/wsdl', customsServiceImpl, wsdlXml, () => {
    console.log(`[SOAP Customs Service] Port ${PORT} üzerinde çalışıyor.`);
    console.log(`[SOAP Customs Service] WSDL Adresi: http://localhost:${PORT}/wsdl?wsdl`);
  });
});
