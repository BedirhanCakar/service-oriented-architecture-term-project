# LogiSOA — 6 Katmanlı Servis Odaklı Mimari (SOA) Tasarım Dokümanı

**Proje Adı:** LogiSOA (Uluslararası Kargo, Gümrük ve Kur Orkestrasyon Sistemi)  
**Ders:** Servis Odaklı Mimari (SOA) Dönem Projesi  
**Teknoloji Yığını:** Node.js (Express), SOAP/WSDL (`soap`), gRPC/Protobuf (`@grpc/grpc-js`), Vue 3 (Vite + Tailwind CSS), SQLite (`sql.js`), Frankfurter API, Open-Meteo API

---

## 1. Genel Bakış ve Problem Tanımı

Uluslararası kargo gönderiminde bir teklif oluşturmak tek bir monolitik hesaplamadan oluşmaz; farklı protokoller ve farklı sorumluluk alanlarına sahip sistemlerin bir arada çalışmasını gerektirir:
- **Desi & Rota Fiyatlandırması** (yüksek performanslı ikili protokol: **gRPC / Protobuf**)
- **Gümrük Mevzuatı & Vergi Hesabı** (kurumsal standart sözleşmeli protokol: **SOAP / WSDL XML**)
- **Güncel Döviz Kuru ve Varış Şehri Hava Durumu** (harici **REST Public API'ler**: Frankfurter & Open-Meteo)
- **Kalıcı Teklif Kaydı ve Yönetişim** (**SQLite** + **Correlation ID** + **Health Check**)

**LogiSOA**, bu heterojen servisleri **6 Katmanlı SOA Referans Mimarisi** altında gevşek bağlı (loosely coupled), sözleşme odaklı (contract-first) ve gözlemlenebilir (observable) biçimde bir araya getirir.

---

## 2. 6 Katmanlı SOA Mimari Diyagramı

```mermaid
flowchart TD
    L1["Katman 1: Sunum / Tüketici Katmanı<br/>Vue 3 + Vite + Tailwind CSS (Port 5173)"]
    L2["Katman 2: İş Süreci Orkestrasyonu<br/>shipmentOrchestrator.js (Akış & ms Ölçümü)"]
    L3_REST["Katman 3: REST API Gateway<br/>Express.js (Port 3000)"]
    L3_GRPC["Katman 3: gRPC Fiyat Servisi<br/>pricing.proto (Port 50051)"]
    L3_SOAP["Katman 3: SOAP Gümrük Servisi<br/>customs.wsdl (Port 4001)"]
    L3_EXT["Katman 3: Harici API Adaptörü<br/>Frankfurter & Open-Meteo (4sn Timeout + Fallback)"]
    L4["Katman 4: İş Mantığı (Business Logic)<br/>pricingEngine · customsCalculator · shipmentValidator"]
    L5["Katman 5: Veri Erişim Katmanı<br/>sql.js Repository -> data/shipments.sqlite"]
    L6["Katman 6: Altyapı & Yönetişim (Governance)<br/>X-Correlation-Id · JSON Logger · ErrorHandler · HealthChecker"]

    L1 -->|REST / JSON| L3_REST
    L3_REST --> L2
    L2 -->|Protobuf / HTTP2| L3_GRPC
    L2 -->|SOAP XML / HTTP| L3_SOAP
    L2 -->|HTTPS / JSON| L3_EXT
    L3_GRPC --> L4
    L3_SOAP --> L4
    L2 --> L4
    L2 -->|SQL CRUD| L5
    L6 -.->|Çapraz Kesen Yönetişim| L3_REST
    L6 -.->|İzleme & Sağlık| L2
```

### ASCII Katman Haritası

```text
+-----------------------------------------------------------------------------+
| KATMAN 1: SUNUM / TÜKETİCİ (frontend/ - Vue 3 + Vite :5173)                 |
|  [Kargo Hesaplama]  [Canlı Protokol İzleyici]  [Geçmiş & Sistem Sağlığı]    |
+--------------------------------------+--------------------------------------+
                                       | HTTP REST (JSON) + X-Correlation-Id
+--------------------------------------v--------------------------------------+
| KATMAN 2: İŞ SÜRECİ ORKESTRASYONU (api-gateway/src/layer2-orchestration/)   |
|  shipmentOrchestrator.js: Doğrula -> gRPC -> SOAP -> External APIs -> DB    |
+------+-------------------------------+-------------------------------+------+
       | gRPC/Protobuf (:50051)        | SOAP/WSDL XML (:4001)         | HTTPS
+------v----------------+  +-----------v-----------+  +----------------v------+
| KATMAN 3: SERVİS      |  | KATMAN 3: SERVİS      |  | KATMAN 3: HARİCİ API  |
| grpc-pricing-service  |  | soap-customs-service  |  | Frankfurter (Kur)     |
| contracts/pricing.proto| | contracts/customs.wsdl|  | Open-Meteo (Hava)     |
+------+----------------+  +-----------+-----------+  +-----------------------+
       |                               |
+------v-------------------------------v--------------------------------------+
| KATMAN 4: İŞ MANTIĞI (pricingEngine, customsCalculator, shipmentValidator)  |
+--------------------------------------+--------------------------------------+
                                       |
+--------------------------------------v--------------------------------------+
| KATMAN 5: VERİ ERİŞİMİ (sql.js -> data/shipments.sqlite, CRUD Repository)   |
+-----------------------------------------------------------------------------+
| KATMAN 6: ALTYAPI & YÖNETİŞİM (Logger, CorrelationId, ErrorHandler, Health) |
+-----------------------------------------------------------------------------+
```

---

## 3. Katmanların Sorumlulukları ve Dosya Eşleşmeleri

| Katman | Adı | Sorumluluk | Proje Klasörleri / Dosyaları |
| :--- | :--- | :--- | :--- |
| **Katman 1** | Sunum / Tüketici | Kullanıcı arayüzü, form girdisi, canlı protokol izleme | `frontend/` (`QuoteCalculator.vue`, `LiveInspector.vue`, `HistoryAndHealth.vue`) |
| **Katman 2** | İş Süreci Orkestrasyonu | Servis çağrı sırasını yönetme, paralel dış API çağrısı, `ms` ölçümü | `services/api-gateway/src/layer2-orchestration/shipmentOrchestrator.js` |
| **Katman 3** | Servis & Sözleşme | REST, SOAP/WSDL, gRPC/Protobuf sunucu & istemci uç noktaları | `contracts/`, `services/soap-customs-service/server.js`, `services/grpc-pricing-service/server.js`, `services/api-gateway/src/layer3-service/` |
| **Katman 4** | İş Mantığı | Desi hesabı, vergi/KDV tarifesi, girdi doğrulama, hava gecikme riski | `services/grpc-pricing-service/logic/`, `services/soap-customs-service/logic/`, `services/api-gateway/src/layer4-business-logic/` |
| **Katman 5** | Veri Erişimi | SQLite (`sql.js`) bağlantısı, şema oluşturma, kalıcı CRUD | `services/api-gateway/src/layer5-data-access/` |
| **Katman 6** | Altyapı & Yönetişim | `X-Correlation-Id`, JSON loglama, hata yönetimi, canlı sağlık kontrolü | `services/api-gateway/src/layer6-infrastructure/` |

---

## 4. Protokol ve Sözleşme Detayları

1. **SOAP / WSDL (`contracts/customs.wsdl` — Port `4001`):**
   - `CustomsService` / `CustomsPort` / `CalculateCustoms` operasyonu.
   - `http://localhost:4001/wsdl?wsdl` üzerinden gerçek WSDL XML dokümanı sunulur.
   - `soapClient.js` her çağrıda `lastRequest` ve `lastResponse` ham XML zarflarını yakalayarak Live Inspector'a aktarır.
2. **gRPC / Protobuf (`contracts/pricing.proto` — Port `50051`):**
   - `logisoa.pricing.PricingService` altında `CalculateShippingPrice` ve `HealthCheck` RPC metodları tanımlıdır.
   - En×Boy×Yükseklik / 5000 formülüyle desi hesabı yapar ve gerçek ağırlıkla kıyaslayarak ücretlendirilen ağırlığı belirler.
3. **Harici Public API'ler (API Key Gerektirmez):**
   - **Frankfurter API:** `https://api.frankfurter.app/latest?from=USD&to=TRY,EUR`
   - **Open-Meteo API:** `https://api.open-meteo.com/v1/forecast`
   - Her iki istemcide **4 saniye timeout** ve internet kesintisine karşı güvenli **fallback** mekanizması bulunur; yanıt içinde `source: "live"` veya `source: "fallback"` açıkça döner.

---

## 5. Sunum Konuşma Notları (5 Dakikalık Demo Akışı)

1. **Giriş (30 sn):** Projeyi tanıtın: *"LogiSOA, tek bir kargo teklifini oluştururken REST, SOAP, gRPC ve iki harici Public API'yi 6 katmanlı SOA prensipleriyle orkestre eden bir sistemdir."*
2. **Sistem Sağlığı & Mimari Harita (45 sn):** 3. sekme olan **Geçmiş Gönderiler & Sistem Sağlığı** ekranını açın. 6 servisin `UP` rozetlerini ve 6 katmanlı mimari haritasını gösterin.
3. **Canlı Orkestrasyon (1.5 dk):** 1. sekmede örneğin *İstanbul → Almanya (Berlin), Elektronik, $450, Ekspres* seçip **Orkestrasyonu Başlat ve Hesapla** butonuna basın. gRPC fiyatını, SOAP gümrük vergisini, canlı USD/TRY kurunu ve Berlin hava durumunu gösterin.
4. **Sunumun Yıldızı — Canlı Protokol İzleyici (1.5 dk):** **Protokol İzleyicide İncele** butonuna tıklayın:
   - `X-Correlation-Id` ve 8 adımlı `ms` zaman çizelgesini gösterin.
   - **SOAP sekmesinde** giden/gelen ham XML zarfını gösterip `http://localhost:4001/wsdl?wsdl` linkine tıklayarak canlı WSDL'i tarayıcıda açın.
   - **gRPC sekmesinde** `pricing.proto` sözleşmesini ve Protobuf yanıtını gösterin.
   - **Harici API sekmesinde** Frankfurter ve Open-Meteo'nun `source: "live"` ham JSON çıktısını gösterin.
5. **Kalıcılık & Kapanış (45 sn):** 3. sekmeye dönerek oluşturulan teklifin SQLite veritabanına yazıldığını gösterin ve bir kaydı silerek CRUD akışını doğrulayın.
