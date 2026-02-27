"use server";

import { ChartDataPoint, NewsArticle } from "./api";

const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY;

// This function fetches the historical price data for a given stock ticker (like 'AAPL').
// It talks to the Yahoo Finance API, formats the data into a list of points (time and price),
// and gives that list back so our chart can draw it.
export async function fetchStockData(ticker: string): Promise<ChartDataPoint[]> {
  // We use Yahoo Finance for historical chart data as Finnhub's free tier occasionally 
  // restricts the candle endpoint ("You don't have access to this resource.").
  const res = await fetch(`https://query2.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=1mo`, {
    cache: "no-store",
    headers: {
      "User-Agent": "Mozilla/5.0" // Yahoo finance might block requests without a generic user agent
    }
  });

  if (!res.ok) {
    if (res.status === 404) return []; // Return empty array for invalid tickers
    console.error("Yahoo Finance API Error:", await res.text());
    throw new Error("Failed to fetch stock data");
  }

  const data = await res.json();
  const result = data?.chart?.result?.[0];

  if (!result || !result.timestamp || !result.indicators?.quote?.[0]?.close) {
    return []; // No data found (e.g., invalid ticker)
  }

  const timestamps = result.timestamp;
  const closes = result.indicators.quote[0].close;

  const chartData: ChartDataPoint[] = [];
  for (let i = 0; i < timestamps.length; i++) {
    if (closes[i] !== null && closes[i] !== undefined) {
      const d = new Date(timestamps[i] * 1000);
      chartData.push({
        time: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        price: Number(closes[i].toFixed(2))
      });
    }
  }

  return chartData;
}

// This function gets recent news articles related to the stock ticker.
// We use the Yahoo Finance search API, grab the top 5 articles,
// and format them nicely with titles, links, and how long ago they were published.
export async function fetchNews(ticker: string): Promise<NewsArticle[]> {
  // Use Yahoo Finance search API for news to ensure relevancy and avoid Finnhub API limits/issues
  const res = await fetch(`https://query2.finance.yahoo.com/v1/finance/search?q=${ticker}&newsCount=5`, {
    cache: "no-store",
    headers: {
      "User-Agent": "Mozilla/5.0"
    }
  });

  if (!res.ok) {
    if (res.status === 404) return [];
    console.error("Yahoo Finance News API Error:", await res.text());
    throw new Error("Failed to fetch news data");
  }

  const data = await res.json();
  const newsItems = data?.news || [];

  if (!Array.isArray(newsItems) || newsItems.length === 0) {
    return [];
  }

  // Helper to calculate a friendly "time ago" string
  const getTimeAgo = (timestamp: number) => {
    const diffInSeconds = Math.floor(Date.now() / 1000) - timestamp;
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  return newsItems.slice(0, 5).map((item: any): NewsArticle => ({
    id: item.uuid,
    headline: item.title,
    source: item.publisher,
    timeAgo: getTimeAgo(item.providerPublishTime),
    url: item.link
  }));
}
