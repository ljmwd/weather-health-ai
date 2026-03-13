// src/app/page.tsx
'use client';

import { useState, useCallback } from 'react';
import { ChangeEvent, KeyboardEvent, MouseEvent } from 'react';

// 定义类型接口
interface GeoLookupResponse {
  id: string;
  name?: string;
  error?: string;
}

interface WeatherData {
  success: boolean;
  error?: string;
  location?: string;
  temp?: string;
  feelsLike?: string;
  text?: string;
  humidity?: string;
  [key: string]: any;
}

interface AnalyzeResult {
  success: boolean;
  error?: string;
  report: HealthReport;
}

interface HealthReport {
  summary: string;
  impacts: Array<{
    factor: string;
    effect: string;
    severity: string;
  }>;
  suggestions: string;
}

// 天气图标映射
const weatherIcons: Record<string, string> = {
  '晴': '☀️',
  '多云': '⛅',
  '阴': '☁️',
  '雾': '🌫️',
  '小雨': '🌦️',
  '中雨': '🌧️',
  '大雨': '⛈️',
  '雷阵雨': '⛈️',
  '雪': '❄️',
  '沙尘暴': '🌪️',
};

// 默认城市配置
const DEFAULT_LOCATION = {
  id: '101010100',
  name: '北京',
};

