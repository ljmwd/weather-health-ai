// src/app/page.tsx
'use client';

import { useState } from 'react';

export default function Home() {
  const [location, setLocation] = useState('101010100');
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    setLoading(true);
    setError('');
    setReport(null);

    try {
      // 第一步：拉天气
      const weatherRes = await fetch('/api/fetch-weather', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ location })
      });

      if (!weatherRes.ok) throw new Error('拉取天气失败');

      const weatherData = await weatherRes.json();

      if (!weatherData.success) throw new Error(weatherData.error || '天气异常');

      // 第二步：AI 分析
      const analyzeRes = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ weatherData })
      });

      if (!analyzeRes.ok) throw new Error('AI 分析失败');

      const result = await analyzeRes.json();

      if (!result.success) throw new Error(result.error || '报告生成失败');

      setReport(result.report);
    } catch (err: any) {
      setError(err.message || '发生错误');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center p-6">
      <h1 className="text-4xl font-bold mb-10 text-gray-800">AI 天气健康顾问</h1>

      <div className="w-full max-w-lg bg-white p-8 rounded-xl shadow-lg">
        <label className="block mb-3 font-medium text-gray-700">
          输入城市 Location ID（例如北京：101010100）
        </label>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="w-full p-3 border border-gray-300 rounded-lg mb-6 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="101010100"
        />

        <button
          onClick={handleGenerate}
          disabled={loading}
          className={`w-full py-3 px-6 rounded-lg font-semibold text-white transition-colors ${
            loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          {loading ? '生成中...' : '生成健康报告'}
        </button>

        {error && <p className="mt-4 text-red-600 text-center">{error}</p>}

        {report && (
          <div className="mt-8">
            <h2 className="text-2xl font-semibold mb-4 text-gray-800">健康报告</h2>
            <p className="font-bold text-lg mb-3">{report.summary}</p>
            <ul className="space-y-3 mb-4">
              {report.impacts?.map((item: any, i: number) => (
                <li key={i} className="text-gray-700">
                  <span className="font-medium">{item.factor}：</span> {item.effect}（{item.severity}风险）
                </li>
              ))}
            </ul>
            <p className="text-gray-600">{report.suggestions}</p>
          </div>
        )}
      </div>
    </div>
  );
}