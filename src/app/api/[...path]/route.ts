import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return handleProxy(req, params);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return handleProxy(req, params);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return handleProxy(req, params);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return handleProxy(req, params);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return handleProxy(req, params);
}

async function handleProxy(req: NextRequest, paramsPromise: Promise<{ path: string[] }>) {
  const { path } = await paramsPromise;
  const backendApiUrl = process.env.BACKEND_API_URL || "http://140.245.108.151/api";
  const targetUrl = `${backendApiUrl}/${path.join("/")}${req.nextUrl.search}`;

  const headers = new Headers();
  req.headers.forEach((value, key) => {
    const lowerKey = key.toLowerCase();
    if (lowerKey !== "host" && lowerKey !== "connection") {
      headers.set(key, value);
    }
  });

  // Explicitly inject Web Client identifier for Laravel Sanctum
  headers.set("X-Client-Type", "web");

  // Pass Client Physical IP and User-Agent to backend for AuditLog & LoginHistory
  const clientIp = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip");
  if (clientIp) {
    headers.set("X-Forwarded-For", clientIp);
    headers.set("X-Real-IP", clientIp);
  }

  let body: ReadableStream<Uint8Array> | null = null;
  if (req.method !== "GET" && req.method !== "HEAD" && req.body) {
    body = req.body;
  }

  try {
    const res = await fetch(targetUrl, {
      method: req.method,
      headers,
      body,
      redirect: "follow",
      // @ts-expect-error Route handlers explicitly bypass some types here
      duplex: "half",
    });

    const resHeaders = new Headers();
    res.headers.forEach((value, key) => {
      resHeaders.set(key, value);
    });

    const resContentType = res.headers.get("content-type") ?? "";
    if (resContentType.includes("application/json")) {
      const json = await res.json();
      return NextResponse.json(json, { status: res.status, headers: resHeaders });
    } else {
      const blob = await res.blob();
      return new NextResponse(blob, { status: res.status, headers: resHeaders });
    }
  } catch (error: unknown) {
    console.error("BFF Proxy Error:", error);
    return NextResponse.json({ message: (error as Error).message || "BFF Proxy Error" }, { status: 502 });
  }
}
