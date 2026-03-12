// src/app/api/analyze/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const weatherData = body.weatherData;

    if (!weatherData) {
      return NextResponse.json({ error: '缺少天气数据' }, { status: 400 });
    }

    if (!process.env.QWEN_API_KEY) {
      return NextResponse.json({ error: '缺少 QWEN_API_KEY，请检查 .env.local' }, { status: 500 });
    }

    // 构建给Qwen的Prompt（中文效果更好）
    const prompt = `
你是专业的AI健康管家，基于中国卫健委、WHO标准，分析以下天气数据对人体健康的影响，给出实用建议。

天气数据：${JSON.stringify(weatherData, null, 2)}

输出必须严格JSON格式，不要添加任何额外文字或解释：
{
  "summary": "总体健康影响评估（一句话，例如：低风险/中风险/高风险 - 原因简述）",
  "impacts": [
    {
      "factor": "温度",
      "effect": "易感冒/中暑/脱水等",
      "severity": "低/中/高"
    },
    ...
  ],
  "suggestions": "今天建议：多喝水、穿保暖衣、避免外出等（200字以内，实用具体）"
}

分析规则：
- 温度 < 10°C：低温风险（感冒、关节痛）
- 温度 > 28°C：高温风险（中暑、脱水）
- 湿度 > 80%：闷热、易疲劳
- 天气含“霾/雾”：呼吸道风险
- 针对大陆城市常见情况
`;

    // 调用阿里DashScope Qwen API
    const qwenResponse = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.QWEN_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'qwen-turbo',  // 或 qwen-plus / qwen-max，根据你的额度
        input: {
          messages: [
            { role: 'system', content: '你是一个专业的健康顾问，只输出JSON。' },
            { role: 'user', content: prompt }
          ]
        },
        parameters: {
          result_format: 'message',
          temperature: 0.6,
          max_tokens: 400
        }
      })
    });

    if (!qwenResponse.ok) {
      throw new Error(`Qwen API 失败: ${qwenResponse.status}`);
    }

    const qwenData = await qwenResponse.json();
    const aiText = qwenData.output.choices[0].message.content;

    let report;
    try {
      report = JSON.parse(aiText);
    } catch (e) {
      report = { rawOutput: aiText, parseError: 'AI未返回标准JSON' };
    }

    return NextResponse.json({
      success: true,
      report
    });
  } catch (error) {
    console.error('Analyze error:', error);
    return NextResponse.json({ error: 'AI分析失败，请检查日志或API Key' }, { status: 500 });
  }
}