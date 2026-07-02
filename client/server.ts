import "dotenv/config";
import express, { Request, Response } from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

const KODEBAYAR_API_URL = process.env.KODEBAYAR_API_URL || "http://localhost:3000/api";

async function proxyFetch(url: string, options?: RequestInit): Promise<{ ok: boolean; status: number; data: any }> {
  try {
    const response = await fetch(url, options);
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (err: any) {
    throw new Error(`Kodebayar API unreachable: ${err.message}`);
  }
}

async function startServer() {
  const app = express();
  // Enable CORS for all origins (development)
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });
  const PORT = 3080;

  app.use(express.json());


  // GET /api/products-categories → Kodebayar API (returns both categories and products)
  app.get("/api/products-categories", async (req: Request, res: Response) => {
    const { provider, phoneNumber, referer, categoryId } = req.query;
    if (!phoneNumber) {
      return res.status(400).json({ success: false, message: "phoneNumber is required" });
    }
    try {
      const params = new URLSearchParams();
      if (provider) params.set("provider", provider as string);
      params.set("phoneNumber", phoneNumber as string);
      if (referer) params.set("referer", referer as string);
      if (categoryId) params.set("categoryId", categoryId as string);

      const { ok, status, data } = await proxyFetch(`${KODEBAYAR_API_URL}/products-categories?${params}`);
      return res.status(ok ? 200 : status).json(data);
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  });

  // POST /api/orders → Kodebayar API
  app.post("/api/orders", async (req: Request, res: Response) => {
    const { provider, phoneNumber, productCode, referenceCode, categoryId, referer } = req.body;
    if (!productCode) return res.status(400).json({ success: false, message: "productCode is required" });
    if (!phoneNumber) return res.status(400).json({ success: false, message: "phoneNumber is required" });
    try {
      const body: Record<string, string> = { provider, phoneNumber, productCode, categoryId };
      if (referenceCode) body.referenceCode = referenceCode;
      if (referer) body.referer = referer;

      const { ok, status, data } = await proxyFetch(`${KODEBAYAR_API_URL}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      return res.status(ok ? 200 : status).json(data);
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  });

  // GET /api/orders/:code → Kodebayar API
  app.get("/api/orders/:code", async (req: Request, res: Response) => {
    const { code } = req.params;
    const { referer } = req.query;
    if (!code) return res.status(400).json({ success: false, message: "Payment code is required" });
    if (!referer) return res.status(400).json({ success: false, message: "Referer (provider) is required" });
    try {
      const { ok, status, data } = await proxyFetch(`${KODEBAYAR_API_URL}/orders/${referer}?code=${code}`);
      return res.status(ok ? 200 : status).json(data);
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  });

  // GET /api/barcode/:code → Kodebayar API (pipe binary image)
  app.get("/api/barcode/:code", async (req: Request, res: Response) => {
    const { code } = req.params;
    if (!code) return res.status(400).json({ success: false, message: "Barcode code is required" });
    try {
      const response = await fetch(`${KODEBAYAR_API_URL}/barcode/${code}`, {
        headers: { Accept: "image/png" },
      });
      if (!response.ok || !response.body) {
        const err = await response.json().catch(() => ({ message: "Failed to fetch barcode" }));
        return res.status(response.status).json({ success: false, message: (err as any).message });
      }
      res.setHeader("Content-Type", response.headers.get("Content-Type") || "image/png");
      // Pipe the response body stream directly
      const { Readable } = await import("stream");
      const nodeStream = Readable.fromWeb(response.body as any);
      nodeStream.pipe(res);
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Proxying API requests to: ${KODEBAYAR_API_URL}`);
  });
}

startServer();
