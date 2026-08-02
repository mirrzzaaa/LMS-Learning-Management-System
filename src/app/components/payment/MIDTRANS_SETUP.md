# Midtrans Payment Integration Setup

## ✅ Yang Sudah Dikonfigurasi

1. **Backend Endpoints**:
   - ✅ `/payment/midtrans/create-token` - Create payment token
   - ✅ `/payment/midtrans/notification` - Webhook handler
   - ✅ `/payment/status/:orderId` - Check payment status

2. **Frontend Components**:
   - ✅ `MidtransPayment.tsx` - Payment button dengan Snap integration
   - ✅ `PaymentStatusChecker.tsx` - Real-time payment status checker
   - ✅ `PaymentDetailCard.tsx` - Order summary display

3. **Integration**:
   - ✅ StudentPayment page sudah menggunakan MidtransPayment component
   - ✅ Auto-enrollment ke course setelah payment success
   - ✅ Transaction tracking di database

## ⚙️ Konfigurasi yang Diperlukan

### 1. Dapatkan Midtrans Client Key

1. Daftar/Login ke Midtrans Sandbox: https://dashboard.sandbox.midtrans.com/
2. Pergi ke **Settings** → **Access Keys**
3. Salin **Client Key** (format: `SB-Mid-client-xxxxx`)

### 2. Update Client Key di Frontend

Buka file: `/src/app/components/payment/MidtransPayment.tsx`

Pada **line 34**, ganti:
```typescript
script.setAttribute("data-client-key", "SB-Mid-client-YOUR_CLIENT_KEY");
```

Dengan Client Key Anda:
```typescript
script.setAttribute("data-client-key", "SB-Mid-client-abc123xyz");
```

### 3. Konfigurasi Webhook di Midtrans Dashboard

1. Login ke Midtrans Dashboard
2. Pergi ke **Settings** → **Configuration** → **Notification URL**
3. Masukkan URL webhook:
   ```
   https://qwylaetghgoiqvggumrj.supabase.co/functions/v1/server/make-server-21787a85/payment/midtrans/notification
   ```

### 4. Server Key (Sudah Dikonfigurasi)

✅ `MIDTRANS_SERVER_KEY` sudah tersedia di Supabase Edge Function environment.

## 🧪 Testing Payment

### Mode Sandbox (Testing)

Gunakan kartu kredit test berikut:

**Successful Payment:**
- Card Number: `4811 1111 1111 1114`
- CVV: `123`
- Exp Date: `01/25` (atau bulan/tahun di masa depan)
- 3DS: `112233`

**Failed Payment:**
- Card Number: `4911 1111 1111 1113`

**Pending Payment:**
- Card Number: `4611 1111 1111 1112`

Dokumentasi lengkap: https://docs.midtrans.com/docs/testing-payment

## 📊 Payment Flow

1. User klik "Bayar Sekarang" di StudentPayment page
2. Frontend request token dari backend endpoint
3. Backend create transaction di Midtrans dan return token
4. Frontend buka Midtrans Snap popup
5. User pilih metode pembayaran dan bayar
6. Midtrans kirim notification ke webhook endpoint
7. Backend update transaction status & enroll user ke course
8. User redirect ke course detail page

## 🔍 Troubleshooting

### Error: "Payment gateway not configured"
- Pastikan `MIDTRANS_SERVER_KEY` sudah ada di Supabase secrets

### Error: "Midtrans Snap belum dimuat"
- Pastikan Client Key sudah benar
- Cek console browser untuk error loading Snap script
- Pastikan tidak ada ad-blocker yang block script Midtrans

### Payment berhasil tapi user tidak ter-enroll
- Cek webhook URL sudah benar di Midtrans Dashboard
- Cek server logs untuk error saat processing webhook
- Cek database `transactions` table untuk status

## 🚀 Production Checklist

Sebelum production:

- [ ] Ganti Sandbox URL ke Production:
  - `https://app.sandbox.midtrans.com` → `https://app.midtrans.com`
- [ ] Update Server Key & Client Key ke Production keys
- [ ] Test semua payment methods (Credit Card, Bank Transfer, E-Wallet, dll)
- [ ] Configure production webhook URL
- [ ] Enable email notifications untuk payment success/failure
- [ ] Setup monitoring untuk failed payments

## 📚 Resources

- Midtrans Documentation: https://docs.midtrans.com/
- Snap Integration Guide: https://docs.midtrans.com/docs/snap-integration-guide
- API Reference: https://api-docs.midtrans.com/
