// src/app/api/geo-lookup/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { city } = await req.json();
    if (!city) {
      return NextResponse.json({ error: '缺少城市名' }, { status: 400 });
    }

    console.log('Geo lookup requested for:', city);

    if (!process.env.WEATHER_KEY || !process.env.WEATHER_HOST) {
      return NextResponse.json({ error: '缺少环境变量' }, { status: 500 });
    }

const url = `https://${process.env.WEATHER_HOST}/geo/v2/city/lookup?location=${encodeURIComponent(city)}&key=${process.env.WEATHER_KEY}`;

    const res = await fetch(url);
    if (!res.ok) {
      console.error('Geo API HTTP error:', res.status);
      return NextResponse.json({ error: `天气 API 响应失败: ${res.status}` }, { status: res.status });
    }

    const data = await res.json();

    if (data.code !== '200' || !data.location || data.location.length === 0) {
      return NextResponse.json({ id: '', error: '未找到匹配的城市' }, { status: 404 });
    }

    return NextResponse.json({
      id: data.location[0].id,
      name: data.location[0].name
    });
  } catch (error) {
    console.error('Geo lookup error:', error);
    return NextResponse.json({ error: `城市查询失败: ${error instanceof Error ? error.message : '未知错误'}` }, { status: 500 });
  }
}