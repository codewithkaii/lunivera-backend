// server.js — paste this into a new Node project

import express from 'express'
import cors from 'cors'
import Parser from 'rss-parser'

const app = express()
const parser = new Parser()

app.use(cors())
app.use(express.json())

// ─── TRUSTED SOURCES MAP ───────────────────────────────
const SOURCES = {
  IN: 'https://economictimes.indiatimes.com/rssfeedstopstories.cms',
  US: 'https://feeds.reuters.com/reuters/topNews',
  GB: 'https://feeds.bbci.co.uk/news/rss.xml',
  DE: 'https://www.dw.com/en/rss-feeds/s-9097',
  JP: 'https://www3.nhk.or.jp/rss/news/cat0.xml',
  CN: 'https://www.scmp.com/rss/91/feed',
  AU: 'https://www.abc.net.au/news/feed/51120/rss.xml',
  BR: 'https://feeds.folha.uol.com.br/emcimadahora/rss091.xml',
  ZA: 'https://feeds.news24.com/articles/news24/TopStories/rss',
  NG: 'https://techcabal.com/feed/',
  AE: 'https://www.thenationalnews.com/rss',
  DEFAULT: 'https://feeds.reuters.com/reuters/topNews'
}

// ─── COUNTRY NEWS ──────────────────────────────────────
app.get('/api/news/:countryCode', async (req, res) => {
  const code = req.params.countryCode.toUpperCase()
  const feedUrl = SOURCES[code] || SOURCES.DEFAULT

  try {
    const feed = await parser.parseURL(feedUrl)
    const articles = feed.items.slice(0, 5).map(item => ({
      title: item.title,
      summary: item.contentSnippet?.slice(0, 150) || '',
      url: item.link,
      source: feed.title,
      timestamp: item.pubDate
    }))
    res.json(articles)
  } catch (err) {
    res.status(500).json({ error: 'Feed fetch failed', details: err.message })
  }
})

// ─── FOREX NEWS ────────────────────────────────────────
app.get('/api/forex', async (req, res) => {
  try {
    const feed = await parser.parseURL(
      'https://www.forexfactory.com/ff_calendar_thisweek.xml'
    )
    // Filter high impact only (ForexFactory marks these)
    const events = feed.items
      .filter(item => 
        item.title?.toLowerCase().includes('high') ||
        item.title?.toLowerCase().includes('red')
      )
      .slice(0, 8)
      .map(item => ({
        event_name: item.title,
        currency: item.title?.split(' ')[0] || 'USD',
        time: item.pubDate,
        impact_level: 'red',
        source_url: item.link || 'https://forexfactory.com'
      }))
    res.json(events)
  } catch (err) {
    // ForexFactory blocks scrapers — return fallback
    res.json([{
      event_name: 'ForexFactory requires direct browser access',
      currency: 'USD',
      impact_level: 'red',
      source_url: 'https://forexfactory.com/calendar'
    }])
  }
})

// ─── MARKET INTELLIGENCE ───────────────────────────────
app.get('/api/market-intelligence/:region', async (req, res) => {
  const regionFeeds = {
    ASIA: 'https://feeds.reuters.com/reuters/asiaTopNews',
    EUROPE: 'https://feeds.reuters.com/reuters/europeanTopNews', 
    AMERICAS: 'https://feeds.reuters.com/reuters/americasTopNews'
  }
  const region = req.params.region.toUpperCase()
  const feedUrl = regionFeeds[region] || regionFeeds.AMERICAS

  try {
    const feed = await parser.parseURL(feedUrl)
    const articles = feed.items.slice(0, 5).map(item => ({
      title: item.title,
      one_line_summary: item.contentSnippet?.slice(0, 120) || '',
      url: item.link,
      source: feed.title,
      timestamp: item.pubDate
    }))
    res.json(articles)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.listen(3001, () => console.log('Backend running on port 3001'))
