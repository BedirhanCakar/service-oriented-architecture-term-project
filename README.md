# LogiSOA — 6 Katmanlı Servis Odaklı Mimari (SOA) Projesi

Uluslararası Kargo, Gümrük ve Kur Orkestrasyon Sistemi.

## Hızlı Başlangıç

```bash
# 1. Tüm servislerin ve frontend'in bağımlılıklarını kur
npm run install:all

# 2. 4 servisi (SOAP, gRPC, REST Gateway, Vue 3) tek komutla başlat
npm run dev
```

## Servis URL'leri

- **Vue 3 Web Arayüzü (Katman 1):** http://localhost:5173
- **REST API Gateway (Katman 2-6):** http://localhost:3000/api/health
- **SOAP Gümrük Servisi WSDL (Katman 3):** http://localhost:4001/wsdl?wsdl
- **gRPC Fiyatlandırma Motoru (Katman 3):** `localhost:50051`

Detaylı mimari tasarım ve sunum notları için [ARCHITECTURE.md](./ARCHITECTURE.md) dosyasına bakın.
