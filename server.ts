import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { CATALOG_PRODUCTS } from './src/data/catalog.ts';
import type { DeliveryMethod, Product } from './src/types/store.ts';
import {
  computeAuthoritativeTotals,
  PAYMENT_REF_PATTERN,
  validateCardFields,
} from './src/utils/paymentLogic.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

let cachedDynamicProducts: Product[] = [];
let lastDynamicProductsFetchMs = 0;

async function getMergedCatalog(): Promise<Product[]> {
  const now = Date.now();
  if (now - lastDynamicProductsFetchMs < 15000 && cachedDynamicProducts.length > 0) {
    return [...CATALOG_PRODUCTS, ...cachedDynamicProducts];
  }

  try {
    const firestoreUrl = `https://firestore.googleapis.com/v1/projects/focused-wave-glhpf/databases/ai-studio-3e93d1e8-201b-4cdf-9811-869e3fe78325/documents/products?pageSize=100`;
    const res = await fetch(firestoreUrl);
    if (res.ok) {
      const data = (await res.json()) as {
        documents?: Array<{ fields?: Record<string, unknown> }>;
      };
      if (Array.isArray(data.documents)) {
        cachedDynamicProducts = data.documents
          .map((docItem) => {
            const f = (docItem.fields || {}) as Record<string, any>;
            const id = f.id?.stringValue;
            const name = f.name?.stringValue;
            const priceNgn = Number(
              f.priceNgn?.doubleValue ?? f.priceNgn?.integerValue ?? 0
            );
            if (!id || !name || priceNgn <= 0) return null;
            return {
              id,
              name,
              brand: f.brand?.stringValue || 'Blaze Atelier',
              department: f.department?.stringValue || 'Men',
              category: f.category?.stringValue || 'Apparel',
              sizeType: f.sizeType?.stringValue || 'apparel',
              sizes: (f.sizes?.arrayValue?.values || []).map(
                (v: any) => v.stringValue || ''
              ),
              colors: (f.colors?.arrayValue?.values || []).map((v: any) => ({
                name: v.mapValue?.fields?.name?.stringValue || '',
                hex: v.mapValue?.fields?.hex?.stringValue || '#111113',
              })),
              priceNgn,
              inStock: f.inStock?.booleanValue !== false,
              stockCount: Number(f.stockCount?.integerValue ?? 10),
              description: f.description?.stringValue || '',
              fitNote: f.fitNote?.stringValue || '',
              rating: 5,
              reviewCount: 1,
              featuredRank: 1,
            } as Product;
          })
          .filter((p): p is Product => p !== null);
        lastDynamicProductsFetchMs = now;
      }
    }
  } catch {
    // Fall back to existing cached or static catalog on network error
  }

  return [...CATALOG_PRODUCTS, ...cachedDynamicProducts];
}

interface PendingPaymentIntent {
  reference: string;
  channel: 'card' | 'bank_transfer';
  subtotalNgn: number;
  deliveryFeeNgn: number;
  totalNgn: number;
  amountKobo: number;
  status: 'pending' | 'paid';
  createdAtMs: number;
  virtualAccount?: {
    bankName: string;
    accountNumber: string;
    accountName: string;
    amountNgn: number;
    expiresAtIso: string;
  };
}

const pendingIntents = new Map<string, PendingPaymentIntent>();

function pruneOldIntents() {
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [key, intent] of pendingIntents.entries()) {
    if (intent.createdAtMs < cutoff) {
      pendingIntents.delete(key);
    }
  }
  if (pendingIntents.size > 500) {
    const oldestKey = pendingIntents.keys().next().value;
    if (oldestKey) pendingIntents.delete(oldestKey);
  }
}

function getPaystackSecret(): string | null {
  const raw = (process.env.PAYSTACK_SECRET_KEY || '').trim();
  if (!raw || raw === 'MY_PAYSTACK_SECRET_KEY') return null;
  return raw;
}

function generateVirtualAccountNumber(): string {
  const randomEight = crypto.randomInt(10000000, 99999999);
  return `78${randomEight}`;
}

