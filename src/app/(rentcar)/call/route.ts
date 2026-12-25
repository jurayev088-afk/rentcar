import { toE164Uz } from "@/src/lib/input-masks";

export function GET(request: Request) {
  const n = new URL(request.url).searchParams.get("n") || "";
  const e164 = toE164Uz(n);
  if (!e164) {
    return new Response("Invalid phone", { status: 400 });
  }
  const tel = `tel:${e164}`;
  return new Response(
    `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta http-equiv="refresh" content="0;url=${tel}"/>
<title>Call</title>
<script>location.replace(${JSON.stringify(tel)});</script>
</head>
<body></body>
</html>`,
    {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
      },
    },
  );
}
