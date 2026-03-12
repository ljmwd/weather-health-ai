import { NextRequest, NextResponse } from 'next/server';
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const location = body.location || process.env.DEFAULT_LOCATION || '101010100';

    if (!process.env.WEATHER_KEY) {
      return NextResponse.json({ error: '缺少 WEATHER_KEY，请检查 .env.local' }, { status: 500 });
    }

    const host = 'jn3h2r328g.re.qweatherapi.com';  // 从 QWeather 控制台复制，不要带 https://
    const url = `https://${host}/v7/weather/now?location=${location}&key=${process.env.WEATHER_KEY}`;

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`天气API状态: ${res.status}`);
    }

    const data = await res.json();

    if (data.code !== '200') {
      return NextResponse.json({ error: data.message || '天气查询失败' }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      location: data.basic?.location || '未知',
      temp: data.now?.temp,
      feelsLike: data.now?.feelsLike,
      text: data.now?.text,
      humidity: data.now?.humidity
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: '服务器错误，请检查日志' }, { status: 500 });
  }
}