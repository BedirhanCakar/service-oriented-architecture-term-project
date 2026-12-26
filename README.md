# Vektor Freight — Kurumsal B2B Lojistik, Gümrük ve Navlun Platformu (6 Katmanlı SOA)

**Vektor Freight**, 6 Katmanlı Servis Odaklı Mimari (SOA) prensipleriyle geliştirilmiş uluslararası navlun tekliflendirme, gümrük tarife (GTİP/Incoterm) hesaplama, canlı döviz/hava riski analizi ve sevkiyat takip platformudur.

## Hızlı Başlangıç

```bash
# 1. Tüm servislerin ve frontend'in bağımlılıklarını kur
npm run install:all

# 2. 4 servisi (SOAP, gRPC, REST Gateway, Vue 3) tek komutla başlat
npm run dev
```

## Servis URL'leri

- **Vektor Freight Web Platformu (Katman 1 — Vue 3):** http://localhost:5173
- **REST API Gateway Sağlık (Katman 2–6):** http://localhost:3000/api/health
- **Dashboard Özet API:** http://localhost:3000/api/dashboard/summary
- **SOAP Gümrük & GTİP WSDL (Katman 3):** http://localhost:4001/wsdl?wsdl
- **gRPC Çoklu Tarife Motoru (Katman 3):** `localhost:50051`

Detaylı 6 katmanlı mimari dokümantasyonu için [ARCHITECTURE.md](./ARCHITECTURE.md) dosyasına bakın.
