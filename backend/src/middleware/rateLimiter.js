/**
 * Sliding Window In-Memory Rate Limiter Middleware
 * Protects APIs against spam, brute force, and abuse.
 */

const requestLog = new Map();

export const createRateLimiter = (options = {}) => {
  const windowMs = options.windowMs || 15 * 60 * 1000; // 15 minutes default
  const maxRequests = options.max || 10;                // max 10 requests per window
  const message = options.message || 'Too many requests. Please try again later.';

  return (req, res, next) => {
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown-ip';
    const now = Date.now();

    if (!requestLog.has(ip)) {
      requestLog.set(ip, []);
    }

    const timestamps = requestLog.get(ip).filter(ts => now - ts < windowMs);
    
    if (timestamps.length >= maxRequests) {
      return res.status(429).json({
        success: false,
        code: 'RATE_LIMIT_EXCEEDED',
        message,
        retryAfterMs: windowMs - (now - timestamps[0]),
      });
    }

    timestamps.push(now);
    requestLog.set(ip, timestamps);
    next();
  };
};

// Periodic cleanup of stale IP logs to prevent memory leaks
setInterval(() => {
  const now = Date.now();
  for (const [ip, timestamps] of requestLog.entries()) {
    const valid = timestamps.filter(ts => now - ts < 15 * 60 * 1000);
    if (valid.length === 0) {
      requestLog.delete(ip);
    } else {
      requestLog.set(ip, valid);
    }
  }
}, 10 * 60 * 1000);

// Standard limiters
export const contactFormLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000, // 10 mins
  max: 5,
  message: 'Too many contact messages sent from this IP. Please wait 10 minutes before trying again.'
});

export const jobApplicationLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 mins
  max: 3,
  message: 'Job application submission limit reached. Please wait a few minutes.'
});

export const communityPostLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000, // 5 mins
  max: 10,
  message: 'You are posting too quickly. Please slow down.'
});

export const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 mins
  max: 10,
  message: 'Too many login attempts from this IP. Please try again after 15 minutes.'
});