async function createServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '64kb' }));

  // Public gateway capabilities (never returns secret keys)
  app.get('/api/payments/config', (_req, res) => {
    const liveMode = Boolean(getPaystackSecret());
    res.json({
      provider: liveMode ? 'Paystack' : 'Paystack Sandbox',
      currency: 'NGN',
      liveMode,
      channels: ['Card Payment', 'Bank Transfer', 'Pay on Delivery'],
    });
  });

  // Initialize a payment intent with server-authoritative Naira totals
  app.post('/api/payments/initialize', async (req, res) => {
    try {
      pruneOldIntents();
      const body = req.body as {
        items?: { productId: string; quantity: number }[];
        deliveryMethod?: DeliveryMethod;
        channel?: 'card' | 'bank_transfer';
        email?: string;
      };

      const deliveryMethod: DeliveryMethod =
        body.deliveryMethod === 'Hub Pickup'
          ? 'Hub Pickup'
          : 'Express Delivery';
      const channel: 'card' | 'bank_transfer' =
        body.channel === 'bank_transfer' ? 'bank_transfer' : 'card';

      const catalog = await getMergedCatalog();
      const totals = computeAuthoritativeTotals(
        body.items || [],
        catalog,
        deliveryMethod
      );

      const reference = `BLZ-PAY-${crypto
        .randomBytes(6)
        .toString('hex')
        .toUpperCase()}`;

      const customerEmail =
        typeof body.email === 'string' &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())
          ? body.email.trim().slice(0, 160)
          : 'checkout@blazestore.ng';

      const paystackKey = getPaystackSecret();

      if (paystackKey) {
        const baseUrl = (process.env.APP_URL || `http://localhost:${PORT}`).replace(
          /\/$/,
          ''
        );
        const callbackUrl = `${baseUrl}/?payment_ref=${encodeURIComponent(reference)}`;

        const paystackRes = await fetch(
          'https://api.paystack.co/transaction/initialize',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${paystackKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              email: customerEmail,
              amount: totals.amountKobo,
              currency: 'NGN',
              reference,
              callback_url: callbackUrl,
              channels:
                channel === 'bank_transfer'
                  ? ['bank_transfer', 'bank', 'ussd']
                  : ['card'],
              metadata: {
                deliveryMethod,
                channel,
              },
            }),
          }
        );

        const paystackJson = (await paystackRes.json()) as {
          status?: boolean;
          message?: string;
          data?: {
            authorization_url?: string;
            access_code?: string;
            reference?: string;
          };
        };

        if (!paystackRes.ok || !paystackJson.status || !paystackJson.data) {
          res.status(502).json({
            error:
              paystackJson.message ||
              'Unable to initialize Paystack transaction.',
          });
          return;
        }

        pendingIntents.set(reference, {
          reference,
          channel,
          subtotalNgn: totals.subtotalNgn,
          deliveryFeeNgn: totals.deliveryFeeNgn,
          totalNgn: totals.totalNgn,
          amountKobo: totals.amountKobo,
          status: 'pending',
          createdAtMs: Date.now(),
        });

        res.json({
          mode: 'live_paystack',
          provider: 'Paystack',
          reference,
          channel,
          authorizationUrl: paystackJson.data.authorization_url,
          accessCode: paystackJson.data.access_code,
          subtotalNgn: totals.subtotalNgn,
          deliveryFeeNgn: totals.deliveryFeeNgn,
          totalNgn: totals.totalNgn,
        });
        return;
      }

      // Sandbox mode when PAYSTACK_SECRET_KEY is not configured yet
      const virtualAccount =
        channel === 'bank_transfer'
          ? {
              bankName: 'Wema Bank (Paystack Checkout)',
              accountNumber: generateVirtualAccountNumber(),
              accountName: 'BLAZE STORE CHECKOUT',
              amountNgn: totals.totalNgn,
              expiresAtIso: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
            }
          : undefined;

      pendingIntents.set(reference, {
        reference,
        channel,
        subtotalNgn: totals.subtotalNgn,
        deliveryFeeNgn: totals.deliveryFeeNgn,
        totalNgn: totals.totalNgn,
        amountKobo: totals.amountKobo,
        status: 'pending',
        createdAtMs: Date.now(),
        virtualAccount,
      });

      res.json({
        mode: 'sandbox',
        provider: 'Paystack Sandbox',
        reference,
        channel,
        subtotalNgn: totals.subtotalNgn,
        deliveryFeeNgn: totals.deliveryFeeNgn,
        totalNgn: totals.totalNgn,
        virtualAccount,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Invalid payment request.';
      res.status(400).json({ error: msg });
    }
  });

  // Verify a payment reference before creating the confirmed order receipt
  app.post('/api/payments/verify', async (req, res) => {
    try {
      const body = req.body as {
        reference?: string;
        card?: { cardNumber?: string; expiry?: string; cvv?: string };
      };

      const reference = typeof body.reference === 'string' ? body.reference.trim() : '';
      if (!PAYMENT_REF_PATTERN.test(reference)) {
        res.status(400).json({ error: 'Invalid payment reference format.' });
        return;
      }

      const intent = pendingIntents.get(reference);
      const paystackKey = getPaystackSecret();

      if (paystackKey) {
        const verifyRes = await fetch(
          `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
          {
            headers: {
              Authorization: `Bearer ${paystackKey}`,
            },
          }
        );

        const verifyJson = (await verifyRes.json()) as {
          status?: boolean;
          message?: string;
          data?: {
            status?: string;
            amount?: number;
            currency?: string;
            channel?: string;
            paid_at?: string;
            authorization?: {
              brand?: string;
              last4?: string;
              bank?: string;
            };
          };
        };

        if (!verifyRes.ok || !verifyJson.status || !verifyJson.data) {
          res.status(400).json({
            error:
              verifyJson.message || 'Unable to verify Paystack transaction.',
          });
          return;
        }

        const tx = verifyJson.data;
        if (tx.status !== 'success' || tx.currency !== 'NGN') {
          res.status(402).json({
            error: `Transaction status is ${tx.status || 'incomplete'}. Please complete payment first.`,
          });
          return;
        }

        if (intent && typeof tx.amount === 'number' && tx.amount < intent.amountKobo) {
          res.status(402).json({
            error: 'Paid amount is less than the authoritative order total.',
          });
          return;
        }

        if (intent) {
          intent.status = 'paid';
        }

        const last4 = tx.authorization?.last4;
        const brand = tx.authorization?.brand;
        const maskedInstrument = last4
          ? `${brand || 'Card'} •••• ${last4}`
          : tx.authorization?.bank || 'Bank Transfer';

        res.json({
          verified: true,
          reference,
          paymentProvider: 'Paystack',
          paymentStatus: 'Paid',
          channel: tx.channel || intent?.channel || 'card',
          amountNgn: Math.round((tx.amount || intent?.amountKobo || 0) / 100),
          maskedInstrument,
          paidAtIso: tx.paid_at || new Date().toISOString(),
        });
        return;
      }

      // Sandbox verification
      if (!intent) {
        res.status(404).json({
          error: 'Payment session expired or not found. Please initialize again.',
        });
        return;
      }

      if (intent.status === 'paid') {
        res.status(409).json({
          error: 'This payment reference has already been used.',
        });
        return;
      }

      let maskedInstrument = 'Wema Bank Transfer';
      if (intent.channel === 'card') {
        const cardCheck = validateCardFields({
          cardNumber: body.card?.cardNumber || '',
          expiry: body.card?.expiry || '',
          cvv: body.card?.cvv || '',
        });
        if (!cardCheck.valid) {
          res.status(400).json({
            error:
              Object.values(cardCheck.errors)[0] ||
              'Card details could not be verified.',
          });
          return;
        }
        maskedInstrument = cardCheck.maskedCard;
      }

      intent.status = 'paid';

      res.json({
        verified: true,
        reference,
        paymentProvider: 'Paystack Sandbox',
        paymentStatus: 'Paid',
        channel: intent.channel,
        amountNgn: intent.totalNgn,
        maskedInstrument,
        paidAtIso: new Date().toISOString(),
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Payment verification failed.';
      res.status(500).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Blaze Store server running on http://0.0.0.0:${PORT}`);
  });
}

void createServer();
