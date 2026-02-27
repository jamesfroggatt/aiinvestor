// Core definitions for the investment dashboard
// Think of interfaces as a "blueprint" or "contract".
// They tell our application exactly what data it should expect to receive.

// This blueprint defines a single point on our stock chart.
// It needs the 'time' (like a date) and the 'price' at that time.
export interface ChartDataPoint {
  time: string;
  price: number;
}

// This blueprint defines what a news article should look like.
// It needs an ID, a headline, where it came from (source), how old it is, and a link to read it.
export interface NewsArticle {
  id: string;
  headline: string;
  source: string;
  timeAgo: string;
  url: string;
}
