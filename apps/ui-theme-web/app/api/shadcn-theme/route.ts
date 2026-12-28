import type { NextRequest } from 'next/server';

// ui.shadcn.com sends no cors header, so the browser cannot read a preset itself
export async function GET(request: NextRequest) {
  const preset = request.nextUrl.searchParams.get('preset') ?? '';

  if (!/^[a-z][0-9A-Za-z]{1,19}$/.test(preset))
    return Response.json({ error: 'Invalid preset code.' }, { status: 400 });

  try {
    const response = await fetch(
      `https://ui.shadcn.com/init?preset=${preset}&only=theme`,
      { next: { revalidate: 86_400 }, signal: AbortSignal.timeout(10_000) }
    );

    if (!response.ok)
      return Response.json({ error: 'Unknown preset code.' }, { status: 404 });

    const { cssVars } = await response.json();

    return Response.json({ cssVars });
  } catch {
    return Response.json({ error: 'shadcn did not answer.' }, { status: 502 });
  }
}
