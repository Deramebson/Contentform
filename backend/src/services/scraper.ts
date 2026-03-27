import axios from 'axios';
import * as cheerio from 'cheerio';
import { URL } from 'url';

const ALLOWED_PROTOCOLS = ['http:', 'https:'];
const BLOCKED_HOSTS = ['localhost', '127.0.0.1', '0.0.0.0', '::1'];
const MAX_CONTENT_LENGTH = 500_000; // 500KB

export function validateUrl(rawUrl: string): { valid: boolean; error?: string } {
  try {
    const parsed = new URL(rawUrl);
    if (!ALLOWED_PROTOCOLS.includes(parsed.protocol)) {
      return { valid: false, error: 'Only http/https URLs are allowed' };
    }
    if (BLOCKED_HOSTS.some((h) => parsed.hostname.includes(h))) {
      return { valid: false, error: 'Internal URLs are not allowed' };
    }
    return { valid: true };
  } catch {
    return { valid: false, error: 'Invalid URL format' };
  }
}

export async function scrapeUrl(url: string): Promise<string> {
  const response = await axios.get(url, {
    timeout: 15_000,
    maxContentLength: MAX_CONTENT_LENGTH,
    headers: {
      'User-Agent': 'ContentAutomationBot/1.0 (SEO Content Scraper)',
    },
    validateStatus: (status) => status >= 200 && status < 400,
  });

  const $ = cheerio.load(response.data as string);

  // Remove noise elements
  $('nav, header, footer, script, style, iframe, noscript, aside, .ad, .ads, .advertisement, .cookie-banner, #cookie-banner').remove();

  // Extract clean text from main content areas
  const content =
    $('article').text() ||
    $('main').text() ||
    $('[role="main"]').text() ||
    $('body').text();

  // Sanitize: collapse whitespace, remove null chars
  return content
    .replace(/\0/g, '')
    .replace(/\s{3,}/g, '\n\n')
    .trim()
    .substring(0, 8000); // Cap for AI context window
}
