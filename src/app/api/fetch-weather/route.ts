// src/app/api/fetch-weather/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const location = body.location || process.env.DEFAULT_LOCATION || '101010100';

    // 检查必要的环境变量
    if (!process.env.WEATHER_KEY || !process.env.WEATHER_HOST) {
      console.error('Missing environment variables:', {
        WEATHER_KEY: !!process.env.WEATHER_KEY,
        WEATHER_HOST: !!process.env.WEATHER_HOST
      });
      return NextResponse.json({ error: '缺少必要的环境变量' }, { status: 500 });
    }

    // 保护API密钥，只显示前4位和后4位
    const maskedKey = `${process.env.WEATHER_KEY.slice(0, 4)}...${process.env.WEATHER_KEY.slice(-4)}`;

    // 使用环境变量中的主机名，调整API路径（去掉版本号，尝试直接路径）
    // 尝试使用HTTP协议，因为某些自定义域名可能不支持HTTPS
    const url = `https://${process.env.WEATHER_HOST}/v7/weather/now?location=${location}&key=${process.env.WEATHER_KEY}`;

    console.log('Fetching weather data from:', url.replace(process.env.WEATHER_KEY, maskedKey));
    console.log('Using WEATHER_HOST:', process.env.WEATHER_HOST);
    console.log('Using WEATHER_KEY:', maskedKey);

    const res = await fetch(url, {
      headers: {
        'Accept': 'application/json'
      },
      cache: 'no-store',
      // 允许不安全的HTTPS（如果是HTTPS的话）
      // @ts-ignore
      rejectUnauthorized: false
    });

    console.log('Weather API response status:', res.status);
    console.log('Weather API response headers:', res.headers);

    const responseText = await res.text();
    console.log('Weather API response text:', responseText);

    if (!res.ok) {
      console.error('Weather API error response:', responseText);
      throw new Error(`天气API状态: ${res.status}, 响应: ${responseText}`);
    }

    let data;
    try {
      data = JSON.parse(responseText);
      console.log('Weather API parsed data:', JSON.stringify(data, null, 2));
    } catch (parseError) {
      console.error('JSON parse error:', parseError);
      return NextResponse.json({ error: '天气API返回数据格式错误' }, { status: 500 });
    }

    if (data.code !== '200') {
      return NextResponse.json({ error: data.message || '天气查询失败' }, { status: 400 });
    }

    // 确保数据结构正确
    if (!data.now) {
      console.error('Weather API data structure error:', data);
      return NextResponse.json({ error: '天气API返回数据结构异常' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      location: data.location?.name || '未知',
      temp: data.now?.temp || '0',
      feelsLike: data.now?.feelsLike || '0',
      text: data.now?.text || '未知',
      humidity: data.now?.humidity || '0',
      windScale: data.now?.windScale || '0',
      windDir: data.now?.windDir || '未知',
      updateTime: data.updateTime || new Date().toISOString()
    });
  } catch (error) {
    console.error('Fetch weather error:', error);
    return NextResponse.json({ error: `获取天气数据失败: ${error instanceof Error ? error.message : '未知错误'}` }, { status: 500 });
  }
}