export default function Home() {
  // 状态管理
  const [locationInput, setLocationInput] = useState<string>(DEFAULT_LOCATION.name);
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [report, setReport] = useState<HealthReport | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  // 生成健康报告
  const handleGenerate = useCallback(async () => {
    if (!locationInput.trim()) {
      setError('请输入城市名');
      return;
    }

    setLoading(true);
    setError('');
    setReport(null);
    setWeatherData(null);

    try {
      // 第一步：解析城市 ID
      let realLocationId = locationInput.trim();
      if (!/^\d{9}$/.test(realLocationId)) {
        const geoRes = await fetch('/api/geo-lookup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ city: realLocationId }),
        });

        if (!geoRes.ok) {
          const errorData = await geoRes.json().catch(() => ({ error: '城市查询接口异常' }));
          throw new Error(`城市查询失败: ${errorData.error || '未知错误'}`);
        }

        const geoData = (await geoRes.json()) as GeoLookupResponse;
        if (!geoData.id) {
          throw new Error(geoData.error || '未找到该城市，请检查输入');
        }
        realLocationId = geoData.id;
      }

      // 第二步：获取天气数据
      const weatherRes = await fetch('/api/fetch-weather', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ location: realLocationId }),
      });

      if (!weatherRes.ok) {
        const errorData = await weatherRes.json().catch(() => ({ error: '天气数据接口异常' }));
        throw new Error(`天气数据获取失败: ${errorData.error || '未知错误'}`);
      }

      const weatherData = (await weatherRes.json()) as WeatherData;
      if (!weatherData.success) {
        throw new Error(weatherData.error || '天气数据异常');
      }

      setWeatherData(weatherData);

      // 第三步：AI 生成健康报告
      const analyzeRes = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ weatherData }),
      });

      if (!analyzeRes.ok) {
        const errorData = await analyzeRes.json().catch(() => ({ error: '健康报告接口异常' }));
        throw new Error(`报告生成失败: ${errorData.error || '未知错误'}`);
      }

      const result = (await analyzeRes.json()) as AnalyzeResult;
      if (!result.success) {
        throw new Error(result.error || '健康报告生成异常');
      }

      setReport(result.report);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : '发生未知错误，请检查网络或重试';
      console.error('Generate report error:', err);
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [locationInput]);

  // 处理输入变化
  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setLocationInput(e.target.value);
    if (error) setError('');
  };

  // 处理回车提交
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !loading) {
      e.preventDefault();
      handleGenerate();
    }
  };

  // 处理按钮点击
  const handleButtonClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    handleGenerate();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col items-center justify-center p-6">
      {/* 主标题 */}
      <div className="text-center mb-12">
        <h1 className="text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-700 mb-3 animate-fadeIn">
          AI 天气健康顾问
        </h1>
        <p className="text-gray-600 text-lg max-w-2xl mx-auto">
          基于实时天气数据，AI 智能分析对健康的影响并提供个性化建议
        </p>
      </div>

      {/* 主卡片 */}
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden transition-all duration-300 hover:shadow-3xl">
        {/* 输入区域 */}
        <div className="p-8 bg-gradient-to-r from-blue-600 to-indigo-700">
          <div className="max-w-lg mx-auto">
            <label
              htmlFor="location-input"
              className="block mb-3 font-medium text-white text-lg"
            >
              请输入城市名称
            </label>

            <div className="flex gap-3">
              <input
                id="location-input"
                type="text"
                value={locationInput}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                className="flex-1 p-4 rounded-xl border-2 border-white/30 bg-white/10 backdrop-blur-sm text-white placeholder-white/70 focus:outline-none focus:ring-4 focus:ring-white/20 transition-all"
                placeholder="例如：北京、上海、广州"
                aria-label="城市名称"
                disabled={loading}
              />
              <button
                onClick={handleButtonClick}
                disabled={loading}
                className={`px-8 py-4 rounded-xl font-bold text-lg transition-all duration-300 transform hover:scale-105 active:scale-95 ${
                  loading
                    ? 'bg-blue-500 text-white cursor-not-allowed shadow-lg'
                    : 'bg-white text-blue-600 border-2 border-blue-600 hover:bg-blue-50 shadow-xl'
                }`}
                aria-disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
                    生成中...
                  </span>
                ) : (
                  '生成报告'
                )}
              </button>
            </div>
          </div>
        </div>

        {/* 错误提示 */}
        {error && (
          <div className="p-4 bg-red-50 border-l-4 border-red-500">
            <p className="text-red-600 font-medium">{error}</p>
          </div>
        )}

        {/* 天气信息卡片 */}
        {weatherData && (
          <div className="p-8 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
            <div className="flex items-center justify-between flex-wrap gap-6">
              <div className="flex items-center gap-6">
                <div className="text-8xl">
                  {weatherIcons[weatherData.text || ''] || '🌤️'}
                </div>
                <div>
                  <h2 className="text-3xl font-bold text-gray-800">{weatherData.location}</h2>
                  <p className="text-gray-600 text-lg">{weatherData.text}</p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-6xl font-bold text-gray-800">{weatherData.temp}°C</div>
                <p className="text-gray-600">体感温度: {weatherData.feelsLike}°C</p>
                <p className="text-gray-600">湿度: {weatherData.humidity}%</p>
              </div>
            </div>
          </div>
        )}

        {/* 报告展示 */}
        {report && (
          <div className="p-8 animate-slideUp">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-3xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                <span className="text-blue-600">📋</span>
                健康报告
              </h2>

              {/* 报告摘要 */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl mb-8 border border-blue-100">
                <p className="text-xl font-semibold text-gray-800">{report.summary}</p>
              </div>

              {/* 健康影响 */}
              <h3 className="text-2xl font-bold text-gray-800 mb-4">健康影响因素</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                {report.impacts.map((item, i) => (
                  <div
                    key={i}
                    className={`p-5 rounded-xl border-l-4 transition-all duration-300 hover:shadow-lg ${
                      item.severity === '高'
                        ? 'bg-red-50 border-red-500'
                        : item.severity === '中'
                        ? 'bg-amber-50 border-amber-500'
                        : 'bg-green-50 border-green-500'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-bold text-lg text-gray-800">{item.factor}</h4>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        item.severity === '高'
                          ? 'bg-red-100 text-red-700'
                          : item.severity === '中'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-green-100 text-green-700'
                      }`}>
                        {item.severity}风险
                      </span>
                    </div>
                    <p className="text-gray-600">{item.effect}</p>
                  </div>
                ))}
              </div>

              {/* 建议 */}
              <div className="bg-blue-600 rounded-xl p-6 text-white">
                <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <span>💡</span>
                  健康建议
                </h3>
                <p className="text-lg leading-relaxed">{report.suggestions}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 页脚 */}
      <div className="mt-12 text-gray-500 text-sm">
        <p>数据来源：实时天气 API | AI 模型：阿里云通义千问</p>
      </div>

      {/* 动画样式 */}
      <style jsx global>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes slideUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .animate-fadeIn {
          animation: fadeIn 0.6s ease-out forwards;
        }

        .animate-slideUp {
          animation: slideUp 0.8s ease-out forwards;
        }

        .shadow-3xl {
          box-shadow: 0 20px 60px -10px rgba(59, 130, 246, 0.2);
        }
      `}</style>
    </div>
  );
}