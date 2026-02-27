"use client"; // This tells Next.js to run this file on the user's browser, not on the server.

import { useEffect, useState } from "react";
import PriceChart from "@/components/PriceChart";
import { ChartDataPoint, NewsArticle } from "@/lib/api";
import { fetchStockData, fetchNews } from "@/lib/actions";
import { Search, TrendingUp, TrendingDown, Clock, Loader2 } from "lucide-react";

// The 'Home' component is the main page of our application.
// It manages the state (data that changes) like the stock ticker, chart data, and news.
export default function Home() {
  // 'useState' sets up variables that, when updated, automatically redraw the screen.
  
  // 'ticker' is the stock symbol we are currently viewing data for (starts with Apple - AAPL).
  const [ticker, setTicker] = useState("AAPL");
  
  // 'inputVal' is what the user is currently typing into the search box.
  const [inputVal, setInputVal] = useState("AAPL");
  
  // 'chartData' stores the list of historical prices shown on the graph.
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  
  // 'newsData' stores the list of recent news articles.
  const [newsData, setNewsData] = useState<NewsArticle[]>([]);
  
  // 'loading' tracks whether we are currently fetching data from the API (so we can show spinners).
  const [loading, setLoading] = useState(true);
  
  // 'error' stores any error messages if the data fetch fails.
  const [error, setError] = useState("");

  // useEffect is a React hook that runs code automatically when the component loads,
  // or when specific variables (like 'ticker') change.
  useEffect(() => {
    // We use a flag called 'isMounted' to prevent errors if the user leaves the page 
    // before the data finishes loading.
    let isMounted = true;
    
    // This side-function 'loadData' actually goes and gets our data.
    const loadData = async () => {
      setLoading(true); // Turn on the loading spinner
      setError("");     // Clear any old error messages
      
      try {
        // Promise.all fetches the stock prices AND the news at the exact same time to be faster.
        const [historicalData, news] = await Promise.all([
          fetchStockData(ticker),
          fetchNews(ticker)
        ]);
        
        // If the user hasn't left the page...
        if (isMounted) {
          setChartData(historicalData); // Save the stock data (triggers a screen update)
          setNewsData(news);            // Save the news data (triggers a screen update)
          
          // If the stock API returned empty data, the ticker might be fake, so we set an error.
          if (historicalData.length === 0) {
            setError(`No data found for ${ticker}. Ticker may be invalid.`);
          }
        }
      } catch (err: any) {
        // If something completely broke (like no internet connection or API block)...
        console.error("Error fetching data:", err);
        if (isMounted) {
          setError(err.message || "Failed to fetch data. You may have hit an API rate limit.");
        }
      } finally {
        // 'finally' runs no matter what happens (success or failure).
        if (isMounted) setLoading(false); // Turn off the loading spinner
      }
    };

    // Actually trigger the fetching process we just defined above.
    loadData();

    // This return function runs if the component is destroyed (user leaves page).
    // Flipping this flag stops any lingering fetch requests from crashing the app.
    return () => {
      isMounted = false;
    };
  }, [ticker]); // 'ticker' in this array means "re-run all this code whenever 'ticker' changes!"

  // This function runs when the user submits the search form.
  // It updates the 'ticker' state to the new value entered by the user.
  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); // Stop the page from reloading (the default form behavior)
    
    // Only update the ticker if the input isn't empty spaces
    if (inputVal.trim()) {
      setTicker(inputVal.trim().toUpperCase()); // Convert to uppercase (e.g. 'msft' -> 'MSFT')
    }
  };

  // This function calculates how much the stock price has changed
  // between the oldest and newest data points we have.
  const getPriceChange = () => {
    // If we don't have enough data points yet, just return 0s to avoid math errors.
    if (chartData.length < 2) return { value: 0, percent: 0, positive: true };
    
    const first = chartData[0].price; // The oldest price you see on the chart
    const last = chartData[chartData.length - 1].price; // The newest, latest price
    
    const diff = last - first; // Dollar difference
    const pct = (diff / first) * 100; // Percentage difference
    
    return { 
      value: diff, 
      percent: pct, 
      positive: diff >= 0, // True if the stock went up! (positive difference)
      latest: last // Pass the latest price along too so we can display it
    };
  };

  // Run the function and get the calculated stats ready to be displayed on the page.
  const priceStats = getPriceChange();

  return (
    // 'min-h-screen' ensures the background covers the whole page vertically.
    <div className="min-h-screen flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      
      {/* --- Header Logo Section --- */}
      <div className="mb-8 flex flex-col items-center justify-center">
        {/* A glowing colored orb for decoration, using Tailwind CSS utilities */}
        <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-primary to-accent blur-md opacity-80 mb-4 animate-pulse"></div>
        <p className="text-xs tracking-[0.2em] text-gray-400 uppercase font-semibold">Welcome to</p>
        <h1 className="text-3xl font-bold mt-2 tracking-tight text-white flex items-center gap-2">
           AI Investor Dashboard
        </h1>
      </div>

      {/* --- Main Content Area --- */}
      <div className="w-full max-w-5xl space-y-8">
        
        {/* --- Search Bar Section --- */}
        {/* We use a form here so the user can just hit 'Enter' to submit. */}
        <div className="card-container flex flex-col sm:flex-row gap-4 items-center justify-between relative overflow-hidden group">
           {/* Subtle styling: a glow effect behind the search area when you hover over it */}
           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-gradient-to-r from-primary/5 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl pointer-events-none"></div>

          <div className="flex-1 z-10 w-full sm:w-auto text-center sm:text-left">
            <h2 className="text-xl font-medium tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-blue-300">
              Lookup <span className="font-bold">Stock</span>
            </h2>
            <p className="text-sm text-gray-400 mt-1">Enter a ticker symbol to analyze metrics and events.</p>
          </div>
          
          <form onSubmit={handleSearch} className="flex w-full sm:w-auto mt-4 sm:mt-0 relative z-10">
             <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                
                {/* 
                  This is a 'controlled' input. 
                  Its text comes from 'inputVal', and it updates 'inputVal' every keystroke. 
                */}
                <input 
                  type="text" 
                  placeholder="e.g. MSFT" 
                  value={inputVal} 
                  onChange={(e) => setInputVal(e.target.value)} 
                  className="w-full bg-natural-900/80 backdrop-blur-md border border-white/10 rounded-l-lg pl-10 pr-4 py-2.5 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-white uppercase placeholder-gray-500 font-mono"
                />
             </div>
            <button 
              type="submit" 
              disabled={loading} // Prevent clicking multiple times while we're fetching data
              className="bg-primary hover:bg-blue-600 text-white px-6 py-2.5 rounded-r-lg font-medium transition-colors border border-primary hover:border-blue-600 flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {/* Show a spinning circle icon if 'loading' is true, otherwise show the text 'Analyze' */}
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Analyze'}
            </button>
          </form>
        </div>

        {/* --- Error Message Display --- */}
        {/* If the 'error' variable contains text, show this red warning box on the page */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-lg text-sm text-center">
            {error}
          </div>
        )}

        {/* --- Dashboard Grid Area --- */}
        {/* Splitting the screen into 3 columns on large screens. */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Chart Area (Takes up 2/3 of the columns on large screens: 'lg:col-span-2') */}
          <div className="card-container lg:col-span-2 min-h-[400px] flex flex-col relative">
            <div className="border-l-2 border-primary pl-3 mb-2 flex justify-between items-start">
              <div>
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  {ticker} <span className="text-sm font-normal text-gray-400">Price History (30D)</span>
                </h3>
              </div>
            </div>
            
            {/* Conditional Rendering: What to show while loading vs after loading */}
            {loading ? (
              // Option A: If loading, show a big spinner in the middle of the chart area
              <div className="flex-1 flex flex-col items-center justify-center text-gray-500 space-y-4">
                 <Loader2 className="w-8 h-8 animate-spin text-primary" />
                 <p className="text-sm">Synthesizing market data...</p>
              </div>
            ) : (
              // Option B: If we are done loading, show the actual prices and the chart
              <>
                 <div className="flex items-baseline gap-3 mb-4 mt-2">
                   {/* Display the calculated latest price we made earlier in getPriceChange */}
                   <span className="text-4xl font-bold tracking-tight text-white">${priceStats.latest?.toFixed(2)}</span>
                   
                   {/* Conditionally color this box green (emerald) if positive, red if negative */}
                   <div className={`flex items-center gap-1 text-sm font-medium px-2 py-1 rounded-md ${priceStats.positive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                      {/* Dynamically show an up arrow pointing icon or down arrow icon */}
                      {priceStats.positive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      
                      {/* Show the plus sign if it's positive, then the dollar amount change and percentage */}
                      <span>{priceStats.value > 0 ? '+' : ''}{priceStats.value.toFixed(2)} ({priceStats.percent.toFixed(2)}%)</span>
                   </div>
                 </div>
                 
                 <div className="flex-1 bg-natural-900/50 rounded-lg p-2 border border-white/5 pb-0">
                    {/* Render the actual visual graph component and pass it the stock data array */}
                    <PriceChart data={chartData} ticker={ticker} />
                 </div>
              </>
            )}
          </div>

          {/* News Area (Takes up the remaining 1/3 of the space on large screens) */}
          <div className="card-container min-h-[400px] flex flex-col">
            <div className="border-l-2 border-accent pl-3 mb-6">
              <h3 className="text-lg font-semibold text-white">Latest Intelligence</h3>
              <p className="text-sm text-gray-500">Recent events affecting {ticker}.</p>
            </div>
            
            <div className="flex-1 space-y-3 overflow-y-auto pr-1 custom-scrollbar">
              {/* Conditional Rendering again: Loading state vs Loaded State */}
              {loading ? (
                // Option A: If loading, show fake "skeleton" blocks that pulse to indicate loading
                <div className="space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="animate-pulse bg-white/5 rounded-lg h-24 w-full"></div>
                  ))}
                </div>
              ) : newsData.length > 0 ? (
                // Option B: If not loading AND we have news data...
                // Draw a styled HTML <a> link block for *every* news article in our array
                newsData.map((item) => (
                  <a href={item.url} key={item.id} className="block bg-natural-900/50 hover:bg-natural-900 border border-white/5 hover:border-white/10 p-4 rounded-lg transition-all group relative overflow-hidden">
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-accent/0 group-hover:bg-accent/100 transition-colors"></div>
                    <div className="flex items-center justify-between mb-2">
                       {/* The name of the publisher (e.g., Yahoo Finance) */}
                      <span className="text-[10px] text-accent font-mono uppercase tracking-wider">{item.source}</span>
                      
                      {/* How long ago it was published (e.g., 2h ago) */}
                      <span className="text-[10px] text-gray-500 flex items-center gap-1"><Clock className="w-3 h-3" /> {item.timeAgo}</span>
                    </div>
                    {/* The headline of the article */}
                    <h4 className="text-sm font-medium text-gray-200 group-hover:text-white transition-colors line-clamp-2 leading-relaxed">
                      {item.headline}
                    </h4>
                  </a>
                ))
              ) : (
                // Option C: If not loading, but the news array is totally empty...
                // Show a friendly fallback message instead of a blank box.
                <div className="flex items-center justify-center h-full text-gray-500 text-sm">
                  No recent news found.
                </div>
              )}
            </div>
            
          </div>
          
        </div>

      </div>
    </div>
  );
}
