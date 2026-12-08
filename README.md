# VELOCITY MOTORS — Premium Automotive Marketplace

**VELOCITY MOTORS** — HTML5, CSS3/SCSS, Vanilla JavaScript va Node.js/Express asosida qurilgan premium avtomobil onlayn do‘koni.

## Asosiy imkoniyatlar
- **240 ta haqiqiy avtomobil katalogi** (takrorlarsiz, noyob ID va tekshirilgan Wikimedia Commons rasmlari bilan):
  - **BMW:** 50 ta model
  - **Mercedes-Benz:** 50 ta model
  - **Lamborghini:** 50 ta model
  - **Ferrari:** 50 ta model
  - **O‘zbekiston bozori avtomobillari:** 15 ta model
  - **Limited Edition giperkarlar:** 5 ta model
  - **Elektromobillar:** 20 ta model (batareya kWh, yurish masofasi km, zaryadlash quvvati bilan)
- **Kuchli qidiruv va birgalikda ishlaydigan filtrlar**: brend, model, yil oralig‘i, maksimal narx, kuzov turi, dvigatel/yoqilg‘i turi, minimal quvvat (HP), yangi/ishlatilgan holati va saralash.
- **Taqqoslash tizimi**: 2–4 ta avtomobilni yonma-yon solishtirish va eng yaxshi ko‘rsatkichlarni avtomatik ajratib ko‘rsatish.
- **AI Smart Seller**: OpenAI API orqali backendda ishlaydigan virtual avto-maslahatchi (faqat real 240 ta katalog ma’lumotlariga asoslanadi).
- **3 ta til**: O‘zbek (`uz`), Rus (`ru`) va Ingliz (`en`) tillari (`localStorage` da saqlanadi).
- **Sevimlilar, Buyurtma savatchasi, Dark/Light rejim, Responsiv dizayn, Offline/404 himoyasi.**

## Loyiha tuzilishi

```text
velocity-motors/
├── index.html
├── style.css
├── responsive.css
├── app.js
├── cars-data.js
├── translations.js
├── package.json
├── README.md
├── .env.example
├── scss/
│   ├── main.scss
│   ├── _variables.scss
│   ├── _header.scss
│   ├── _hero.scss
│   ├── _cars.scss
│   ├── _components.scss
│   └── _responsive.scss
├── backend/
│   ├── server.js
│   ├── routes/
│   ├── controllers/
│   └── services/
└── assets/
    ├── images/
    ├── icons/
    └── fonts/
```

## O‘rnatish va ishga tushirish

### 1. Statik rejim (Frontend)
`index.html` faylini to‘g‘ridan-to‘g‘ri zamonaviy brauzerda ochishingiz mumkin. Katalog, qidiruv, filtrlar, taqqoslash, sevimlilar va 3 til to‘liq ishlaydi.

### 2. To‘liq Backend + AI Smart Seller rejimi (Node.js >= 18)
1. Bog‘liqliklarni o‘rnating:
   ```bash
   npm install
   ```
2. `.env.example` dan `.env` yarating va OpenAI API kalitingizni kiriting:
   ```bash
   cp .env.example .env
   ```
   `.env` ichida:
   ```env
   PORT=3000
   OPENAI_API_KEY=sk-...
   OPENAI_MODEL=gpt-4o-mini
   ```
3. SCSS ni qayta kompilyatsiya qilish (ixtiyoriy, `style.css` tayyor holda berilgan):
   ```bash
   npm run sass
   ```
4. Serverni ishga tushiring:
   ```bash
   npm start
   ```
5. Brauzerda oching: `http://localhost:3000`

> **Eslatma:** Agar `OPENAI_API_KEY` kiritilmagan bo‘lsa, saytning barcha boshqa funksiyalari ishlashda davom etadi va AI bo‘limida API kaliti sozlanmaganligi haqida tushunarli xabar ko‘rsatiladi.

## API Endpointlar
- `GET /api/health` — Server va katalog statistikasi
- `GET /api/cars` — Katalog filtrlash va sahifalash
- `GET /api/cars/:id` — Bitta avtomobil ma’lumoti
- `GET /api/ai/status` — AI API holati
- `POST /api/ai/chat` — AI Smart Seller so‘rovi
- `GET /api/orders` / `POST /api/orders` — Buyurtmalar ro‘yxati va yangi buyurtma yuborish
