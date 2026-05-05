import type { VercelRequest, VercelResponse } from '@vercel/node';
import { scrapePlayStoreApp, validatePlayStoreUrl } from '../lib/scraper';

export default async function handler(
  request: VercelRequest,
  response: VercelResponse
) {
  // Set CORS headers
  response.setHeader('Access-Control-Allow-Credentials', 'true');
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader(
    'Access-Control-Allow-Methods',
    'GET,OPTIONS,PATCH,DELETE,POST,PUT'
  );
  response.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  // Handle OPTIONS request (preflight)
  if (request.method === 'OPTIONS') {
    response.status(200).end();
    return;
  }

  // Only allow POST requests
  if (request.method !== 'POST') {
    response.status(405).json({
      error: 'Method not allowed',
      message: 'Only POST requests are supported',
    });
    return;
  }

  try {
    const { url } = request.body;

    // Validate request body
    if (!url || typeof url !== 'string') {
      response.status(400).json({
        error: 'Bad request',
        message: 'URL is required in request body',
      });
      return;
    }

    // Validate Play Store URL format
    if (!validatePlayStoreUrl(url)) {
      response.status(400).json({
        error: 'Invalid URL',
        message:
          'Please provide a valid Google Play Store URL starting with https://play.google.com/store/apps/details',
      });
      return;
    }

    // Scrape the app data
    const appData = await scrapePlayStoreApp(url);

    // Return success response
    response.status(200).json({
      success: true,
      data: appData,
    });
  } catch (error: any) {
    console.error('Scraping error:', error);

    // Handle known error types
    if (error.code) {
      const statusCodes: Record<string, number> = {
        INVALID_URL: 400,
        NOT_FOUND: 404,
        FETCH_ERROR: 502,
        PARSE_ERROR: 502,
      };

      response.status(statusCodes[error.code] || 500).json({
        error: error.code,
        message: error.message,
      });
      return;
    }

    // Handle unknown errors
    response.status(500).json({
      error: 'Internal server error',
      message: 'An unexpected error occurred while scraping app data',
    });
  }
}