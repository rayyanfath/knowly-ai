# Load Balancer & Failover Documentation — Knowly AI

Dokumen ini menjelaskan implementasi Load Balancer di **Knowly AI**, yang terdiri dari 2 lapisan:
1. **AI / LLM Load Balancer & Failover** (Lapisan Layanan RAG di Backend)
2. **Reverse Proxy Load Balancer** (Lapisan Infrastruktur dengan Nginx)

---

## 1. AI / LLM Load Balancer & Failover

### Mengapa Dibutuhkan?
Pesan kesalahan:
> *"Layanan AI sedang tidak dapat dihubungi. Pertanyaan Anda tidak hilang — coba kirim lagi."*

Terjadi ketika backend FastAPI gagal menghubungi endpoint model LLM upstream (misalnya karena tunnel Cloudflare mati, endpoint lokal mati, timeout, atau rate-limit HTTP 429/502).

Untuk mencegah hal tersebut, Knowly AI memiliki **LLMLoadBalancer** cerdas yang mendukung:
- **Automatic Failover**: Jika endpoint primer gagal, request otomatis diarahkan ke endpoint cadangan (secondary / fallback) tanpa membuat user mengalami error.
- **Circuit Breaker / Cooldown**: Endpoint yang gagal otomatis masuk status *cooldown* (default 30 detik). Request berikutnya tidak akan membuang waktu mencoba endpoint yang sedang mati.
- **Probe Recovery**: Setelah masa cooldown habis, endpoint otomatis di-probe kembali. Jika semua endpoint dalam cooldown, sistem mencoba endpoint dengan waktu cooldown terdekat.
- **Round-Robin & Priority**: Pilihan strategi rotasi seimbang (*round-robin*) atau prioritas (*failover*).

### Konfigurasi Environment Variables

#### Opsi 1: Multi-URL Comma-Separated
Cukup pisahkan beberapa URL dengan koma di `LLM_BASE_URL`:
```env
LLM_BASE_URL=https://primary-tunnel.trycloudflare.com/v1,https://secondary-tunnel.trycloudflare.com/v1
LLM_API_KEY=sk-xxxx
LLM_MODEL=cx/gpt-6-luna
LLM_STRATEGY=failover
```

#### Opsi 2: Dedicated Primary & Fallback Provider
Gunakan endpoint terpisah sebagai fallback:
```env
LLM_BASE_URL=https://primary.example.com/v1
LLM_API_KEY=sk-primary-key
LLM_MODEL=cx/gpt-6-luna

LLM_FALLBACK_BASE_URL=https://api.openai.com/v1
LLM_FALLBACK_API_KEY=sk-openai-key
LLM_FALLBACK_MODEL=gpt-4o-mini
```

#### Opsi 3: Konfigurasi JSON Lengkap (`LLM_ENDPOINTS_JSON`)
Untuk konfigurasi multi-provider dengan model, key, priority, dan timeout berbeda:
```env
LLM_ENDPOINTS_JSON=[{"name":"local-router","base_url":"https://luck-usage-specialty-mirror.trycloudflare.com/v1","api_key":"sk-xxx","model":"cx/gpt-6-luna","priority":1},{"name":"openai-backup","base_url":"https://api.openai.com/v1","api_key":"sk-yyy","model":"gpt-4o-mini","priority":2}]
```

### Monitoring Endpoint Health
Endpoint health status dapat dipantau langsung melalui:
```http
GET /health/llm
```
Contoh respon:
```json
{
  "status": "ok",
  "endpoints": [
    {
      "name": "primary",
      "priority": 1,
      "is_healthy": true,
      "is_available": true,
      "consecutive_failures": 0,
      "cooldown_remaining_sec": 0,
      "total_requests": 14,
      "total_failures": 0
    }
  ]
}
```

---

## 2. Infrastructure Load Balancer (Nginx)

Untuk mendistribusikan beban trafik HTTP dari user ke beberapa instance backend FastAPI:

### Arsitektur
- **Nginx Reverse Proxy** (`nginx/nginx.conf`) mendengarkan di port 80.
- Menggunakan algoritma `least_conn` ke cluster backend.
- Mendukung failover otomatis (`proxy_next_upstream error timeout http_502 http_503 http_504`).
- Health check terisolasi di `/lb-health`.

### Menjalankan dengan Docker Compose
```bash
# Menjalankan load balancer, frontend, dan backend
docker compose up -d

# Menskalakan backend ke 3 instance secara horizontal
docker compose up -d --scale backend=3
```

---

## 3. Menjaga Cloudflare Tunnel Tetap Aktif

Jika menggunakan router LLM lokal (misal port `20128`) yang dihubungkan via Cloudflare Tunnel:
1. Pastikan proses `cloudflared` berjalan:
   ```bash
   cloudflared tunnel --url http://127.0.0.1:20128
   ```
2. Atau pasang sebagai Windows Service agar otomatis berjalan saat komputer menyala:
   ```bash
   cloudflared service install
   ```
3. Update `LLM_BASE_URL` di Railway jika URL tunnel trycloudflare diperbarui.
